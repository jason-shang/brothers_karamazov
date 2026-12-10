"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { useChat } from "ai/react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Feather,
  MapPin,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import type { ActDefinition, Encounter } from "@/lib/storyData";
import { cn } from "@/lib/utils";

interface PopUpChatPanelProps {
  act: ActDefinition;
  encounter: Encounter;
  onClose: () => void;
  onSelectEncounter: (encounterId: string) => void;
  onConversationActivity: (encounterId: string) => void;
}

export default function PopUpChatPanel({
  act,
  encounter,
  onClose,
  onSelectEncounter,
  onConversationActivity,
}: PopUpChatPanelProps) {
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    append,
    reload,
    stop,
    setMessages,
    isLoading,
    error,
  } = useChat({
    id: encounter.id,
    streamProtocol: "text",
    body: {
      scene: encounter.scene,
      character: encounter.character,
    },
  });

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, error]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => window.clearTimeout(timer);
  }, []);

  const currentIdx = act.encounters.findIndex((e) => e.id === encounter.id);
  const prevEncounter =
    currentIdx > 0 ? act.encounters[currentIdx - 1] : null;
  const nextEncounter =
    currentIdx >= 0 && currentIdx < act.encounters.length - 1
      ? act.encounters[currentIdx + 1]
      : null;

  const lastMessageIsUser = messages[messages.length - 1]?.role === "user";

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onConversationActivity(encounter.id);
    handleSubmit(e);
  };

  const handlePromptClick = (promptText: string) => {
    if (isLoading) return;
    onConversationActivity(encounter.id);
    void append({ role: "user", content: promptText });
  };

  return (
    <aside
      aria-label={`Conversation with ${encounter.displayName}`}
      className={cn(
        "fixed top-0 right-0 bottom-0 z-30 flex flex-col",
        "w-full sm:w-[445px] lg:w-[490px]",
        "bg-[#130b08]/92 backdrop-blur-md",
        "border-l border-[#d4af68]/30 shadow-[-18px_0_50px_rgba(0,0,0,0.65)]",
        "animate-in slide-in-from-right duration-300"
      )}
    >
      {/* Top gilded accent hairline */}
      <div
        className="h-[2px] w-full shrink-0"
        style={{
          background: `linear-gradient(90deg, transparent, ${encounter.accentHex}, transparent)`,
        }}
      />

      {/* Salon Header */}
      <header className="shrink-0 px-5 pt-4 pb-3.5 border-b border-[#d4af68]/20 bg-[#1a100b]/75">
        <div className="flex items-start gap-3.5">
          {/* Cameo Portrait */}
          <div className="relative shrink-0">
            <div
              className="relative h-16 w-16 rounded-full overflow-hidden border-2 shadow-[0_0_20px_rgba(212,175,104,0.22)]"
              style={{ borderColor: encounter.accentHex }}
            >
              <Image
                src={encounter.avatarUrl}
                alt={encounter.displayName}
                fill
                sizes="64px"
                className="object-cover sepia-[0.22] contrast-[1.05]"
              />
            </div>
            <span
              className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-serif font-bold text-[#140c08] border border-[#140c08]"
              style={{ backgroundColor: encounter.accentHex }}
              title={`Chronological encounter ${encounter.order} of 13`}
            >
              {encounter.order}
            </span>
          </div>

          {/* Character Identity & Setting */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#d4af68]/85 font-sans">
                Act {act.roman} · {encounter.timeLabel}
              </p>
              <div className="flex items-center gap-1">
                {prevEncounter && (
                  <button
                    type="button"
                    onClick={() => onSelectEncounter(prevEncounter.id)}
                    title={`Previous: ${prevEncounter.displayName}`}
                    className="rounded-md p-1 text-[#c8b698] hover:text-[#fbf6eb] hover:bg-[#d4af68]/15 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}
                {nextEncounter && (
                  <button
                    type="button"
                    onClick={() => onSelectEncounter(nextEncounter.id)}
                    title={`Next: ${nextEncounter.displayName}`}
                    className="rounded-md p-1 text-[#c8b698] hover:text-[#fbf6eb] hover:bg-[#d4af68]/15 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  title="Close stage doors (Esc)"
                  className="ml-1 rounded-md p-1 text-[#c8b698] hover:text-[#fbf6eb] hover:bg-[#d4af68]/15 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <h2 className="font-display text-2xl sm:text-[26px] font-semibold leading-tight text-[#fbf6eb] truncate">
              {encounter.displayName}
            </h2>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#cbb99b]">
              <span className="inline-flex items-center gap-1 font-serif text-[13px]">
                <MapPin className="h-3.5 w-3.5 text-[#d4af68]/80 shrink-0" />
                {encounter.landmark} · {encounter.sublocation}
              </span>
            </div>

            {/* Distinct Role Badge */}
            <div className="mt-2 flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide border",
                  encounter.isRoleplay
                    ? "bg-[#6b221e]/55 text-[#f7d8b5] border-[#d9895b]/50"
                    : "bg-[#d4af68]/12 text-[#ebd094] border-[#d4af68]/35"
                )}
              >
                <Feather className="h-3 w-3" />
                {encounter.isRoleplay
                  ? encounter.roleBadge
                  : `Speaking as ${encounter.roleBadge}`}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Scrollable Literary Dialogue Salon */}
      <div
        ref={scrollRef}
        className="parchment-scroll flex-1 overflow-y-auto px-5 py-4 space-y-4"
      >
        {/* Canon Scene Playbill Card (always grounded in public/characterPrompts.json) */}
        <section className="rounded-lg border border-[#d4af68]/28 bg-[#1e130d]/85 p-4 shadow-inner">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#d4af68]/85 mb-2">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Scene Direction</span>
          </div>
          <p className="font-serif italic text-[15.5px] leading-relaxed text-[#ecdcc0]">
            {encounter.scenePrompt}
          </p>
        </section>

        {/* Tailored Suggested Opening Prompts when conversation is fresh */}
        {messages.length === 0 && !error && (
          <section className="space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#c8b698]/80">
              <Sparkles className="h-3 w-3 text-[#d4af68]" />
              <span>Begin the Dialogue</span>
            </div>
            <div className="space-y-2">
              {encounter.suggestedPrompts.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => handlePromptClick(promptText)}
                  className={cn(
                    "w-full text-left rounded-lg border border-[#d4af68]/22 bg-[#1c120d]/70",
                    "px-3.5 py-2.5 font-serif text-[14.5px] leading-snug text-[#e8d9bc]",
                    "hover:border-[#d4af68]/60 hover:bg-[#2a1a12]/85 hover:text-[#fbf6eb]",
                    "transition-all duration-200"
                  )}
                >
                  “{promptText}”
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Messages */}
        {messages.map((message) => {
          const isAssistant = message.role === "assistant";
          return (
            <div
              key={message.id}
              className={cn(
                "flex flex-col",
                isAssistant ? "items-start" : "items-end"
              )}
            >
              <span className="mb-1 px-1 text-[10px] uppercase tracking-[0.16em] text-[#b8a484]">
                {isAssistant
                  ? encounter.displayName
                  : encounter.isRoleplay
                    ? encounter.roleBadge.replace("Roleplaying as ", "")
                    : encounter.roleBadge}
              </span>
              <div
                className={cn(
                  "max-w-[92%] rounded-lg px-4 py-3 whitespace-pre-line font-serif text-[16px] leading-[1.62]",
                  isAssistant
                    ? "bg-[#f3e7cf]/95 text-[#21150e] border border-[#c9a45c]/50 border-l-[3px] border-l-[#b88d42] shadow-md"
                    : "bg-[#301a12]/90 text-[#f5ead4] border border-[#d4af68]/30 shadow-sm"
                )}
              >
                {message.content}
              </div>
            </div>
          );
        })}

        {/* Streaming waiting state */}
        {isLoading && lastMessageIsUser && (
          <div className="flex flex-col items-start">
            <span className="mb-1 px-1 text-[10px] uppercase tracking-[0.16em] text-[#b8a484]">
              {encounter.displayName}
            </span>
            <div className="rounded-lg border border-[#d4af68]/35 bg-[#23160f]/85 px-4 py-3 font-serif italic text-[15px] text-[#e6d2ad] animate-pulse">
              {encounter.displayName} pauses to answer…
            </div>
          </div>
        )}

        {/* Graceful Local Fallback when /api/chat fails */}
        {error && (
          <div className="rounded-lg border border-[#d4af68]/40 bg-[#24150e]/90 p-4 space-y-2.5">
            <p className="font-serif italic text-[15px] leading-relaxed text-[#ecdcc0]">
              {encounter.fallbackAside}
            </p>
            <p className="text-xs leading-relaxed text-[#c4b191]">
              The stage dialogue service could not reply right now (live replies
              require configured AI Gateway / Supabase environment credentials).
            </p>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#d4af68]/45 bg-[#d4af68]/15 px-3 py-1.5 text-xs font-medium text-[#f2dfb7] hover:bg-[#d4af68]/25 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* Composer Footer */}
      <footer className="shrink-0 border-t border-[#d4af68]/20 bg-[#180f0a]/90 px-4 py-3.5">
        <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
          <button
            type="button"
            title="Clear conversation"
            onClick={() => setMessages([])}
            disabled={messages.length === 0 && !error}
            className="shrink-0 rounded-lg border border-[#d4af68]/25 bg-[#22150e] p-2.5 text-[#c8b698] hover:text-[#fbf6eb] hover:border-[#d4af68]/50 disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder={
              encounter.isRoleplay
                ? `Speak as ${encounter.roleBadge.replace("Roleplaying as ", "")}…`
                : `Address ${encounter.displayName}…`
            }
            className={cn(
              "flex-1 min-w-0 rounded-lg border border-[#d4af68]/28 bg-[#1e120c] px-3.5 py-2.5",
              "font-serif text-[15.5px] text-[#fbf6eb] placeholder:text-[#9c8a6e]",
              "focus:outline-none focus:border-[#d4af68]/75 focus:ring-1 focus:ring-[#d4af68]/35 transition-colors"
            )}
          />

          {isLoading ? (
            <button
              type="button"
              onClick={stop}
              title="Stop response"
              className="shrink-0 rounded-lg border border-[#d9895b]/50 bg-[#6b221e]/80 px-3.5 py-2.5 text-xs font-medium text-[#fbf6eb] hover:bg-[#822a25] transition-colors inline-flex items-center gap-1.5"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              title="Send message"
              className="shrink-0 rounded-lg bg-[#d4af68] px-3.5 py-2.5 text-[#170e09] font-medium text-xs tracking-wide hover:bg-[#e5c37f] disabled:opacity-40 disabled:pointer-events-none transition-colors inline-flex items-center gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Speak</span>
            </button>
          )}
        </form>
      </footer>
    </aside>
  );
}
