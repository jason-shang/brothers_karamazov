import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getEncounter, type PassageResult, type SceneId } from "@/lib/storyData";

export const runtime = "nodejs";

interface IndexedPassage {
  id: string;
  book: string;
  chapter: string;
  text: string;
  lower: string;
  tokens: Set<string>;
}

const STOP_WORDS = new Set([
  "the", "and", "that", "have", "for", "not", "with", "you", "this", "but",
  "his", "from", "they", "say", "her", "she", "will", "one", "all", "would",
  "there", "their", "what", "about", "which", "when", "make", "can", "like",
  "time", "just", "him", "know", "take", "into", "year", "your", "some",
  "could", "them", "other", "than", "then", "now", "look", "only", "come",
  "its", "over", "think", "also", "back", "after", "use", "two", "how",
  "our", "well", "way", "even", "new", "want", "because", "any", "these",
  "give", "most", "was", "were", "been", "being", "are", "had", "has",
  "did", "does", "doing", "still", "very", "here", "where", "why", "who",
  "whom", "tell", "really", "truly", "feel", "said", "must", "much", "more",
]);

let cachedIndex: IndexedPassage[] | null = null;

function tokenize(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function buildNovelIndex(): IndexedPassage[] {
  if (cachedIndex) return cachedIndex;

  const filePath = path.join(process.cwd(), "public", "texts", "the_brothers_karamazov.txt");
  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/);

  // Skip Table of Contents: novel body starts at "PART I" (around line 139)
  let startIdx = 0;
  for (let i = 0; i < Math.min(lines.length, 300); i++) {
    if (lines[i].trim() === "PART I") {
      startIdx = i + 1;
      break;
    }
  }

  let currentBook = "Book I. The History Of A Family";
  let currentChapter = "Chapter I. Fyodor Pavlovitch Karamazov";
  const passages: IndexedPassage[] = [];
  let paragraphLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join(" ").replace(/\s+/g, " ").trim();
    paragraphLines = [];

    if (joined.length < 140) return;
    if (/^\[?\d+\]/.test(joined)) return; // Skip footnote entries

    const trimmed = trimToCleanExcerpt(joined, 440);
    if (trimmed.length < 120) return;

    const lower = trimmed.toLowerCase();
    const tokens = new Set(tokenize(trimmed));
    if (tokens.size < 8) return;

    passages.push({
      id: `p-${passages.length}`,
      book: currentBook,
      chapter: currentChapter,
      text: trimmed,
      lower,
      tokens,
    });
  };

  for (let i = startIdx; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (trimmed === "Footnotes") {
      flushParagraph();
      break;
    }

    if (trimmed === "") {
      flushParagraph();
      continue;
    }

    if (/^PART [IVX]+$/.test(trimmed)) {
      flushParagraph();
      continue;
    }

    if (/^Book [IVX]+\./.test(trimmed)) {
      flushParagraph();
      currentBook = trimmed;
      continue;
    }

    if (trimmed === "EPILOGUE") {
      flushParagraph();
      currentBook = "Epilogue";
      continue;
    }

    if (/^Chapter [IVX]+\.?$/.test(trimmed)) {
      flushParagraph();
      const nextLine = (lines[i + 1] ?? "").trim();
      if (nextLine && nextLine.length < 95 && !/[.!?]$/.test(nextLine)) {
        currentChapter = `${trimmed} ${nextLine}`;
        i += 1;
      } else {
        currentChapter = trimmed;
      }
      continue;
    }

    paragraphLines.push(trimmed);
  }

  flushParagraph();
  cachedIndex = passages;
  return passages;
}

