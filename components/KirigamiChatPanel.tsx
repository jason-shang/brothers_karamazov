"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useChat } from "ai/react";
import { ArrowLeft, BookOpen, ChevronDown } from "lucide-react";
import characterPrompts from "@/public/characterPrompts.json";
import type { CharacterPromptData } from "@/app/api/chat/prompts";
import type { CharacterEncounter } from "@/lib/storyData";
import type { PassageHit } from "@/app/api/passages/route";
import type { RibbonQuoteData } from "@/components/KirigamiBookCanvas";

interface KirigamiChatPanelProps {
  encounter: CharacterEncounter;
  actCharacters: CharacterEncounter[];
  onSelectCharacter: (encounter: CharacterEncounter) => void;
  onClose: () => void;
  onRibbonQuote: (quote: RibbonQuoteData | null) => void;
}

const promptsData = characterPrompts as CharacterPromptData;
const ROMAN_SLIPS = ["I.", "II.", "III.", "IV."];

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
        stroke="#c99b4a"
        strokeWidth="1.3"
      />
      <path
        d="M9 35V14C9 11.24 11.24 9 14 9H35"
        stroke="#c99b4a"
        strokeOpacity="0.42"
        strokeWidth="1"
      />
      <circle cx="9" cy="9" r="2" fill="#e6be6c" />
      <path
        d="M15 3C18 8 22 9 27 9"
        stroke="#ddb361"
        strokeOpacity="0.6"
        strokeWidth="1"
      />
      <path
        d="M3 15C8 18 9 22 9 27"
        stroke="#ddb361"
        strokeOpacity="0.6"
        strokeWidth="1"
      />
    </svg>
  );
}

function BrassNibIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[18px] w-[18px]"
    >
      <path
        d="M20 4L10.5 13.5M20 4C15.8 5.2 12.2 6.8 9.2 9.8C7 12 6.2 14.4 5.5 18.5C9.6 17.8 12 17 14.2 14.8C17.2 11.8 18.8 8.2 20 4Z"
        stroke="#f7dfa4"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10.2" cy="13.8" r="1.15" fill="#f7dfa4" />
    </svg>
  );
}

