"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useChat, type Message } from "ai/react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Feather,
  MapPin,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import characterPromptsJson from "@/public/characterPrompts.json";
import type { ActDefinition, CharacterEncounter, PassageResult } from "@/lib/storyData";

type PromptRecord = Record<string, Record<string, { system: string; user: string }>>;
const characterPrompts = characterPromptsJson as PromptRecord;

interface FolioChatPanelProps {
  act: ActDefinition;
  encounter: CharacterEncounter;
  initialPassages: PassageResult[];
  onClose: () => void;
  onPassagesResolved: (passages: PassageResult[], burst: boolean) => void;
}

export default function FolioChatPanel({
  act,
  encounter,
  initialPassages,
  onClose,
  onPassagesResolved,
}: FolioChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [echoesByMsgId, setEchoesByMsgId] = useState<Record<string, PassageResult[]>>({});
  const [expandedEchoes, setExpandedEchoes] = useState<Record<string, boolean>>({});
  const [usedFallback, setUsedFallback] = useState(false);

  const pendingQueryRef = useRef<string>("");
  const latestPassagesRef = useRef<PassageResult[]>(initialPassages);
  const fallbackSeqRef = useRef<number>(0);

  useEffect(() => {
    latestPassagesRef.current = initialPassages;
  }, [initialPassages]);

  const fetchPassagesForQuery = useCallback(
    async (query: string, burst: boolean): Promise<PassageResult[]> => {
      try {
        const res = await fetch("/api/passages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scene: encounter.scene,
            character: encounter.character,
            query,
          }),
        });
        if (!res.ok) return latestPassagesRef.current;
        const data = (await res.json()) as { passages?: PassageResult[] };
        const list = Array.isArray(data.passages) ? data.passages : [];
        if (list.length > 0) {
          latestPassagesRef.current = list;
          onPassagesResolved(list, burst);
        }
        return list;
      } catch {
        return latestPassagesRef.current;
      }
    },
    [encounter.character, encounter.scene, onPassagesResolved]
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
    id: encounter.id,
    streamProtocol: "text",
    keepLastMessageOnError: true,
    body: {
      scene: encounter.scene,
      character: encounter.character,
    },
    onFinish: (assistantMessage: Message) => {
      const passages = latestPassagesRef.current;
      if (passages.length > 0) {
        setEchoesByMsgId((prev) => ({ ...prev, [assistantMessage.id]: passages }));
      }
    },
    onError: () => {
      // Graceful local literary fallback when /api/chat returns 500 (e.g., no Vercel OIDC env)
      const q = pendingQueryRef.current;
      const passages = latestPassagesRef.current;
      fallbackSeqRef.current += 1;
      const fallbackId = `local-${encounter.id}-${fallbackSeqRef.current}`;
      const replyText = encounter.fallbackCadence(q, passages);

      setUsedFallback(true);
      setMessages((prev) => [
        ...prev,
        {
          id: fallbackId,
          role: "assistant",
          content: replyText,
        },
      ]);
      if (passages.length > 0) {
        setEchoesByMsgId((prev) => ({ ...prev, [fallbackId]: passages }));
        setExpandedEchoes((prev) => ({ ...prev, [fallbackId]: true }));
      }
    },
  });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const submitQuestion = useCallback(
    async (questionText: string) => {
      const cleaned = questionText.trim();
      if (!cleaned || isLoading) return;

      pendingQueryRef.current = cleaned;
      setInput("");

      // Trigger living Dostoevsky prose ribbons rising off the open book page immediately!
      void fetchPassagesForQuery(cleaned, true);

      try {
        await append({
          role: "user",
          content: cleaned,
        });
      } catch {
        // Handled by useChat onError fallback above
      }
    },
    [append, fetchPassagesForQuery, isLoading, setInput]
  );

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitQuestion(input);
  };

  const toggleEchoes = (id: string) => {
    setExpandedEchoes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sceneContextText =
    characterPrompts[encounter.scene]?.[encounter.character]?.user ?? encounter.openingLine;

  const lastMessageIsUser = messages[messages.length - 1]?.role === "user";

  return (
    <aside
      className="fixed right-0 top-0 bottom-0 z-30 flex w-full max-w-[465px] lg:max-w-[505px] flex-col border-l border-[#d4af5f]/25 vellum-panel shadow-[-24px_0_64px_rgba(0,0,0,0.68)]"
      aria-label={`Dialogue with ${encounter.displayName}`}
    >
      {/* Top Gilded Folio Header */}
      <div className="relative border-b border-[#d4af5f]/20 px-5 pt-5 pb-4">
        <div className="flex items-start gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#d4af5f]/70 bg-[#1a120d] shadow-[0_0_24px_rgba(212,175,95,0.28)]">
            <Image
              src={encounter.avatar}
              alt={encounter.displayName}
              fill
              sizes="64px"
              className="object-cover"
              priority
            />
          </div>

          <div className="min-w-0 flex-1 pr-7">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-semibold tracking-wide text-[#f7ecd7] leading-tight">
                {encounter.displayName}
              </h2>
              <span className="font-serif italic text-sm text-[#c8aa74]">
                {encounter.russianName}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#cbb899]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#d4af5f]" />
              <span className="truncate">{encounter.landmark}</span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d4af5f]/45 bg-[#d4af5f]/15 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#f3d896]">
                <Feather className="h-3 w-3" />
                {encounter.roleBadge}
              </span>
              <span className="rounded-full border border-[#f2e8d5]/15 bg-[#120d0a]/70 px-2.5 py-0.5 text-[11px] text-[#bba788]">
                {act.actLabel} · {act.timeAndPlace}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close cutaway stage (Esc)"
            className="absolute right-4 top-4 rounded-full border border-[#d4af5f]/25 bg-[#16100c]/80 p-1.5 text-[#cbb899] transition hover:border-[#d4af5f]/60 hover:text-[#fff3d6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Dialogue & Open-Page Marginalia */}
      <div
        ref={scrollRef}
        className="folio-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4"
      >
        {/* Canonical Scene Framing from public/characterPrompts.json */}
        <div className="rounded-xl border border-[#d4af5f]/25 bg-[#1d1510]/85 p-4 shadow-inner">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d4af5f]">
              Scene Chronicle
            </span>
            <span className="font-serif italic text-xs text-[#a8906e]">
              {act.russianTitle}
            </span>
          </div>
          <p className="font-serif text-[15px] italic leading-relaxed text-[#ece0ca]">
            {sceneContextText}
          </p>
        </div>

        {/* Opening Greeting & Initial Echoes from the Open Page */}
        {messages.length === 0 && (
          <div className="space-y-3.5">
            <div className="rounded-xl border border-[#f2e8d5]/12 bg-[#16100c]/90 px-4 py-3.5">
              <p className="font-serif text-[15.5px] leading-relaxed text-[#f5ead6]">
                “{encounter.openingLine}”
              </p>

              {initialPassages.length > 0 && (
                <EchoesMarginalia
                  passages={initialPassages}
                  expanded={Boolean(expandedEchoes["opening"])}
                  onToggle={() => toggleEchoes("opening")}
                  label="Echoes from the Open Page"
                />
              )}
            </div>

            {/* Scene-Specific Suggested Prompts */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#b99f77]">
                <Sparkles className="h-3.5 w-3.5 text-[#d4af5f]" />
                <span>Inquire Within the Scene</span>
              </div>
              <div className="flex flex-col gap-2">
                {encounter.suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void submitQuestion(prompt)}
                    className="group rounded-lg border border-[#d4af5f]/25 bg-[#1a130e]/85 px-3.5 py-2.5 text-left font-serif text-[14.5px] leading-snug text-[#e8d9be] transition hover:border-[#d4af5f]/65 hover:bg-[#261b13] hover:text-[#fff6e3]"
                  >
                    <span className="mr-1.5 text-[#d4af5f] opacity-70 transition group-hover:opacity-100">
                      ❧
                    </span>
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Live Conversation Messages */}
        {messages.map((msg) => {
          const isAssistant = msg.role === "assistant";
          const attachedPassages = echoesByMsgId[msg.id] ?? [];

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isAssistant ? "items-start" : "items-end"}`}
            >
              <div
                className={
                  isAssistant
                    ? "max-w-[95%] rounded-xl border border-[#d4af5f]/20 bg-[#17110d]/95 px-4 py-3 text-[#f4ead7]"
                    : "max-w-[88%] rounded-xl border border-[#d4af5f]/40 bg-[#3a2818]/90 px-4 py-2.5 text-[#fff6e3]"
                }
              >
                <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#b89b6e]">
                  <span>{isAssistant ? encounter.displayName : encounter.roleBadge}</span>
                </div>
                <p className="whitespace-pre-line font-serif text-[15.5px] leading-relaxed">
                  {msg.content}
                </p>

                {isAssistant && attachedPassages.length > 0 && (
                  <EchoesMarginalia
                    passages={attachedPassages}
                    expanded={Boolean(expandedEchoes[msg.id])}
                    onToggle={() => toggleEchoes(msg.id)}
                    label="Echoes from the Open Page"
                  />
                )}
              </div>
            </div>
          );
        })}

        {isLoading && lastMessageIsUser && (
          <div className="flex items-start">
            <div className="rounded-xl border border-[#d4af5f]/20 bg-[#17110d]/90 px-4 py-3">
              <div className="flex items-center gap-2 font-serif italic text-sm text-[#d9bc82]">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#d4af5f]" />
                Ink rises from the open page…
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Subtle Literary Mode Note + Message Composer */}
      <div className="border-t border-[#d4af5f]/20 bg-[#120d0a]/95 px-4 pt-3 pb-4">
        {usedFallback && (
          <p className="mb-2 text-[11px] font-serif italic text-[#b69c75]">
            Archival Folio Edition · Live passages drawn directly from Constance Garnett’s text.
          </p>
        )}

        <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setEchoesByMsgId({});
              setUsedFallback(false);
            }}
            title="Clear dialogue"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#d4af5f]/25 bg-[#1b140f] text-[#b89f78] transition hover:border-[#d4af5f]/55 hover:text-[#f7e9cc]"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder={`Speak with ${encounter.displayName}…`}
            className="h-10 flex-1 rounded-lg border border-[#d4af5f]/30 bg-[#1a130e] px-3.5 font-serif text-[15px] text-[#f5ebd6] placeholder:text-[#8c785c] focus:border-[#d4af5f]/80 focus:outline-none"
          />

          <button
            type="submit"
            disabled={isLoading || input.trim().length === 0}
            className="flex h-10 items-center gap-1.5 rounded-lg border border-[#d4af5f]/60 bg-[#d4af5f]/20 px-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#f7e4b5] transition hover:bg-[#d4af5f]/35 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </aside>
  );
}

function EchoesMarginalia({
  passages,
  expanded,
  onToggle,
  label,
}: {
  passages: PassageResult[];
  expanded: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <div className="mt-3 border-t border-[#d4af5f]/18 pt-2.5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between text-left text-[11px] font-medium uppercase tracking-[0.14em] text-[#d4af5f] transition hover:text-[#ffe4a0]"
      >
        <span className="flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5" />
          {label} ({passages.length})
        </span>
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {expanded && (
        <div className="mt-2.5 space-y-2.5">
          {passages.slice(0, 3).map((p) => (
            <blockquote
              key={p.id}
              className="rounded-lg border-l-2 border-[#d4af5f]/65 bg-[#100c09]/85 py-2 pr-3 pl-3"
            >
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c7a66d]">
                {p.book} · {p.chapter}
              </div>
              <p className="font-serif text-[13.5px] italic leading-relaxed text-[#dfd0b5]">
                “{p.excerpt}”
              </p>
            </blockquote>
          ))}
        </div>
      )}
    </div>
  );
}
