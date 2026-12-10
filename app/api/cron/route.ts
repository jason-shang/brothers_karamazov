import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseURL, getSupabaseKey } from "@/lib/utils";

export async function GET(req: Request) {
  const authHeader = req.headers.get("Authorization");
  const expected = `Bearer ${process.env.CRON_SECRET}`;

  if (authHeader !== expected) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const supabase = createClient(getSupabaseURL(), getSupabaseKey());

    // keep Supabase project alive
    // combined read + write activity
    const { data, error } = await supabase
      .from("keep_alive")
      .upsert(
        {
          id: 1,
          last_ping: new Date().toISOString(),
        },
        {
          onConflict: "id",
        }
      )
      .select();

    // lightweight query
    await supabase.from("documents_v2").select("id").limit(1);

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      pinged: !!data?.length,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Supabase cron ping failed:", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
