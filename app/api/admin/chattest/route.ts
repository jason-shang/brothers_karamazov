// TEMPORARY: preview-only smoke test for the chat route. Remove before merging.
import { POST } from "../../chat/route";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== "preview") {
    return new Response("Not found", { status: 404 });
  }
  const q = new URL(req.url).searchParams.get("q") ?? "Who killed your father?";
  const started = Date.now();
  const res = await POST(
    new Request("http://local/api/chat", {
      method: "POST",
      body: JSON.stringify({
        messages: [{ role: "user", content: q }],
        scene: "scene3",
        character: "Smerdyakov",
      }),
    })
  );
  const text = await res.text();
  return Response.json({ status: res.status, ms: Date.now() - started, text });
}
