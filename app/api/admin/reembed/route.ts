// TEMPORARY: one-off migration route. Remove before merging.
// Fills documents_v2.embedding for rows that don't have one yet, using the
// AI Gateway embedding model. Only runs on preview deployments, which are
// behind Vercel Authentication.
import { createClient } from "@supabase/supabase-js";
import { getSupabaseURL, getSupabaseKey } from "@/lib/utils";
import { embed } from "@/lib/gateway";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH_SIZE = 120; // free-tier Gateway allows ~5 embedding requests a minute
const MAX_BATCHES_PER_CALL = 4;

export async function GET() {
  try {
    return await run();
  } catch (error) {
    console.error(error);
    return Response.json({ ok: false, error: String(error) }, { status: 500 });
  }
}

async function run() {
  if (process.env.VERCEL_ENV !== "preview") {
    return new Response("Not found", { status: 404 });
  }

  const client = createClient(getSupabaseURL(), getSupabaseKey());
  let updated = 0;

  for (let i = 0; i < MAX_BATCHES_PER_CALL; i++) {
    const { data: rows, error } = await client
      .from("documents_v2")
      .select("id, content")
      .is("embedding", null)
      .limit(BATCH_SIZE);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    if (!rows || rows.length === 0) break;

    const vectors = await embed(rows.map((row) => row.content ?? ""));
    const { error: upsertError } = await client.from("documents_v2").upsert(
      rows.map((row, j) => ({ id: row.id, embedding: JSON.stringify(vectors[j]) })),
      { onConflict: "id" }
    );
    if (upsertError) {
      return Response.json({ ok: false, error: upsertError.message }, { status: 500 });
    }
    updated += rows.length;
  }

  const { count } = await client
    .from("documents_v2")
    .select("id", { count: "exact", head: true })
    .is("embedding", null);

  return Response.json({ ok: true, updated, remaining: count });
}
