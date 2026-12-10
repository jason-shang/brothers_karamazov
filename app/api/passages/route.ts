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

  // Skip the table of contents by starting after the first actual "Book I." prose marker
  const lines = raw.split(/\r?\n/);
  let currentBook = "Book I";
  let currentChapter = "Chapter I";
  let passedToc = false;
  let buffer: string[] = [];
  const paragraphs: IndexedParagraph[] = [];

  const flush = () => {
    if (!passedToc || buffer.length === 0) {
      buffer = [];
      return;
    }
    const text = buffer
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    buffer = [];
    if (text.length >= 90 && text.length <= 950) {
      paragraphs.push({
        id: `p-${paragraphs.length}`,
        book: currentBook,
        chapter: currentChapter,
        text,
        lower: text.toLowerCase(),
      });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!passedToc) {
      // The real prose starts after line ~200 when "Alexey Fyodorovitch" or second "Part I" appears
      if (i > 160 && (/^Part\s+I\b/i.test(trimmed) || /^Book\s+I\./i.test(trimmed))) {
        passedToc = true;
      } else {
        continue;
      }
    }

    if (/^Book\s+[IVXLC]+\./i.test(trimmed)) {
      flush();
      currentBook = trimmed.slice(0, 72);
      continue;
    }
    if (/^Chapter\s+[IVXLC]+\./i.test(trimmed)) {
      flush();
      currentChapter = trimmed.slice(0, 72);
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

function extractRibbonQuote(text: string): string {
  // Prefer a crisp quoted sentence or first evocative sentence under 115 chars
  const quoteMatch = text.match(/[“"][^”"]{24,112}[”"]/);
  if (quoteMatch) {
    return quoteMatch[0].replace(/^["“]|["”]$/g, "").trim();
  }
  const sentences = text.split(/(?<=[.!?])\s+/);
  const candidate =
    sentences.find((s) => s.length >= 34 && s.length <= 112) ??
    sentences[0] ??
    text;
  if (candidate.length <= 112) return candidate.trim();
  return `${candidate.slice(0, 106).replace(/\s+\S*$/, "").trim()}…`;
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

  const terms = [
    ...(encounter?.passageKeywords ?? []),
    ...tokenizeQuery(query),
  ];

  const uniqueTerms = Array.from(new Set(terms.map((t) => t.toLowerCase())));
  const scored: PassageHit[] = [];

  for (const para of index) {
    let score = 0;
    for (let i = 0; i < uniqueTerms.length; i++) {
      const term = uniqueTerms[i];
      if (para.lower.includes(term)) {
        // Weight user query terms slightly higher than baseline character keywords
        score += i >= (encounter?.passageKeywords.length ?? 0) ? 3 : 2;
      }
    }
    if (score >= 3) {
      // Bonus for dialogue or evocative medium-length excerpts
      if (para.text.includes("“") || para.text.includes('"')) score += 1;
      if (para.text.length >= 160 && para.text.length <= 460) score += 1;
      scored.push({
        id: para.id,
        book: para.book,
        chapter: para.chapter,
        excerpt:
          para.text.length > 340
            ? `${para.text.slice(0, 336).replace(/\s+\S*$/, "")}…`
            : para.text,
        ribbonQuote: extractRibbonQuote(para.text),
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
    picked.push({
      id: "fallback",
      book: "The Brothers Karamazov",
      chapter: encounter.location,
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
