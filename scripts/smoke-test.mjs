#!/usr/bin/env node
// End-to-end smoke test against a deployed copy of the site.
//
//   BASE_URL=https://brothers-karamazov.vercel.app node scripts/smoke-test.mjs
//
// Optional env:
//   CRON_SECRET                       enables the /api/health dependency check
//   VERCEL_AUTOMATION_BYPASS_SECRET   lets the test through Vercel Deployment Protection on previews
//   SMOKE_ALL_SCENES=1                chat with every scene (slow: one per minute) instead of one
//
// AI Gateway's free tier allows 5 requests a minute per model, shared by every
// deployment. One chat costs 1 embedding, 2 reranks and 1 completion, and the
// health check costs 1 of each. So a normal run tests one scene, rotating daily
// (2 embeddings, 3 reranks, 2 completions), and SMOKE_ALL_SCENES waits a minute
// between chats so that no minute goes over the limit.
//
// Exits non-zero if any check fails, and writes a table to $GITHUB_STEP_SUMMARY when run in Actions.

import { appendFileSync } from "node:fs";

const BASE_URL = (process.env.BASE_URL ?? "").replace(/\/$/, "");
if (!BASE_URL) {
  console.error("BASE_URL is required");
  process.exit(2);
}

const bypassHeaders = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  ? { "x-vercel-protection-bypass": process.env.VERCEL_AUTOMATION_BYPASS_SECRET }
  : {};

// One character per scene.
const ALL_CHAT_CASES = [
  { scene: "scene1", character: "Father Zossima", question: "Father, how should I live so that I do not lie to myself?" },
  { scene: "scene2", character: "Grushenka", question: "Why did you laugh at Katerina Ivanovna?" },
  { scene: "scene3", character: "Smerdyakov", question: "Did you kill Fyodor Pavlovich?" },
  { scene: "scene4", character: "Fetyukovich", question: "How will you convince the jury that Dmitri is innocent?" },
];

// Phrases that mean the model broke character or refused.
const OUT_OF_CHARACTER = [/as an ai/i, /language model/i, /i can(?:no|')t (?:help|assist|role-?play)/i, /i'm sorry, but/i];

const ALL_SCENES = process.env.SMOKE_ALL_SCENES === "1";
// Rotate through the scenes by UTC day, so each one is checked every 4 days.
const dayNumber = Math.floor(Date.now() / 86_400_000);
const CHAT_CASES = ALL_SCENES ? ALL_CHAT_CASES : [ALL_CHAT_CASES[dayNumber % ALL_CHAT_CASES.length]];

const MAX_CHAT_MS = 45_000;
const RATE_LIMIT_WINDOW_MS = 61_000;
// A gateway 429 shows up as the 429 itself (/api/health), as a 500 (/api/chat
// fails fast), or as a timeout (an SDK that waits out a long Retry-After).
const RATE_LIMIT_SYMPTOM = /429|rate limit|HTTP 5\d\d|aborted/i;
const results = [];

async function check(name, fn, { retryAfterRateLimitWindow = false } = {}) {
  const start = Date.now();
  try {
    const detail = await fn();
    results.push({ name, ok: true, ms: Date.now() - start, detail: detail ?? "" });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    if (retryAfterRateLimitWindow && RATE_LIMIT_SYMPTOM.test(detail)) {
      // Another deployment's smoke test (or a visitor) may have used this
      // minute's gateway quota. Wait for the window to reset and try once more;
      // a real breakage fails both times.
      console.log(`RETRY ${name} in ${RATE_LIMIT_WINDOW_MS / 1000}s after: ${detail.slice(0, 160)}`);
      await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_WINDOW_MS));
      return check(name, fn);
    }
    results.push({ name, ok: false, ms: Date.now() - start, detail });
  }
}

async function get(path, headers = {}) {
  return fetch(`${BASE_URL}${path}`, { headers: { ...bypassHeaders, ...headers }, redirect: "follow" });
}

