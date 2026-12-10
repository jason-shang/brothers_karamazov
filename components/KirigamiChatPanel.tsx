"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useChat } from "ai/react";
import { ArrowLeft, BookOpen, ChevronDown, ChevronRight, Send, Trash2 } from "lucide-react";
import characterPrompts from "@/public/characterPrompts.json";
import type { CharacterPromptData } from "@/app/api/chat/prompts";
import type { CharacterEncounter } from "@/lib/storyData";
import type { PassageHit } from "@/app/api/passages/route";
import type { RibbonQuoteData } from "@/components/KirigamiBookCanvas";

interface KirigamiChatPanelProps {
  encounter: CharacterEncounter;
  onClose: () => void;
  onRibbonQuote: (quote: RibbonQuoteData | null) => void;
}

const promptsData = characterPrompts as CharacterPromptData;

function GoldCornerFlourish({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 39V11C3 6.58 6.58 3 11 3H39"
        stroke="#d8ab5b"
        strokeWidth="1.4"
      />
      <path
        d="M9 35V14C9 11.24 11.24 9 14 9H35"
        stroke="#d8ab5b"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <circle cx="9" cy="9" r="2.2" fill="#f3cd7a" />
      <path
        d="M15 3C18 8 22 9 27 9"
        stroke="#e8c070"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      <path
        d="M3 15C8 18 9 22 9 27"
        stroke="#e8c070"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
    </svg>
  );
}

