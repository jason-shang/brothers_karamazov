import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getCharacterEncounter, type SceneId } from "@/lib/storyData";

export interface PassageHit {
  id: string;
  book: string;
  chapter: string;
  excerpt: string;
  ribbonQuote: string;
  score: number;
}

interface IndexedParagraph {
  id: string;
  book: string;
  chapter: string;
  text: string;
  lower: string;
}

let cachedIndex: IndexedParagraph[] | null = null;

function buildNovelIndex(): IndexedParagraph[] {
  if (cachedIndex) return cachedIndex;

  const filePath = path.join(
    process.cwd(),
    "public",
    "texts",
    "the_brothers_karamazov.txt"
  );

  let raw = "";
  try {
    raw = fs.readFileSync(filePath, "utf-8");
  } catch {
    cachedIndex = [];
    return cachedIndex;
  }

  // The Constance Garnett TOC occupies lines 1–135; novel body begins at "PART I" (line 139)
  const lines = raw.split(/\r?\n/);
  let currentBook = "Book I. The History Of A Family";
  let currentChapter = "Chapter I. Fyodor Pavlovitch Karamazov";
  let inBody = false;
  let buffer: string[] = [];
  const paragraphs: IndexedParagraph[] = [];

  const flush = () => {
    if (!inBody || buffer.length === 0) {
      buffer = [];
      return;
    }
    const text = buffer
      .join(" ")
      .replace(/\s+/g, " ")
      .replace(/_([^_]+)_/g, "$1")
      .trim();
    buffer = [];
    // Include Dostoevsky's full speeches (Rebellion, Grand Inquisitor, Zossima, Courtroom)
    if (text.length >= 90 && text.length <= 6000) {
      paragraphs.push({
        id: `p-${paragraphs.length}`,
        book: currentBook,
        chapter: currentChapter,
        text,
        lower: text.replace(/\u2010/g, "-").toLowerCase(),
      });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!inBody) {
      if (i > 134 && trimmed === "PART I") {
        inBody = true;
      }
      continue;
    }

    if (/^Footnotes$/i.test(trimmed)) {
      flush();
      break;
    }

    if (/^PART\s+[IVX]+$/i.test(trimmed)) {
      flush();
      continue;
    }

    if (/^(Book\s+[IVXLC]+\.|EPILOGUE)/i.test(trimmed)) {
      flush();
      currentBook = trimmed === "EPILOGUE" ? "Epilogue" : trimmed;
      continue;
    }

    // Chapter headers span two lines in the Garnett text: "Chapter X." followed by the title
    if (/^Chapter\s+[IVXLC]+\.$/i.test(trimmed)) {
      flush();
      let j = i + 1;
      while (j < lines.length && lines[j].trim() === "") j++;
      const title = j < lines.length ? lines[j].trim() : "";
      currentChapter = title ? `${trimmed} ${title}` : trimmed;
      i = j;
      continue;
    }

    if (trimmed === "") {
      flush();
    } else {
      buffer.push(trimmed);
    }
  }
  flush();

  cachedIndex = paragraphs;
  return cachedIndex;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?]["”]?)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function extractVerbatimExcerpt(
  text: string,
  terms: string[],
  maxLen = 340
): string {
  if (text.length <= maxLen) return text;

  const sentences = splitSentences(text);
  // Anchor around the sentence with the strongest keyword match
  let bestIdx = 0;
  let bestHits = -1;
  for (let i = 0; i < sentences.length; i++) {
    const low = sentences[i].replace(/\u2010/g, "-").toLowerCase();
    let hits = 0;
    for (const t of terms) {
      if (low.includes(t)) hits++;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestIdx = i;
    }
  }

  let acc = "";
  for (let i = bestIdx; i < sentences.length; i++) {
    const next = acc ? `${acc} ${sentences[i]}` : sentences[i];
    if (next.length > maxLen) break;
    acc = next;
  }
  if (acc.length >= 60) return acc.replace(/^[“"]|[”"]$/g, "").trim();

  const fallback = sentences[bestIdx] ?? text;
  const cleaned = fallback.replace(/^[“"]|[”"]$/g, "").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 4).replace(/\s+\S*$/, "")}…`;
}

function extractRibbonQuote(text: string, terms: string[]): string {
  const sentences = splitSentences(text);
  // Prefer a complete verbatim sentence containing a matched term within ribbon length
  const matching = sentences.filter((s) => {
    const low = s.replace(/\u2010/g, "-").toLowerCase();
    return terms.some((t) => low.includes(t));
  });
  const pool = matching.length > 0 ? matching : sentences;
  const ideal = pool.find((s) => {
    const clean = s.replace(/^["“]|["”]$/g, "").trim();
    return clean.length >= 34 && clean.length <= 145;
  });
  const raw = ideal ?? pool[0] ?? text;
  const cleaned = raw.replace(/^["“]|["”]$/g, "").trim();
  if (cleaned.length <= 148) return cleaned;
  return `${cleaned.slice(0, 142).replace(/\s+\S*$/, "").trim()}…`;
}

function tokenizeQuery(input: string): string[] {
  const stop = new Set([
    "the",
    "and",
    "for",
    "that",
    "with",
    "you",
    "this",
    "from",
    "have",
    "your",
    "what",
    "about",
    "into",
    "were",
    "been",
    "they",
    "their",
    "will",
    "would",
    "could",
    "does",
    "there",
  ]);
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w))
    .slice(0, 10);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const scene = (url.searchParams.get("scene") ?? "scene1") as SceneId;
  const character = url.searchParams.get("character") ?? "";
  const query = url.searchParams.get("q") ?? "";
  const limitParam = Number(url.searchParams.get("limit") ?? "3");
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(5, limitParam))
    : 3;

  const index = buildNovelIndex();
  const encounter = getCharacterEncounter(scene, character);
  const preferredBooks = (encounter?.preferredBooks ?? []).map((b) =>
    b.toLowerCase()
  );

  const keywordTerms = (encounter?.passageKeywords ?? []).map((t) =>
    t.toLowerCase()
  );
  const queryTerms = tokenizeQuery(query);
  const querySet = new Set(queryTerms);
  const uniqueTerms = Array.from(new Set([...queryTerms, ...keywordTerms]));

  const scored: PassageHit[] = [];

  for (const para of index) {
    let termScore = 0;
    for (const term of uniqueTerms) {
      if (para.lower.includes(term)) {
        termScore += querySet.has(term) ? 3 : 2;
      }
    }
    if (termScore >= 2) {
      let score = termScore;
      // Strongly prefer passages from the exact Books belonging to this Act & encounter
      const paraBookLower = para.book.toLowerCase();
      if (preferredBooks.some((pb) => paraBookLower.startsWith(pb))) {
        score += 5;
      }
      if (para.text.includes("“") || para.text.includes('"')) score += 1;
      if (para.text.length >= 140 && para.text.length <= 700) score += 1;
      scored.push({
        id: para.id,
        book: para.book,
        chapter: para.chapter,
        excerpt: extractVerbatimExcerpt(para.text, uniqueTerms, 340),
        ribbonQuote: extractRibbonQuote(para.text, uniqueTerms),
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Deduplicate by chapter so results feel varied and literary
  const picked: PassageHit[] = [];
  const seenChapters = new Set<string>();
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!seenChapters.has(item.chapter) || scored.length < limit * 2) {
      picked.push(item);
      seenChapters.add(item.chapter);
    }
  }

  if (picked.length === 0 && encounter) {
    const [bookPart, chapterPart] = encounter.fallbackAttribution.split(" · ");
    picked.push({
      id: "fallback",
      book: bookPart ?? "The Brothers Karamazov",
      chapter: chapterPart ?? encounter.fallbackAttribution,
      excerpt: encounter.fallbackQuote,
      ribbonQuote: encounter.fallbackQuote,
      score: 1,
    });
  }

  return NextResponse.json({
    scene,
    character,
    passages: picked,
  });
}