// Vercel Authentication answers every path with a login page or a 401, which
// would show up as a confusing list of failures. Stop early with the fix instead.
{
  const res = await fetch(`${BASE_URL}/api/passages?scene=scene1`, { headers: bypassHeaders, redirect: "follow" });
  const body = await res.text();
  const redirectedAway = new URL(res.url).host !== new URL(BASE_URL).host;
  const isJson = (res.headers.get("content-type") ?? "").includes("application/json");
  const looksLikeLogin = /Protected deployment|vercel_auth|sso-api|Vercel Authentication|Authentication Required|Log in to Vercel/i.test(body);
  if (res.status === 401 || redirectedAway || (!isJson && looksLikeLogin)) {
    const msg = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
      ? "Deployment is protected and VERCEL_AUTOMATION_BYPASS_SECRET was rejected. Check it matches Vercel's Protection Bypass for Automation secret."
      : "Deployment is protected by Vercel Authentication. Add Vercel's Protection Bypass for Automation secret as the VERCEL_AUTOMATION_BYPASS_SECRET repository secret.";
    console.error(msg);
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Smoke test: ${BASE_URL}\n\n❌ ${msg}\n`);
    }
    process.exit(1);
  }
}

await check("Home page", async () => {
  const res = await get("/");
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  if (!html.includes("The Brothers Karamazov")) throw new Error("Title missing from page");
});

await check("Passages API", async () => {
  const res = await get("/api/passages?scene=scene3&character=Smerdyakov&q=murder");
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data.passages?.length) throw new Error("No passages returned");
  if (data.passages[0].id === "fallback") throw new Error("Only the fallback quote came back; novel index may be missing");
  return `${data.passages.length} passages`;
});

await check("Cron endpoint rejects anonymous calls", async () => {
  const res = await get("/api/cron");
  if (res.status !== 401) throw new Error(`Expected 401, got HTTP ${res.status}`);
});

if (process.env.CRON_SECRET) {
  await check("Dependencies (/api/health)", async () => {
    const res = await get("/api/health", { Authorization: `Bearer ${process.env.CRON_SECRET}` });
    const data = await res.json().catch(() => null);
    if (!data) throw new Error(`HTTP ${res.status}, no JSON`);
    const failed = Object.entries(data.checks ?? {}).filter(([, c]) => !c.ok);
    if (res.status !== 200 || failed.length) {
      throw new Error(failed.map(([k, c]) => `${k}: ${c.error}`).join("; ") || `HTTP ${res.status}`);
    }
    return Object.entries(data.models ?? {}).map(([k, v]) => `${k}=${v}`).join(", ");
  }, { retryAfterRateLimitWindow: true });
} else {
  results.push({ name: "Dependencies (/api/health)", ok: true, ms: 0, detail: "skipped: CRON_SECRET not set" });
}

for (const [i, { scene, character, question }] of CHAT_CASES.entries()) {
  if (i > 0) await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_WINDOW_MS));
  await check(`Chat: ${character} (${scene})`, async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MAX_CHAT_MS);
    try {
      const res = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...bypassHeaders },
        body: JSON.stringify({ scene, character, messages: [{ role: "user", content: question }] }),
        signal: controller.signal,
      });
      if (res.status !== 200) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const reply = (await res.text()).trim();
      if (reply.length < 40) throw new Error(`Reply too short (${reply.length} chars): "${reply}"`);
      const broke = OUT_OF_CHARACTER.find((re) => re.test(reply));
      if (broke) throw new Error(`Out of character (${broke}): "${reply.slice(0, 160)}"`);
      return `"${reply.slice(0, 90).replace(/\s+/g, " ")}…"`;
    } finally {
      clearTimeout(timer);
    }
  }, { retryAfterRateLimitWindow: true });
}

const failed = results.filter((r) => !r.ok);
for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}  (${r.ms} ms)  ${r.detail}`);
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const escape = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
  const rows = results.map((r) => `| ${r.ok ? "✅" : "❌"} | ${escape(r.name)} | ${r.ms} | ${escape(r.detail)} |`);
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    [`### Smoke test: ${BASE_URL}`, "", "| | Check | ms | Detail |", "|---|---|---|---|", ...rows, ""].join("\n")
  );
}

if (failed.length) {
  console.error(`\n${failed.length} of ${results.length} checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${results.length} checks passed.`);