function trimToCleanExcerpt(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars);
  const lastSentence = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("! "),
    slice.lastIndexOf("? "),
    slice.lastIndexOf(".” "),
    slice.lastIndexOf("?” "),
    slice.lastIndexOf("!” ")
  );
  if (lastSentence > maxChars * 0.52) {
    return slice.slice(0, lastSentence + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(" ");
  return `${slice.slice(0, lastSpace > 80 ? lastSpace : maxChars).trim()}…`;
}

function extractRibbonLine(excerpt: string): string {
  // Prefer a crisp, poetic single sentence or clause between 48 and 96 chars
  const sentences = excerpt
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…—])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30);

  const ideal = sentences.find((s) => s.length >= 44 && s.length <= 96);
  if (ideal) return ideal;

  const first = sentences[0] ?? excerpt;
  if (first.length <= 94) return first;
  const cut = first.slice(0, 90);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 45 ? lastSpace : 88).trim()}…`;
}

function findPassages(scene: string, character: string, query: string): PassageResult[] {
  const index = buildNovelIndex();
  const encounter = getEncounter(scene as SceneId, character);

  const queryTokens = tokenize(query);
  const characterKeywords = encounter?.passageKeywords ?? [];
  const preferredBooks = encounter?.passageBooks ?? [];

  const scored: Array<{ item: IndexedPassage; score: number }> = [];

  for (let i = 0; i < index.length; i++) {
    const item = index[i];
    let score = 0;

    // 1. Canonical Book affinity (keeps prose faithful to the Act's exact time & place!)
    if (preferredBooks.length > 0) {
      const bookRank = preferredBooks.findIndex((b) => item.book.startsWith(b));
      if (bookRank === 0) score += 7.5;
      else if (bookRank > 0) score += 4.5;
    }

    // 2. Query term overlap (strongest signal when user asks a question)
    if (queryTokens.length > 0) {
      let queryHits = 0;
      for (const qt of queryTokens) {
        if (item.tokens.has(qt)) {
          queryHits += 1;
          score += 5.2;
        } else if (qt.length >= 5 && item.lower.includes(qt)) {
          queryHits += 0.6;
          score += 2.6;
        }
      }
      if (queryHits >= 2) {
        score += queryHits * 1.4;
      }
    }

    // 3. Curated encounter keywords
    for (const kw of characterKeywords) {
      if (kw.includes(" ")) {
        if (item.lower.includes(kw)) score += 4.2;
      } else if (item.tokens.has(kw) || item.lower.includes(kw)) {
        score += 2.1;
      }
    }

    if (score <= 0) continue;

    // 4. Favor vivid, readable excerpts (with dialogue quotes or evocative length)
    if (item.text.length >= 210 && item.text.length <= 440) score += 1.1;
    if (item.text.includes("“") || item.text.includes('"')) score += 0.7;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);

  // Pick top 4 diverse passages (avoid duplicate chapters back-to-back where possible)
  const chosen: PassageResult[] = [];
  const chapterCount = new Map<string, number>();

  for (const entry of scored) {
    if (chosen.length >= 4) break;
    const chKey = `${entry.item.book}|${entry.item.chapter}`;
    const used = chapterCount.get(chKey) ?? 0;
    if (used >= 2) continue;

    chapterCount.set(chKey, used + 1);
    chosen.push({
      id: entry.item.id,
      book: entry.item.book,
      chapter: entry.item.chapter,
      excerpt: entry.item.text,
      ribbonLine: extractRibbonLine(entry.item.text),
      score: Math.round(entry.score * 10) / 10,
    });
  }

  return chosen;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      scene?: string;
      character?: string;
      query?: string;
    };
    const scene = typeof body.scene === "string" ? body.scene : "scene1";
    const character = typeof body.character === "string" ? body.character : "";
    const query = typeof body.query === "string" ? body.query : "";

    const passages = findPassages(scene, character, query);
    return NextResponse.json({ passages });
  } catch (error) {
    console.error("Error in /api/passages:", error);
    return NextResponse.json({ passages: [], error: "Unable to read passages" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const scene = searchParams.get("scene") ?? "scene1";
    const character = searchParams.get("character") ?? "";
    const query = searchParams.get("query") ?? "";

    const passages = findPassages(scene, character, query);
    return NextResponse.json({ passages });
  } catch (error) {
    console.error("Error in /api/passages:", error);
    return NextResponse.json({ passages: [], error: "Unable to read passages" }, { status: 500 });
  }
}
