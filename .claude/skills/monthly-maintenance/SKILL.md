---
name: monthly-maintenance
description: Monthly upkeep of the Brothers Karamazov site. Checks models, runtime, dependencies, platforms, costs and links, fixes what it can in PRs, merges PRs that pass CI and the preview smoke test, and reverts anything that breaks production. Use when the scheduled maintenance run starts, or when asked to run maintenance.
---

# Monthly maintenance

The site: Next.js on Vercel (Git integration: every PR gets a preview deployment, `main` deploys to production), Supabase Postgres + pgvector for retrieval, and every model call through Vercel AI Gateway (model IDs in `lib/gateway.ts`).

The owner wants the site kept healthy and otherwise unchanged. Fix what's broken or about to break; don't redesign, refactor for taste, or change prompts and copy.

## Ground rules

- **AI Gateway stays on the free tier.** The owner doesn't want to pay for it, so never recommend adding credit. Work within its limits: 5 requests a minute per model, shared by every deployment and visitor, and some models are unavailable (a 403 "Free tier users do not have access to this model"). A replacement model must work on the free tier. These limits are Vercel's and can change: each run, check the AI Gateway docs and changelog for free-tier changes and report any, so the owner can revisit this rule.

- **Never change data or settings.** No database writes, migrations or re-ingestion, and no Vercel/Supabase env var or project setting changes. A code revert can't undo those. If one is needed, put it in the report as an action for the owner.
- **Never swap the embedding model.** Changing `EMBEDDING_MODEL` or `EMBEDDING_DIMENSIONS` means re-embedding all of `documents_v2`. Report it with the deadline instead.
- **All code changes go through PRs** on fresh `maintenance/<yyyy-mm>-<topic>` branches. One PR per topic, so a revert undoes one thing.
- **Merge policy:** merge a PR (squash) only when the `build` check passed, the `Vercel` status is green, **and** the `Smoke test` check on the PR's latest commit passed. Wait for checks to finish; a check that is pending or skipped isn't a pass. Merge one PR at a time and verify production (below) before merging the next.
- **Mind the AI Gateway rate limit.** The free tier allows 5 requests a minute per model across all deployments. Don't make model calls of your own while a smoke test is running, and don't merge while another PR's preview smoke test is running (merging makes Dependabot rebase its PRs, which starts more). The smoke test retries a rate-limited check once after a minute.
- **Verify every merge in production.** After merging, wait for the production `Smoke test` run on the merge commit (triggered by Vercel's production deployment). If it fails, immediately open a PR that reverts the merge commit, merge it once its checks pass, confirm production is green again, and report what happened. Don't retry the change in the same run.
- Don't touch PRs or branches the owner opened (for example `jason-shang`'s feature branches). Dependabot PRs are fair game.
- Keep every change small and explained. Each PR body says what changed, why (with a source link), and how it was verified.

## 0. Start with open alarms

Look for open issues labelled `production-health` (opened by the daily smoke test). If one is open, diagnose and fix that first: read the failed run's summary, check `/api/health` results in it, and work out which dependency broke.

## 1. AI models

For each of `CHAT_MODEL`, `EMBEDDING_MODEL` and `RERANK_MODEL` in `lib/gateway.ts`:

- Check the model's page on Vercel AI Gateway (`https://vercel.com/ai-gateway/models/<id>`): still listed, which providers serve it, price.
- Check the upstream lifecycle. Llama models on Gateway are served by Amazon Bedrock: see https://docs.aws.amazon.com/bedrock/latest/userguide/model-lifecycle-legacy.html (and `model-lifecycle.html` for newer models). Voyage models: Voyage AI's docs.
- Known deadlines as of Dec 2026: none for the chat model. `meta/llama-3.3-70b` (Legacy on Bedrock, EOL 30 Mar 2027) was replaced by `mistral/mistral-small` (Mistral Small 4, served by Mistral only). Every Llama on Bedrock, including Llama 4 Scout and Maverick, shares that EOL. Many newer models reason by default and can spend the route's whole `max_tokens: 400` on hidden reasoning, returning an empty reply (seen with `mistral/mistral-large-3` and `moonshotai/kimi-k2`): check a candidate returns text within 400 tokens before choosing it.
- If a chat or rerank model has an EOL within 6 months, open a PR to replace it with the closest current equivalent on AI Gateway (similar size and price, available on the AI Gateway free tier, good at role-play, available from more than one provider if possible). In the PR body include one sample reply per scene from the preview so the owner can read the new voice: run the `Smoke test` workflow by hand with the preview URL and `all_scenes` ticked (a normal run tests one scene, rotating daily). Update the README's model mention and the known-deadline line above in the same PR.
- Embedding model: report only (see ground rules).