export default function KirigamiChatPanel({
  encounter,
  actCharacters,
  onSelectCharacter,
  onClose,
  onRibbonQuote,
}: KirigamiChatPanelProps) {
  const [passages, setPassages] = useState<PassageHit[]>([]);
  const [echoesOpen, setEchoesOpen] = useState(false);
  const [localFallbackActive, setLocalFallbackActive] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pendingUserPromptRef = useRef<string | null>(null);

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
    onFinish: () => {
      pendingUserPromptRef.current = null;
    },
    onError: () => {
      // Preserve both the user's submitted question AND the literary reply when offline
      setLocalFallbackActive(true);
      const pendingQuestion = pendingUserPromptRef.current;
      pendingUserPromptRef.current = null;

      setMessages((prev) => {
        const next = [...prev];
        const hasPendingUser =
          pendingQuestion &&
          !next.some(
            (m) => m.role === "user" && m.content.trim() === pendingQuestion.trim()
          );
        if (hasPendingUser && pendingQuestion) {
          next.push({
            id: `local-user-${Date.now()}`,
            role: "user",
            content: pendingQuestion,
          });
        }
        const last = next[next.length - 1];
        if (!last || last.role !== "assistant") {
          next.push({
            id: `local-reply-${Date.now() + 1}`,
            role: "assistant",
            content: encounter.fallbackReply,
          });
        }
        return next;
      });
    },
  });

  // Fetch authentic Dostoevsky passages for this encounter (updates top calligraphic epigraph)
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
            attribution: `— ${encounter.fallbackAttribution}`,
          });
          return;
        }
        setPassages(data.passages);
        if (latestUserText) {
          const lead = data.passages[0];
          onRibbonQuote({
            quote: lead.ribbonQuote,
            attribution: `— ${lead.book} · ${lead.chapter}`,
          });
        } else {
          onRibbonQuote({
            quote: encounter.fallbackQuote,
            attribution: `— ${encounter.fallbackAttribution}`,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          onRibbonQuote({
            quote: encounter.fallbackQuote,
            attribution: `— ${encounter.fallbackAttribution}`,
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
    pendingUserPromptRef.current = question;
    void append({
      role: "user",
      content: question,
    });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const trimmed = input.trim();
    if (!trimmed) {
      e.preventDefault();
      return;
    }
    setLocalFallbackActive(false);
    pendingUserPromptRef.current = trimmed;
    handleSubmit(e);
  };

  const waitingForFirstToken =
    isLoading && messages[messages.length - 1]?.role === "user";

  return (
    <aside
      aria-label={`Conversation with ${encounter.displayName}`}
      className="folio-panel-surface fixed inset-y-3 right-3 z-30 flex w-[calc(100%-1.5rem)] max-w-[404px] flex-col overflow-hidden rounded-[2px] border border-[#b98c44]/80 text-[#f3e4c6] shadow-[0_18px_60px_rgba(0,0,0,0.85)]"
    >
      {/* Double gilt bookbinder frame & corner flourishes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6px] rounded-[1px] border border-[#c99d4e]/30"
      />
      <GoldCornerFlourish className="pointer-events-none absolute left-2 top-2 h-7 w-7 opacity-80" />
      <GoldCornerFlourish className="pointer-events-none absolute right-2 top-2 h-7 w-7 rotate-90 opacity-80" />
      <GoldCornerFlourish className="pointer-events-none absolute bottom-2 left-2 h-7 w-7 -rotate-90 opacity-80" />
      <GoldCornerFlourish className="pointer-events-none absolute bottom-2 right-2 h-7 w-7 rotate-180 opacity-80" />

      {/* Top Navigation Row */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#c99d4e]/25 px-5 pt-4 pb-2.5">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 font-display text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#e2be76] transition-colors hover:text-[#fff1c9] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to folio
        </button>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setLocalFallbackActive(false);
              pendingUserPromptRef.current = null;
            }}
            className="border-b border-transparent font-display text-[11.5px] uppercase tracking-[0.12em] text-[#c7a978]/85 transition-colors hover:border-[#dfb564]/60 hover:text-[#f8e2b2] cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Compact "In this Act" 1-Click Character Switcher Strip */}
      <nav
        aria-label="Characters in this Act"
        className="relative z-10 flex items-center justify-between gap-1 border-b border-[#c99d4e]/20 bg-[#120b07]/65 px-5 py-1.5"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {actCharacters.map((char) => {
            const isCurrent = char.id === encounter.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  if (!isCurrent) onSelectCharacter(char);
                }}
                className={`relative py-0.5 font-display text-[13px] tracking-[0.04em] transition-colors cursor-pointer ${
                  isCurrent
                    ? "font-semibold text-[#fbe4b2]"
                    : "text-[#bfa272]/80 hover:text-[#f3dbb0]"
                }`}
              >
                {char.tabLabel}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[2px] h-[2px] bg-gradient-to-r from-[#94261e] via-[#dfa950] to-[#94261e]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Hand-Tinted Cameo Header */}
      <div className="relative z-10 flex items-center gap-4 px-6 pt-4 pb-3.5">
        <div className="relative h-[70px] w-[62px] shrink-0 overflow-hidden rounded-[50%] border-2 border-[#d4a54f] bg-[#2a190e] shadow-[0_4px_18px_rgba(0,0,0,0.6),0_0_0_2px_rgba(24,14,8,0.9),0_0_0_3px_rgba(201,155,74,0.45)]">
          <Image
            src={encounter.avatar}
            alt={encounter.displayName}
            width={68}
            height={76}
            className="h-full w-full object-cover grayscale-[0.65] sepia-[0.55] contrast-[1.08] brightness-[0.94]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 50% 45%, transparent 48%, rgba(44, 24, 11, 0.72) 100%)",
            }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[25px] leading-[1.06] font-semibold tracking-[0.02em] text-[#f9e5bc]">
            {encounter.displayName}
          </h2>
          {/* Letterpress italic rubric flanked by fine hairlines (replaces SaaS pill badge) */}
          <p className="mt-1.5 border-y border-[#c99d4e]/25 py-0.5 font-serif text-[13px] italic text-[#d8b77d]">
            {encounter.location} · {encounter.roleBadge}
          </p>
        </div>
      </div>

      {/* Canonical Scene Setup */}
      <div className="relative z-10 mx-6 mb-2.5 border-b border-[#c99d4e]/25 pb-3">
        <p className="font-serif text-[14.5px] leading-[1.52] italic text-[#ead6b2]/90">
          {scenePrompt}
        </p>
      </div>

      {/* Scrollable Literary Transcript & Editorial Prompt Slips */}
      <div
        ref={scrollRef}
        className="kirigami-scroll relative z-10 flex-1 space-y-4 overflow-y-auto px-6 py-2"
      >
        {messages.length === 0 ? (
          <div className="space-y-2.5 pt-0.5">
            <div className="flex items-center justify-center gap-2.5 py-0.5 text-[#c7a160]">
              <span className="h-px flex-1 bg-[#c99d4e]/30" />
              <span className="font-display text-[12px] uppercase tracking-[0.18em]">
                ❧ Dialogue Cues ❧
              </span>
              <span className="h-px flex-1 bg-[#c99d4e]/30" />
            </div>

            <div className="divide-y divide-[#c99d4e]/20 border-y border-[#c99d4e]/25">
              {encounter.starterQuestions.map((question, idx) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => handleStarterClick(question)}
                  className="group flex w-full items-baseline gap-3 px-1.5 py-2.5 text-left font-serif text-[15px] leading-snug text-[#ead6b3] transition-colors hover:bg-[#24160d]/70 hover:text-[#fff3d2] cursor-pointer"
                >
                  <span className="w-5 shrink-0 font-display text-[13px] font-semibold text-[#c9994a] transition-colors group-hover:text-[#f2ca78]">
                    {ROMAN_SLIPS[idx] ?? `${idx + 1}.`}
                  </span>
                  <span className="border-b border-transparent pb-0.5 transition-colors group-hover:border-[#9e2c23]/75">
                    {question}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isAssistant = message.role === "assistant";
              return (
                <article
                  key={message.id}
                  className={`border-l-2 pl-3.5 ${
                    isAssistant
                      ? "border-[#c9994a]/75"
                      : "border-[#8f2921]/85"
                  }`}
                >
                  <p
                    className={`font-display text-[11px] font-semibold uppercase tracking-[0.16em] ${
                      isAssistant ? "text-[#dfc07f]" : "text-[#c99c72]"
                    }`}
                  >
                    {isAssistant ? encounter.displayName : encounter.speakerRole}
                  </p>
                  <p
                    className={`mt-1 font-serif text-[15.5px] leading-[1.58] whitespace-pre-line ${
                      isAssistant
                        ? "text-[#f4e4c4]"
                        : "italic text-[#e9d5b0]/90"
                    }`}
                  >
                    {message.content}
                  </p>
                </article>
              );
            })}
          </div>
        )}

        {waitingForFirstToken && (
          <div className="border-l-2 border-[#c9994a]/45 pl-3.5">
            <p className="font-serif text-[14.5px] italic text-[#d8b679]">
              Listening by candlelight…
            </p>
          </div>
        )}

        {localFallbackActive && (
          <p className="border-t border-[#c99d4e]/20 pt-2 font-serif text-[12px] italic text-[#bda06f]/80">
            Offline folio edition — live dialogue requires server connection.
          </p>
        )}
      </div>

      {/* Quiet Collapsible "Echoes from the Page" Drawer */}
      <div className="relative z-10 mx-6 border-t border-[#c99d4e]/25 pt-2.5 pb-1">
        <button
          type="button"
          onClick={() => setEchoesOpen((prev) => !prev)}
          className="flex w-full items-center justify-between font-display text-[12.5px] uppercase tracking-[0.1em] text-[#d6b372] transition-colors hover:text-[#fce2a8] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[#cfa04d]" />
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
                className="border-l border-[#c99d4e]/45 bg-[#1b110b]/85 px-3 py-1.5"
              >
                <p className="font-display text-[11px] uppercase tracking-[0.1em] text-[#c79d54]">
                  {hit.book} · {hit.chapter}
                </p>
                <p className="mt-0.5 font-serif text-[13.5px] leading-relaxed italic text-[#e5d1ac]/90">
                  “{hit.excerpt}”
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ruled Letterpress Input Bar + Crimson Wax-Seal Brass Nib Send Button */}
      <form
        onSubmit={handleFormSubmit}
        className="relative z-10 flex items-center gap-2.5 px-6 pt-2.5 pb-5"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={handleInputChange}
          placeholder={`Speak to ${encounter.displayName}…`}
          disabled={isLoading}
          className="h-10 flex-1 rounded-[2px] border border-[#b98c44]/45 bg-[#1a110a] px-3.5 font-serif text-[15.5px] text-[#f8ead0] placeholder:italic placeholder:text-[#a68655]/75 focus:border-[#e3b760] focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
          className="wax-seal-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#d8a956]/85 text-[#fce09f] transition-all disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <BrassNibIcon />
        </button>
      </form>
    </aside>
  );
}
