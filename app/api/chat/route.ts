import type OpenAI from "openai";
import { CHAT_MODEL, getGatewayClient } from "@/lib/gateway";
import { structureSystemPrompt } from "./prompts";

// Node.js runtime so the Vercel OIDC token can authenticate AI Gateway.
export const maxDuration = 60;

export interface Message {
  role: string;
  content: string;
}

function toTextStream(
  response: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>
): ReadableStream {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of response) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) {
            controller.enqueue(encoder.encode(delta));
          }
        }
        controller.close();
      } catch (err) {
        console.error("Stream error:", err);
        controller.error(err);
      }
    },
  });
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const messages = data.messages as Message[];
    const scene = data.scene as string;
    const character = data.character as string;

    const systemPrompt = await structureSystemPrompt(messages, scene, character);

    const client = await getGatewayClient();
    const response = await client.chat.completions.create({
      model: CHAT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        ...(messages as OpenAI.Chat.Completions.ChatCompletionMessageParam[]),
      ],
      max_tokens: 400,
      stream: true,
    });

    return new Response(toTextStream(response), {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
