import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getCharacterNode, type ActId, type PassageExcerpt } from "@/lib/storyData";

export const runtime = "nodejs";

interface IndexedParagraph {
  id: string;
  book: string;
  chapter: string;
  text: string;
  lower: string;
  tokens: Set<string>;
}

const STOPWORDS = new Set([
  "about",
  "after",
  "again",
  "against",
  "almost",
  "alone",
  "along",
  "already",
  "also",
  "always",
  "among",
  "another",
  "around",
  "asked",
  "because",
  "before",
  "being",
  "below",
  "between",
  "both",
  "came",
  "cannot",
  "come",
  "could",
  "does",
  "doing",
  "done",
  "down",
  "during",
  "each",
  "even",
  "ever",
  "every",
  "first",
  "from",
  "give",
  "going",
  "gone",
  "good",
  "great",
  "have",
  "having",
  "here",
  "hers",
  "herself",
  "himself",
  "into",
  "just",
  "keep",
  "know",
  "last",
  "left",
  "less",
  "like",
  "little",
  "long",
  "look",
  "made",
  "make",
  "many",
  "might",
  "more",
  "most",
  "much",
  "must",
  "myself",
  "never",
  "next",
  "nothing",
  "only",
  "other",
  "others",
  "ours",
  "over",
  "part",
  "perhaps",
  "place",
  "please",
  "quite",
  "rather",
  "really",
  "right",
  "said",
  "same",
  "seem",
  "seemed",
  "seen",
  "should",
  "show",
  "since",
  "some",
  "something",
  "still",
  "such",
  "take",
  "tell",
  "than",
  "that",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "thing",
  "things",
  "think",
  "this",
  "those",
  "though",
  "thought",
  "through",
  "time",
  "today",
  "together",
  "told",
  "tonight",
  "took",
  "toward",
  "truly",
  "under",
  "until",
  "upon",
  "very",
  "want",
  "well",
  "went",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "whom",
  "will",
  "with",
  "within",
  "without",
  "word",
  "words",
  "world",
  "would",
  "your",
  "yourself",
]);

const CHARACTER_ALIASES: Record<string, string[]> = {
  "Father Zossima": ["zossima", "elder", "markel", "monk", "cell", "duel", "active love"],
  Fyodor: ["fyodor", "pavlovitch", "buffoon", "diderot", "carriage", "monastery", "dinner"],
  "Ivan-roleplay": ["inquisitor", "ivan", "alyosha", "freedom", "bread", "miracle", "ticket", "kiss"],
  "Alyosha-roleplay": ["alyosha", "ivan", "inquisitor", "jesus", "kiss", "freedom", "rebellion", "children"],
  Alyosha: ["alyosha", "cana", "galilee", "stars", "earth", "onion", "zossima", "rakitin"],
  Grushenka: ["grushenka", "mokroe", "onion", "mitya", "falcon", "poles", "champagne"],
  Dmitry: ["mitya", "dmitri", "grushenka", "mokroe", "babe", "siberia", "three thousand", "verdict"],
  Smerdyakov: ["smerdyakov", "murder", "permitted", "ivan", "stocking", "three thousand", "france"],
  Ivan: ["ivan", "smerdyakov", "snow", "peasant", "permitted", "guilt", "fever", "murderer"],
  "Ivan's Devil": ["devil", "gentleman", "nightmare", "couch", "geological", "cataclysm", "quadrillion", "hosanna"],
  Katerina: ["katerina", "letter", "mathematical", "witness", "ivan", "mitya", "five thousand"],
  Fetyukovich: ["fetyukovitch", "counsel", "jury", "verdict", "guilty", "father", "psychology", "defense"],
};

