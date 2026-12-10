"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useChat } from "ai/react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ScrollText,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import characterPrompts from "@/public/characterPrompts.json";
import type { CharacterPromptData } from "@/app/api/chat/prompts";
import type {
  ActDefinition,
  CharacterNode,
  PassageExcerpt,
} from "@/lib/storyData";

interface LivingProseChatProps {
  act: ActDefinition;
  character: CharacterNode;
  onClose: () => void;
  onPassagesUpdated: (passages: PassageExcerpt[]) => void;
}

const promptsData = characterPrompts as CharacterPromptData;

function buildFallbackReply(
  character: CharacterNode,
  userMessage: string,
  passages: PassageExcerpt[]
): string {
  const lead = passages[0];
  const excerptSentence = lead
    ? `As Dostoevsky writes in ${lead.book} (${lead.chapter}): “${lead.ribbonLine}”`
    : "";
  const lower = userMessage.toLowerCase();
  const bridge = lower.includes("?")
    ? "You ask what weighs heaviest upon this very hour."
    : "Your words stir the quiet air between us.";

  return [
    character.fallbackVoice.opening,
    `${bridge} ${character.fallbackVoice.cadence}`,
    excerptSentence,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function EchoesDrawer({
  passages,
  defaultOpen = false,
  label = "Echoes from the Novel",
}: {
  passages: PassageExcerpt[];
  defaultOpen?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (passages.length === 0) return null;

  return (
    <div className="mt-2.5 overflow-hidden rounded-lg border border-amber-300/20 bg-[#121628]/75">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-amber-300/10"
      >
        <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-amber-200/85">
          <BookOpen className="h-3.5 w-3.5 text-amber-300/90" />
          {label} ({passages.length} {passages.length === 1 ? "passage" : "passages"})
        </span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 text-amber-200/70" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-amber-200/70" />
        )}
      </button>

      {open && (
        <div className="divide-y divide-amber-200/10 border-t border-amber-200/10 px-3 py-1">
          {passages.map((p) => (
            <div key={p.id} className="py-2.5">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-amber-300/85">
                  {p.book} · {p.chapter}
                </span>
                {p.matchedTerms.length > 0 && (
                  <span className="text-[10px] text-amber-100/45">
                    {p.matchedTerms.slice(0, 3).join(" · ")}
                  </span>
                )}
              </div>
              <p className="font-serif text-[14px] italic leading-relaxed text-[#ece1cd]/90">
                “{p.text}”
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function LivingProseChat({
  act,
  character,
  onClose,
  onPassagesUpdated,
}: LivingProseChatProps) {
  const [openingPassages, setOpeningPassages] = useState<PassageExcerpt[]>([]);
  const [turnPassages, setTurnPassages] = useState<Record<number, PassageExcerpt[]>>({});
  const [fallbackNotice, setFallbackNotice] = useState(false);
  const [isFetchingPassages, setIsFetchingPassages] = useState(false);

  const latestPassagesRef = useRef<PassageExcerpt[]>([]);
  const lastUserQueryRef = useRef<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const framingPrompt =
    promptsData[act.id]?.[character.id]?.user ??
    `You encounter ${character.displayName} at ${character.landmark}.`;

  const fetchPassagesForQuery = useCallback(
    async (query: string, turnIndex?: number) => {
      setIsFetchingPassages(true);
      try {
        const response = await fetch("/api/passages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scene: act.id,
            character: character.id,
            query,
            limit: 3,
          }),
        });
        if (!response.ok) return [];
        const data = (await response.json()) as { passages?: PassageExcerpt[] };
        const list = data.passages ?? [];
        latestPassagesRef.current = list;
        if (typeof turnIndex === "number") {
          setTurnPassages((prev) => ({ ...prev, [turnIndex]: list }));
        } else {
          setOpeningPassages(list);
        }
        if (list.length > 0) {
          onPassagesUpdated(list);
        }
        return list;
      } catch {
        return [];
      } finally {
        setIsFetchingPassages(false);
      }
    },
    [act.id, character.id, onPassagesUpdated]
  );

  const {
    messages,
    input,
    handleInputChange,
    setInput,
    append,
    setMessages,
    isLoading,
  } = useChat({
    api: "/api/chat",
    id: `${act.id}:${character.id}`,
    streamProtocol: "text",
    keepLastMessageOnError: true,
    body: {
      scene: act.id,
      character: character.id,
    },
    onError: () => {
      // Graceful local fallback when Vercel OIDC / AI Gateway env vars are absent
      setFallbackNotice(true);
      const replyContent = buildFallbackReply(
        character,
        lastUserQueryRef.current,
        latestPassagesRef.current
      );
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.content.trim().length > 0) {
          return prev;
        }
        return [
          ...prev,
          {
            id: `local-echo-${Date.now()}`,
            role: "assistant",
            content: replyContent,
          },
        ];
      });
    },
  });

  // Load initial novel passages for this character & landmark so 3D ribbons rise immediately
  useEffect(() => {
    let cancelled = false;
    const initialQuery = `${character.displayName} ${character.landmark} ${character.haloQuoteEn}`;

    const loadInitialPassages = async () => {
      try {
        const response = await fetch("/api/passages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scene: act.id,
            character: character.id,
            query: initialQuery,
            limit: 3,
          }),
        });
        if (!response.ok || cancelled) return;
        const data = (await response.json()) as { passages?: PassageExcerpt[] };
        const list = data.passages ?? [];
        if (cancelled) return;
        latestPassagesRef.current = list;
        setOpeningPassages(list);
        if (list.length > 0) {
          onPassagesUpdated(list);
        }
      } catch {
        // Non-blocking initial retrieval
      }
    };

    void loadInitialPassages();
    return () => {
      cancelled = true;
    };
  }, [
    act.id,
    character.id,
    character.displayName,
    character.landmark,
    character.haloQuoteEn,
    onPassagesUpdated,
  ]);

  // Auto-scroll conversation smoothly as messages stream
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Focus text input when opening salon
  useEffect(() => {
    inputRef.current?.focus();
  }, [character.id, act.id]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isLoading) return;

    lastUserQueryRef.current = text;
    // The assistant reply will occupy index = messages.length + 1
    const expectedAssistantIndex = messages.length + 1;

    // Run /api/passages and /api/chat in parallel so 3D calligraphic ribbons lift immediately
    const passagesPromise = fetchPassagesForQuery(text, expectedAssistantIndex);
    const chatPromise = append({
      role: "user",
      content: text,
    });

    await Promise.allSettled([passagesPromise, chatPromise]);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    void sendMessage(text);
  };

  const handleClear = () => {
    setMessages([]);
    setTurnPassages({});
    setFallbackNotice(false);
    const initialQuery = `${character.displayName} ${character.landmark} ${character.haloQuoteEn}`;
    void fetchPassagesForQuery(initialQuery);
  };

  const lastMessageIsUser = messages[messages.length - 1]?.role === "user";

  return (
    <aside
      aria-label={`Dialogue with ${character.displayName}`}
      className="fixed bottom-24 right-3 top-16 z-30 flex w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-amber-300/25 bg-[#0a0d1a]/86 shadow-[0_24px_80px_rgba(0,0,0,0.72)] backdrop-blur-xl sm:right-5 sm:w-[440px] lg:bottom-24 lg:right-6 lg:top-16 lg:w-[45vw] lg:max-w-[630px]"
    >
      {/* Top ornamental ink hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-amber-300/65 to-transparent" />

      {/* Character Header */}
      <div className="flex items-start justify-between gap-3 border-b border-amber-200/15 bg-gradient-to-b from-amber-300/[0.06] to-transparent px-5 py-4">
        <div className="flex items-center gap-3.5">
          {/* Ink-and-gold framed portrait */}
          <div className="relative h-14 w-14 shrink-0 rounded-full p-[2px] ring-1 ring-amber-300/60">
            <div className="relative h-full w-full overflow-hidden rounded-full border border-amber-200/40 bg-[#141625]">
              <Image
                src={character.avatar}
                alt={character.displayName}
                fill
                sizes="56px"
                className="object-cover sepia-[0.22] contrast-[1.05]"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border border-[#0a0d1a] bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)]" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="font-display text-2xl font-semibold tracking-wide text-[#faf0dc]">
                {character.displayName}
              </h2>
              <span className="font-display text-base italic text-amber-300/80">
                {character.cyrillicName}
              </span>
            </div>

            <p className="mt-0.5 text-xs text-amber-100/70">
              {character.landmark}{" "}
              <span className="text-amber-200/45">· {act.timeAndPlace}</span>
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-300/12 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-amber-200">
                <Sparkles className="h-2.5 w-2.5" />
                {character.roleBadge}
              </span>
              {isFetchingPassages && (
                <span className="text-[10px] uppercase tracking-[0.14em] text-amber-300/75 animate-ink-pulse">
                  Lifting prose ribbons...
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleClear}
            title="Clear dialogue"
            className="rounded-lg border border-transparent p-2 text-amber-100/55 transition-colors hover:border-amber-300/25 hover:bg-amber-300/10 hover:text-amber-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Return to the street (Esc)"
            className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-2 text-amber-100/85 transition-colors hover:border-amber-300/45 hover:bg-amber-300/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Literary Dialogue Stream */}
      <div
        ref={scrollRef}
        className="prose-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4"
      >
        {/* Canon Scene & Role Framing Card */}
        <div className="rounded-xl border border-amber-300/20 bg-[#121627]/75 p-4">
          <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-amber-300/80">
            <span className="flex items-center gap-1.5">
              <ScrollText className="h-3 w-3" />
              Act {act.roman} · {act.title}
            </span>
            <span className="italic font-serif normal-case text-xs text-amber-200/65">
              {character.landmarkCyrillic}
            </span>
          </div>
          <p className="font-serif text-[16px] leading-relaxed text-[#efe4cf]">
            {framingPrompt}
          </p>

          {/* Opening Echoes from the Novel */}
          <EchoesDrawer
            passages={openingPassages}
            label="Echoes from the Novel"
          />
        </div>

        {/* Suggested Opening Questions (shown before first user turn) */}
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-amber-200/60">
              Suggested Openings
            </p>
            <div className="flex flex-col gap-2">
              {character.suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void sendMessage(q)}
                  className="group rounded-xl border border-amber-200/15 bg-[#111526]/65 px-3.5 py-2.5 text-left font-serif text-[15px] leading-snug text-[#efe3cc]/90 transition-all hover:border-amber-300/45 hover:bg-amber-300/10 hover:text-amber-50 disabled:opacity-50"
                >
                  <span className="mr-2 text-amber-300/70 transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((m, idx) => {
          const isAssistant = m.role === "assistant";
          const passagesForTurn = isAssistant ? turnPassages[idx] ?? [] : [];

          return (
            <div
              key={m.id}
              className={`flex flex-col ${isAssistant ? "items-start" : "items-end"}`}
            >
              <span className="mb-1 px-1 text-[10px] uppercase tracking-[0.16em] text-amber-200/55">
                {isAssistant ? character.displayName : character.roleBadge}
              </span>
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 font-serif text-[16px] leading-relaxed whitespace-pre-line ${
                  isAssistant
                    ? "border border-amber-200/20 bg-[#14182b]/90 text-[#f5ebd6]"
                    : "border border-amber-300/35 bg-amber-300/15 text-[#fff6e3]"
                }`}
              >
                {m.content}
              </div>

              {isAssistant && passagesForTurn.length > 0 && (
                <div className="w-full max-w-[92%]">
                  <EchoesDrawer
                    passages={passagesForTurn}
                    label="Echoes from the Novel"
                  />
                </div>
              )}
            </div>
          );
        })}

        {/* Streaming / Thinking indicator */}
        {isLoading && lastMessageIsUser && (
          <div className="flex flex-col items-start">
            <span className="mb-1 px-1 text-[10px] uppercase tracking-[0.16em] text-amber-200/55">
              {character.displayName}
            </span>
            <div className="rounded-2xl border border-amber-200/20 bg-[#14182b]/80 px-4 py-3 font-serif text-[15px] italic text-amber-200/80 animate-ink-pulse">
              The lantern flickers; prose ribbons gather in the night air...
            </div>
          </div>
        )}

        {fallbackNotice && (
          <p className="rounded-lg border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-[11px] leading-relaxed text-amber-200/75">
            Archive Voice active: live AI Gateway credentials are not configured in this
            environment, so replies are woven directly from Dostoevsky&apos;s text alongside
            the live 3D prose ribbons.
          </p>
        )}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={handleFormSubmit}
        className="border-t border-amber-200/15 bg-[#090c18]/90 px-4 py-3.5"
      >
        <div className="flex items-center gap-2 rounded-xl border border-amber-300/25 bg-[#121629]/85 px-3 py-1.5 focus-within:border-amber-300/60 focus-within:ring-1 focus-within:ring-amber-300/30">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder={`Speak to ${character.displayName}...`}
            disabled={isLoading}
            className="w-full bg-transparent py-1.5 font-serif text-[16px] text-[#faf0dc] placeholder:text-amber-100/40 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isLoading || input.trim().length === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-300/45 bg-amber-300/20 px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-amber-100 transition-colors hover:bg-amber-300/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Speak</span>
          </button>
        </div>
      </form>
    </aside>
  );
}