export default function KirigamiChatPanel({
  encounter,
  onClose,
  onRibbonQuote,
}: KirigamiChatPanelProps) {
  const [passages, setPassages] = useState<PassageHit[]>([]);
  const [echoesOpen, setEchoesOpen] = useState(false);
  const [localFallbackActive, setLocalFallbackActive] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const scenePrompt =
    promptsData[encounter.scene]?.[encounter.character]?.user ?? "";

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    append,
    setMessages,
    isLoading,
  } = useChat({
    id: encounter.id,
    api: "/api/chat",
    streamProtocol: "text",
    body: {
      scene: encounter.scene,
      character: encounter.character,
    },
    onError: () => {
      // Graceful literary fallback when /api/chat returns 500 locally without AI Gateway env vars
      setLocalFallbackActive(true);
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === "assistant") return prev;
        return [
          ...prev,
          {
            id: `local-${Date.now()}`,
            role: "assistant",
            content: encounter.fallbackReply,
          },
        ];
      });
    },
  });

  // Fetch authentic Dostoevsky passages for this encounter (and update the single 3D quote arc)
  const latestUserText =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      scene: encounter.scene,
      character: encounter.character,
      limit: "3",
    });
    if (latestUserText) {
      params.set("q", latestUserText.slice(0, 140));
    }

    fetch(`/api/passages?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { passages?: PassageHit[] } | null) => {
        if (!data?.passages?.length) {
          onRibbonQuote({
            quote: encounter.fallbackQuote,
            attribution: `— ${encounter.displayName}`,
          });
          return;
        }
        setPassages(data.passages);
        const lead = data.passages[0];
        onRibbonQuote({
          quote: lead.ribbonQuote,
          attribution: `— ${lead.book}`,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          onRibbonQuote({
            quote: encounter.fallbackQuote,
            attribution: `— ${encounter.displayName}`,
          });
        }
      });

    return () => controller.abort();
  }, [encounter, latestUserText, onRibbonQuote]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [encounter.id]);

  const handleStarterClick = (question: string) => {
    if (isLoading) return;
    setLocalFallbackActive(false);
    void append({
      role: "user",
      content: question,
    });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setLocalFallbackActive(false);
    handleSubmit(e);
  };

  const waitingForFirstToken =
    isLoading && messages[messages.length - 1]?.role === "user";

  return (
    <aside
      aria-label={`Conversation with ${encounter.displayName}`}
      className="fixed inset-y-3 right-3 z-30 flex w-[calc(100%-1.5rem)] max-w-[404px] flex-col overflow-hidden rounded-sm border border-[#c99d4e]/75 bg-[#150e0a]/95 text-[#f3e4c6] shadow-[0_18px_60px_rgba(0,0,0,0.82)] backdrop-blur-md"
    >
      {/* Subtle inner gilt frame + corner flourishes matching reference image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6px] rounded-[2px] border border-[#c99d4e]/30"
      />
      <GoldCornerFlourish className="pointer-events-none absolute left-2 top-2 h-8 w-8 opacity-85" />
      <GoldCornerFlourish className="pointer-events-none absolute right-2 top-2 h-8 w-8 rotate-90 opacity-85" />
      <GoldCornerFlourish className="pointer-events-none absolute bottom-2 left-2 h-8 w-8 -rotate-90 opacity-85" />
      <GoldCornerFlourish className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 rotate-180 opacity-85" />

      {/* Top Navigation Row */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#c99d4e]/25 px-5 pt-4 pb-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.06em] uppercase text-[#e6c47c] transition-colors hover:text-[#fff1c9] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to book
        </button>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setLocalFallbackActive(false);
            }}
            title="Clear conversation"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#c7a978]/80 transition-colors hover:bg-[#2a1b12] hover:text-[#f5ddb0] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Character Cameo Header */}
      <div className="relative z-10 flex items-center gap-4 px-6 pt-5 pb-4">
        <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-full border-2 border-[#e3b965] bg-[#26170e] shadow-[0_0_20px_rgba(227,185,101,0.3)]">
          <Image
            src={encounter.avatar}
            alt={encounter.displayName}
            width={68}
            height={68}
            className="h-full w-full object-cover sepia-[0.38] contrast-[1.05] brightness-[0.95]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[#fff1c7]/35"
          />
        </div>

        <div className="min-w-0">
          <h2 className="font-display text-[26px] leading-[1.08] font-semibold tracking-[0.01em] text-[#fae6bd]">
            {encounter.displayName}
          </h2>
          <p className="mt-1 text-xs tracking-[0.04em] text-[#d5b274]">
            {encounter.location}
          </p>
          <span className="mt-1.5 inline-block rounded-full border border-[#c99d4e]/45 bg-[#25180f] px-2.5 py-0.5 text-[10.5px] font-medium tracking-[0.05em] uppercase text-[#efd08e]">
            {encounter.roleBadge}
          </span>
        </div>
      </div>

      {/* Canonical Scene Setup */}
      <div className="relative z-10 mx-6 mb-3 border-y border-[#c99d4e]/25 py-3">
        <p className="font-serif text-[15px] leading-[1.52] italic text-[#ead6b2]/92">
          {scenePrompt}
        </p>
      </div>

      {/* Scrollable Dialogue & Starters */}
      <div
        ref={scrollRef}
        className="kirigami-scroll relative z-10 flex-1 space-y-3 overflow-y-auto px-6 py-2"
      >
        {messages.length === 0 ? (
          <div className="space-y-2.5 pt-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#bfa06a]">
              Begin the dialogue
            </p>
            {encounter.starterQuestions.map((question, idx) => (
              <button
                key={question}
                type="button"
                onClick={() => handleStarterClick(question)}
                className={`group flex w-full items-center justify-between gap-3 rounded-sm border px-3.5 py-2.5 text-left font-serif text-[15px] leading-snug transition-all cursor-pointer ${
                  idx === 0
                    ? "border-[#e6ba63]/80 bg-[#2b1b0f]/90 text-[#fff1cf] shadow-[0_0_16px_rgba(230,186,99,0.2)] hover:border-[#f8d78e] hover:bg-[#352214]"
                    : "border-[#c99d4e]/35 bg-[#1c120c]/75 text-[#ead6b3] hover:border-[#e3b864]/75 hover:bg-[#271910]"
                }`}
              >
                <span>{question}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#dfb361] transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        ) : (
          messages.map((message) => {
            const isAssistant = message.role === "assistant";
            return (
              <div
                key={message.id}
                className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[90%] rounded-sm border px-3.5 py-2.5 text-[15px] leading-[1.55] whitespace-pre-line ${
                    isAssistant
                      ? "border-[#c99d4e]/30 bg-[#1e130c]/90 font-serif text-[#f3e3c3]"
                      : "border-[#e5ba66]/55 bg-[#2f1e11]/95 font-serif text-[#fff2d4]"
                  }`}
                >
                  {message.content}
                </div>
              </div>
            );
          })
        )}

        {waitingForFirstToken && (
          <div className="flex justify-start">
            <div className="rounded-sm border border-[#c99d4e]/25 bg-[#1e130c]/80 px-3.5 py-2 font-serif text-sm italic text-[#d8b679]">
              Listening by candlelight…
            </div>
          </div>
        )}

        {localFallbackActive && (
          <p className="pt-1 text-[11px] italic text-[#b9965d]/80">
            Showing offline literary preview (configure AI Gateway credentials for live replies).
          </p>
        )}
      </div>

      {/* Quiet Collapsible "Echoes from the Page" Drawer */}
      <div className="relative z-10 mx-6 border-t border-[#c99d4e]/25 pt-2.5 pb-1">
        <button
          type="button"
          onClick={() => setEchoesOpen((prev) => !prev)}
          className="flex w-full items-center justify-between text-xs tracking-[0.04em] text-[#d9b674] transition-colors hover:text-[#fce2a8] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[#d9aa54]" />
            Echoes from the Page
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              echoesOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {echoesOpen && (
          <div className="kirigami-scroll mt-2 max-h-36 space-y-2 overflow-y-auto pr-1 pb-1">
            {passages.map((hit) => (
              <div
                key={hit.id}
                className="rounded-sm border border-[#c99d4e]/20 bg-[#1b110b]/90 px-3 py-2"
              >
                <p className="text-[10.5px] uppercase tracking-[0.08em] text-[#c79d54]">
                  {hit.book} · {hit.chapter}
                </p>
                <p className="mt-1 font-serif text-[13px] leading-relaxed italic text-[#e5d1ac]/90">
                  “{hit.excerpt}”
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Simple Input Bar */}
      <form
        onSubmit={handleFormSubmit}
        className="relative z-10 flex items-center gap-2 px-6 pt-2.5 pb-5"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={handleInputChange}
          placeholder={`Speak to ${encounter.displayName}…`}
          disabled={isLoading}
          className="h-10 flex-1 rounded-sm border border-[#c99d4e]/45 bg-[#1c120b] px-3.5 font-serif text-[15px] text-[#f8ead0] placeholder:text-[#a68655]/75 focus:border-[#ecc16b] focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#e3b760]/80 bg-[#322010] text-[#fce09f] transition-colors hover:bg-[#432b16] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