let cachedParagraphs: IndexedParagraph[] | null = null;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z\u0400-\u04ff\s'-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ""))
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function cleanDisplayExcerpt(raw: string, maxLen = 460): string {
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLen) return normalized;

  const slice = normalized.slice(0, maxLen);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("! "),
    slice.lastIndexOf("? "),
    slice.lastIndexOf(".” "),
    slice.lastIndexOf("!” "),
    slice.lastIndexOf("?” ")
  );
  if (lastSentenceEnd > 180) {
    return slice.slice(0, lastSentenceEnd + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(" ");
  return `${slice.slice(0, lastSpace > 120 ? lastSpace : maxLen).trim()}…`;
}

function extractRibbonLine(paragraph: string, queryTerms: string[]): string {
  const sentences = paragraph
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?…][”"']?)\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 28);

  if (sentences.length === 0) {
    return cleanDisplayExcerpt(paragraph, 118);
  }

  let best = sentences[0];
  let bestScore = -1;

  for (const s of sentences) {
    const lower = s.toLowerCase();
    let score = 0;
    for (const term of queryTerms) {
      if (lower.includes(term)) score += 3;
    }
    if (s.length >= 42 && s.length <= 125) score += 2.2;
    else if (s.length <= 165) score += 1.0;
    if (s.includes("“") || s.includes('"') || s.includes("—")) score += 0.6;

    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }

  if (best.length > 128) {
    const cut = best.slice(0, 125);
    const space = cut.lastIndexOf(" ");
    return `${cut.slice(0, space > 60 ? space : 125).trim()}…`;
  }
  return best;
}

function loadNovelIndex(): IndexedParagraph[] {
  if (cachedParagraphs) return cachedParagraphs;

  const novelPath = path.join(
    process.cwd(),
    "public",
    "texts",
    "the_brothers_karamazov.txt"
  );
  const raw = fs.readFileSync(novelPath, "utf-8");

  const startMarker = raw.indexOf("\nPART I\n");
  const footnotesMarker = raw.lastIndexOf("\nFootnotes\n");
  const body = raw.slice(
    startMarker >= 0 ? startMarker : 0,
    footnotesMarker > startMarker ? footnotesMarker : raw.length
  );

  const lines = body.split(/\r?\n/);
  const indexed: IndexedParagraph[] = [];

  let currentBook = "Book I. The History Of A Family";
  let currentChapter = "Chapter I";
  let buffer: string[] = [];
  let awaitingChapterTitle = false;
  let paragraphCounter = 0;

  const flushBuffer = () => {
    if (buffer.length === 0) return;
    const joined = buffer.join(" ").replace(/\s+/g, " ").trim();
    buffer = [];
    if (joined.length < 115) return;
    if (/^(PART |Book |Chapter |EPILOGUE)/i.test(joined)) return;

    const cleanText = cleanDisplayExcerpt(joined, 470);
    const lower = joined.toLowerCase();
    const tokens = new Set(tokenize(joined));
    if (tokens.size < 8) return;

    paragraphCounter += 1;
    indexed.push({
      id: `tbk-${paragraphCounter}`,
      book: currentBook,
      chapter: currentChapter,
      text: cleanText,
      lower,
      tokens,
    });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();

    if (trimmed === "") {
      flushBuffer();
      continue;
    }

    if (/^PART\s+[IVX]+$/i.test(trimmed)) {
      flushBuffer();
      continue;
    }

    if (/^EPILOGUE$/i.test(trimmed)) {
      flushBuffer();
      currentBook = "Epilogue";
      currentChapter = "Epilogue";
      continue;
    }

    if (/^Book\s+[IVX]+\./.test(trimmed)) {
      flushBuffer();
      currentBook = trimmed;
      continue;
    }

    if (/^Chapter\s+[IVX]+\.?$/.test(trimmed)) {
      flushBuffer();
      currentChapter = trimmed.replace(/\.$/, "");
      awaitingChapterTitle = true;
      continue;
    }

    if (awaitingChapterTitle) {
      awaitingChapterTitle = false;
      if (trimmed.length < 95) {
        currentChapter = `${currentChapter} · ${trimmed}`;
        continue;
      }
    }

    buffer.push(trimmed);
  }
  flushBuffer();

  cachedParagraphs = indexed;
  return indexed;
}

function rankPassages(
  scene: string,
  character: string,
  query: string,
  limit = 4
): PassageExcerpt[] {
  const index = loadNovelIndex();
  const node = getCharacterNode(scene as ActId, character);

  const queryTokens = tokenize(query);
  const queryTokenSet = new Set(queryTokens);
  const queryBigrams: string[] = [];
  for (let i = 0; i < queryTokens.length - 1; i += 1) {
    queryBigrams.push(`${queryTokens[i]} ${queryTokens[i + 1]}`);
  }

  const aliases = CHARACTER_ALIASES[character] ?? node?.searchKeywords ?? [];
  const preferredBooks = node?.preferredBooks ?? [];
  const thematicKeywords = node?.searchKeywords ?? [];

  const scored: Array<{
    para: IndexedParagraph;
    score: number;
    matchedTerms: string[];
  }> = [];

  for (const para of index) {
    let score = 0;
    const matchedTerms: string[] = [];

    // 1. Chronological Book affinity
    let inPreferredBook = false;
    for (let b = 0; b < preferredBooks.length; b += 1) {
      if (para.book.startsWith(preferredBooks[b])) {
        score += b === 0 ? 5.5 : 3.2;
        inPreferredBook = true;
        break;
      }
    }

    // 2. Character aliases & scene thematic anchors
    let aliasHits = 0;
    for (const alias of aliases) {
      if (alias.includes(" ")) {
        if (para.lower.includes(alias)) {
          score += 3.2;
          aliasHits += 1;
          matchedTerms.push(alias);
        }
      } else if (para.tokens.has(alias)) {
        score += 2.2;
        aliasHits += 1;
        matchedTerms.push(alias);
      }
    }

    for (const kw of thematicKeywords) {
      if (!matchedTerms.includes(kw) && para.tokens.has(kw)) {
        score += 1.1;
      }
    }

    // 3. Direct user query term matches (highest weight for live dialogue responsiveness)
    let queryHits = 0;
    for (const term of queryTokenSet) {
      if (para.tokens.has(term)) {
        const lengthWeight = term.length >= 7 ? 5.2 : 3.8;
        score += lengthWeight;
        queryHits += 1;
        if (!matchedTerms.includes(term)) matchedTerms.push(term);
      }
    }

    for (const bigram of queryBigrams) {
      if (para.lower.includes(bigram)) {
        score += 6.0;
      }
    }

    // 4. Literary quality nudge (dialogue / philosophical weight / crisp length)
    if (queryHits > 0 || (inPreferredBook && aliasHits > 0)) {
      if (para.text.length >= 165 && para.text.length <= 440) {
        score += 1.0;
      }
      if (para.text.includes("“") || para.text.includes("—")) {
        score += 0.6;
      }
      scored.push({
        para,
        score,
        matchedTerms: matchedTerms.slice(0, 5),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const selected: PassageExcerpt[] = [];
  const usedIds = new Set<string>();
  const usedSnippets = new Set<string>();

  for (const item of scored) {
    if (selected.length >= limit) break;
    if (usedIds.has(item.para.id)) continue;

    // Avoid near-adjacent duplicates for richer variety on the 3D ribbons
    const numericId = Number(item.para.id.replace("tbk-", ""));
    if (
      usedIds.has(`tbk-${numericId - 1}`) ||
      usedIds.has(`tbk-${numericId + 1}`)
    ) {
      continue;
    }

    const ribbonLine = extractRibbonLine(item.para.text, [
      ...queryTokens,
      ...aliases,
    ]);
    if (usedSnippets.has(ribbonLine)) continue;

    usedIds.add(item.para.id);
    usedSnippets.add(ribbonLine);

    selected.push({
      id: item.para.id,
      book: item.para.book,
      chapter: item.para.chapter,
      text: item.para.text,
      ribbonLine,
      score: Number(item.score.toFixed(2)),
      matchedTerms: item.matchedTerms,
    });
  }

  return selected;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      scene?: string;
      character?: string;
      query?: string;
      limit?: number;
    };

    const scene = body.scene ?? "scene1";
    const character = body.character ?? "Father Zossima";
    const query = (body.query ?? "").trim();
    const limit = Math.min(Math.max(Number(body.limit) || 3, 1), 6);

    const passages = rankPassages(scene, character, query, limit);
    return NextResponse.json({
      passages,
      scene,
      character,
      totalIndexed: cachedParagraphs?.length ?? 0,
    });
  } catch (error) {
    console.error("Failed to rank passages:", error);
    return NextResponse.json(
      { error: "Unable to retrieve passages", passages: [] },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const scene = searchParams.get("scene") ?? "scene1";
    const character = searchParams.get("character") ?? "Father Zossima";
    const query = searchParams.get("query") ?? "";
    const limit = Math.min(
      Math.max(Number(searchParams.get("limit")) || 3, 1),
      6
    );

    const passages = rankPassages(scene, character, query, limit);
    return NextResponse.json({
      passages,
      scene,
      character,
      totalIndexed: cachedParagraphs?.length ?? 0,
    });
  } catch (error) {
    console.error("Failed to rank passages:", error);
    return NextResponse.json(
      { error: "Unable to retrieve passages", passages: [] },
      { status: 500 }
    );
  }
}
