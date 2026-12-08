import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseURL, getSupabaseKey } from "@/lib/utils";
import { embed, rerank } from "@/lib/gateway";
import characterPrompts from "@/public/characterPrompts.json";
import generalPrompts from "@/public/generalPrompts.json";
import type { Message } from "@/app/api/chat/route";

export interface CharacterPromptData {
  [scene: string]: {
    [character: string]: {
      system: string;
      user: string;
    };
  };
}

export interface GeneralPromptData {
  user: string;
  role_play_grand_inquisitor_ivan: string;
  role_play_grand_inquisitor_alyosha: string;
  role_play_devil: string;
}

const SUMMARY_SOURCE = "../public/texts/summary.txt";
const ORIGINAL_TEXT_SOURCE = "../public/texts/the_brothers_karamazov.txt";
const CANDIDATES_PER_SOURCE = 20;
const NUM_SUMMARIES = 4;
const NUM_ORIGINAL_TEXTS = 3;

const searchSource = async (
  client: SupabaseClient,
  queryEmbedding: number[],
  source: string
): Promise<string[]> => {
  const { data, error } = await client.rpc("match_documents_v2", {
    query_embedding: queryEmbedding,
    match_count: CANDIDATES_PER_SOURCE,
    filter: { source },
  });
  if (error) throw error;
  return (data as { content: string }[]).map((row) => row.content);
};

// Vector search in Supabase for the top 20 summary and original-text chunks,
// then rerank down to the 4 best summaries and 3 best original passages.
export const retrieveContextDocuments = async (prompt: string) => {
  const client = createClient(getSupabaseURL(), getSupabaseKey());
  const [queryEmbedding] = await embed([prompt]);

  const [summaries, originalTexts] = await Promise.all([
    searchSource(client, queryEmbedding, SUMMARY_SOURCE),
    searchSource(client, queryEmbedding, ORIGINAL_TEXT_SOURCE),
  ]);

  try {
    const [rerankedSummaries, rerankedOriginalTexts] = await Promise.all([
      rerank(prompt, summaries, NUM_SUMMARIES),
      rerank(prompt, originalTexts, NUM_ORIGINAL_TEXTS),
    ]);
    return [...rerankedSummaries, ...rerankedOriginalTexts];
  } catch (error) {
    // If reranking is unavailable, fall back to plain similarity order.
    console.error(error);
    return [
      ...summaries.slice(0, NUM_SUMMARIES),
      ...originalTexts.slice(0, NUM_ORIGINAL_TEXTS),
    ];
  }
};

// embed XML tags into messages
const formatMessages = async (messages: Message[]) => {
  if (messages.length == 0) {
    return "";
  }

  const xmlMessages = messages
    .map(
      (message) => `
        <message>
        <role>${message.role}</role>
        <message_content>${message.content}</message_content>
        </message>
    `
    )
    .join("\n");

  const xmlString = `
    <messages>
    ${xmlMessages}
    </messages>
    `;

  return xmlString;
};

// structure long document prompt for long context windows as suggested by https://docs.anthropic.com/claude/docs/long-context-window-tips#structuring-long-documents
export const structureSystemPrompt = async (
  messages: Message[],
  scene: string,
  character: string
) => {
  const characterPromptsFormatted = characterPrompts as CharacterPromptData;
  const generalPromptsFormatted = generalPrompts as GeneralPromptData;

  const prompt = characterPromptsFormatted[scene][character]["system"];

  const messagesTruncated = messages.slice(-6);
  const xmlMessages = await formatMessages(messagesTruncated);

  // retrieve context documents based on prompt and previous messages
  const promptAndMessages =
    prompt + "Here is the dialogue so far for context:\n" + xmlMessages;
  const contextDocuments = await retrieveContextDocuments(promptAndMessages);

  // embed XML tags into list of documents
  const taggedDocuments: string[] = contextDocuments.map((doc, index) => {
    const taggedStr = `<document id="${
      index + 1
    }">\n<document_content>\n${doc}\n<document_content>\n</document>`;
    return taggedStr;
  });
  const documentString: string =
    "<documents>\n" + taggedDocuments.join("\n") + "\n<documents>\n";

  let generalPromptRole: string = "user";
  if (character === "Ivan's Devil") {
    generalPromptRole = "role_play_devil";
  } else if (character === "Ivan-roleplay") {
    generalPromptRole = "role_play_grand_inquisitor_alyosha";
  } else if (character === "Alyosha-roleplay") {
    generalPromptRole = "role_play_grand_inquisitor_ivan";
  }

  const finalPrompt: string =
    promptAndMessages +
    "Here are some documents for you to reference for your task:\n" +
    documentString +
    generalPromptsFormatted[generalPromptRole as keyof GeneralPromptData];
  return finalPrompt;
};
