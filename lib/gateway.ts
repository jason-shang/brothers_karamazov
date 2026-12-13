import OpenAI from "openai";
import { getVercelOidcToken } from "@vercel/oidc";

// Every model call (chat, embeddings, rerank) goes through Vercel AI Gateway.
// On Vercel deployments the gateway is authenticated with the deployment's
// OIDC token, so no API key needs to be stored. For local development, either
// run `vercel env pull` (writes VERCEL_OIDC_TOKEN) or set AI_GATEWAY_API_KEY.

export const GATEWAY_BASE_URL = "https://ai-gateway.vercel.sh/v1";

export const CHAT_MODEL = "mistral/mistral-small";
export const EMBEDDING_MODEL = "voyage/voyage-4";
export const EMBEDDING_DIMENSIONS = 1024; // must match documents_v2.embedding
export const RERANK_MODEL = "voyage/rerank-3-lite";

export async function getGatewayToken(): Promise<string> {
  if (process.env.AI_GATEWAY_API_KEY) return process.env.AI_GATEWAY_API_KEY;
  return getVercelOidcToken();
}

// The OIDC token rotates, so build a fresh client per request.
export async function getGatewayClient(): Promise<OpenAI> {
  return new OpenAI({ apiKey: await getGatewayToken(), baseURL: GATEWAY_BASE_URL });
}

export async function embed(texts: string[]): Promise<number[][]> {
  const client = await getGatewayClient();
  const response = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: texts,
    dimensions: EMBEDDING_DIMENSIONS,
  });
  return response.data
    .sort((a, b) => a.index - b.index)
    .map((item) => item.embedding);
}

interface RerankResponse {
  results: { index: number; relevance_score: number }[];
}

// Returns the topN documents, most relevant first.
export async function rerank(
  query: string,
  documents: string[],
  topN: number
): Promise<string[]> {
  if (documents.length === 0) return [];
  const response = await fetch(`${GATEWAY_BASE_URL}/rerank`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await getGatewayToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: RERANK_MODEL,
      query,
      documents,
      top_n: topN,
    }),
  });
  if (!response.ok) {
    throw new Error(`Rerank failed (${response.status}): ${await response.text()}`);
  }
  const data = (await response.json()) as RerankResponse;
  return data.results.map((result) => documents[result.index]);
}