## 2. Is the site working?

- Last 30 days of the `Smoke test` workflow: any failed daily runs? Note them in the report even if they've recovered.
- The daily `/api/cron` keep-alive must be succeeding: Supabase free projects pause after 7 days of low activity. The daily smoke test's `/api/health` Supabase check covers this; if it's failing, say so loudly.
- If a Vercel connector is available, also check the latest production deployment and runtime errors on `/api/chat`.

## 3. Dependencies and security

- The `Dependabot auto-merge` workflow already merges green patch and minor bumps (except minor bumps of 0.x packages and PRs that report maintainer changes). What's left open is majors and those exceptions, plus anything whose checks failed.
- Triage open Dependabot PRs. For each: if it passes, apply the merge policy. If it fails, either fix it on the Dependabot branch's replacement (a new `maintenance/` PR with the bump plus the code changes) or close it with a comment explaining why it's deferred.
- Run `npm audit`. Fix what `npm audit fix` can fix without breaking changes, in a PR. For the rest, upgrade or remove the package that pulls in the vulnerable code, one topic per PR.
- Remove dependencies the code no longer imports (check with `grep` across `app/`, `components/`, `lib/`).
- Known backlog as of Jan 2027: `three` is held at 0.187, because 0.188 adds `HemisphereLight` reflections to `MeshStandardMaterial` and makes the book visibly lighter; taking it means re-tuning the lights in `components/KirigamiBookCanvas.tsx`, which is the owner's call (the smoke test can't see this, so compare screenshots for any `three` bump). `typescript` is pinned to 5.4.3, and 7 isn't supported by `typescript-eslint` yet. MUI, Emotion and `react-hook-form` are only used by components no page imports (`customTimeline.tsx`, `ui/form.tsx`).

## 4. Runtime and framework versions

- Node: `package.json` `engines` and `.github/workflows/build.yml` must name the same major. Node 24 is Maintenance LTS until 30 Apr 2028; Node 26 is Active LTS since 28 Oct 2026. Move to the newest LTS that Vercel lists as supported, keeping `@types/node` in step.
- Next.js and React: check https://nextjs.org/support-policy. Stay on a supported major; follow the official upgrade guide and codemods for majors.
- Plan bigger majors (MUI, Tailwind, zod, openai) as their own PRs, at most one major upgrade per run.

## 5. Platform changes (report)

- Vercel changelog: anything affecting Node runtimes, Cron Jobs, OIDC, AI Gateway, Hobby plan limits.
- Supabase: Postgres or pgvector upgrade notices, security advisories, free-plan limits (500 MB database).

## 6. Costs (report)

- AI Gateway spend this month vs last, if visible. Watch for Bedrock "extended access" price rises on Legacy models.

## 7. Secrets (every third run: Mar, Jun, Sep, Dec)

- No secrets committed (check GitHub secret scanning alerts if visible; `python-scripts/config.json` must stay gitignored).
- Remind the owner to rotate `CRON_SECRET` and the Supabase service key yearly.

## 8. Links

- Check that every external link in `README.md`, `app/` and `components/` returns 2xx/3xx. Fix moved links in a PR; report dead ones.

## 9. Ingestion scripts (yearly, or when the embedding model changes)

- `python-scripts/requirements.txt` is pinned to 2024 versions. Only refresh it when re-ingestion is actually needed.

## Report

End with one short report for the owner:

1. **Status line:** all green / fixed N things / needs you.
2. **Merged:** PR links, one line each.
3. **Reverted:** anything that broke production and was rolled back.
4. **Needs you:** settings, data changes or decisions, each with a deadline if there is one.
5. **Upcoming deadlines:** model EOLs, Node EOL, anything within 6 months.

Keep it under 200 words.

## Repository setup this relies on

- A ruleset on `main` requires a PR plus the `build`, `Vercel` and `Smoke test` checks, and blocks force pushes. A preview smoke test that failed on a rate limit blocks the merge until it is re-run; re-run it once, after any other smoke test has finished. The production check after a merge is still this skill's job.
- Repository secrets `CRON_SECRET` and `VERCEL_AUTOMATION_BYPASS_SECRET` let the smoke test reach protected previews and `/api/health`. If the smoke test reports "Deployment is protected", the bypass secret is missing or wrong: report it, and merge nothing that run.
