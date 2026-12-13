import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  CHAT_MODEL,
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  RERANK_MODEL,
  embed,
  getGatewayClient,
  rerank,
} from "@/lib/gateway";
import { getSupabaseKey, getSupabaseURL } from "@/lib/utils";

// Checks every external dependency of the chat on its own. The chat route
// hides some failures (rerank falls back to similarity order, and the UI shows
// a canned reply when /api/chat errors), so this is the place that tells the
// monitoring which piece broke. Each call costs a fraction of a cent, so the
// endpoint needs the same secret as the cron job.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface CheckResult {
  ok: boolean;
  ms: number;
  error?: string;
}

async function timed(fn: () => Promise<void>): Promise<CheckResult> {
  const start = Date.now();
  try {
    await fn();
    return { ok: true, ms: Date.now() - start };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, ms: Date.now() - start, error: message.slice(0, 500) };
  }
}

export async function GET(req: Request) {
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (!process.env.CRON_SECRET || req.headers.get("Authorization") !== expected) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const [supabase, embedding, reranker, chat] = await Promise.all([
    timed(async () => {
      const client = createClient(getSupabaseURL(), getSupabaseKey());
      const { data, error } = await client.from("documents_v2").select("id").limit(1);
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error("documents_v2 is empty");
    }),
    timed(async () => {
      const [vector] = await embed(["Alyosha visits Father Zossima"]);
      if (vector?.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(`Expected ${EMBEDDING_DIMENSIONS} dimensions, got ${vector?.length}`);
      }
    }),
    timed(async () => {
      const top = await rerank("Grand Inquisitor", ["The Grand Inquisitor poem", "A sauce recipe"], 1);
      if (top.length !== 1) throw new Error(`Expected 1 result, got ${top.length}`);
    }),
    timed(async () => {
      const client = await getGatewayClient();
      const response = await client.chat.completions.create({
        model: CHAT_MODEL,
        messages: [{ role: "user", content: "Reply with the single word OK." }],
        max_tokens: 5,
      });
      if (!response.choices[0]?.message?.content?.trim()) {
        throw new Error("Empty completion");
      }
    }),
  ]);

  const checks = { supabase, embedding, rerank: reranker, chat };
  const ok = Object.values(checks).every((check) => check.ok);

  return NextResponse.json(
    {
      ok,
      models: { chat: CHAT_MODEL, embedding: EMBEDDING_MODEL, rerank: RERANK_MODEL },
      checks,
    },
    { status: ok ? 200 : 503 }
  );
}
