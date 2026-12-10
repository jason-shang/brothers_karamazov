"use client";

import React, { useEffect, useRef, useState } from "react";
import { useChat } from "ai/react";
import { ArrowLeft, Send, Trash2 } from "lucide-react";
import type { CharacterPromptData } from "@/app/api/chat/prompts";
import characterPrompts from "@/public/characterPrompts.json";
import type { CharacterEncounter } from "@/lib/storyData";

interface TheatreChatPanelProps {
  encounter: CharacterEncounter;
  timeLabel: string;
  onClose: () => void;
  onSpeakingChange: (speaking: boolean) => void;
}

const promptsData = characterPrompts as CharacterPromptData;

export default function TheatreChatPanel({
  encounter,
  timeLabel,
  onClose,
  onSpeakingChange,
}: TheatreChatPanelProps) {
  const [offlineFallbackUsed, setOfflineFallbackUsed] = useState(false);
  const [localStreaming, setLocalStreaming] = useState(false);
  const fallbackIndexRef = useRef(0);
  const localTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const sceneSetup =
    promptsData[encounter.sceneId]?.[encounter.characterKey]?.user ?? "";

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    append,
    setMessages,
    isLoading,
  } = useChat({
    id: `${encounter.sceneId}:${encounter.characterKey}`,
    streamProtocol: "text",
    body: {
      scene: encounter.sceneId,
      character: encounter.characterKey,
    },
    onError: () => {
      // Graceful in-character stage fallback if /api/chat returns 500 without cloud env vars
      setOfflineFallbackUsed(true);
      const replyText =
        encounter.fallbackReplies[
          fallbackIndexRef.current % encounter.fallbackReplies.length
        ];
      fallbackIndexRef.current += 1;

      const replyId = `local-${fallbackIndexRef.current}`;
      setLocalStreaming(true);

      let cursor = 0;
      const step = () => {
        cursor = Math.min(replyText.length, cursor + 6);
        const slice = replyText.slice(0, cursor);
        setMessages((prev) => {
          const withoutCurrent = prev.filter((m) => m.id !== replyId);
          return [
            ...withoutCurrent,
            {
              id: replyId,
              role: "assistant",
              content: slice,
            },
          ];
        });
        if (cursor < replyText.length) {
          localTimerRef.current = window.setTimeout(step, 28);
        } else {
          setLocalStreaming(false);
          localTimerRef.current = null;
        }
      };

      localTimerRef.current = window.setTimeout(step, 180);
    },
  });

  useEffect(() => {
    onSpeakingChange(isLoading || localStreaming);
  }, [isLoading, localStreaming, onSpeakingChange]);

  useEffect(() => {
    return () => {
      if (localTimerRef.current !== null) {
        window.clearTimeout(localTimerRef.current);
      }
      onSpeakingChange(false);
    };
  }, [onSpeakingChange]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const busy = isLoading || localStreaming;
  const lastIsUser = messages[messages.length - 1]?.role === "user";

  const handleOpenerClick = (opener: string) => {
    if (busy) return;
    void append({ role: "user", content: opener });
  };

  const handleClear = () => {
    if (localTimerRef.current !== null) {
      window.clearTimeout(localTimerRef.current);
      localTimerRef.current = null;
    }
    setLocalStreaming(false);
    setOfflineFallbackUsed(false);
    setMessages([]);
  };

  return (
    <aside
      aria-label={`Dialogue with ${encounter.displayName}`}
      className="fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l border-[#c69a4e]/45 bg-[#160a09]/95 text-[#f4e8d2] shadow-[-18px_0_55px_rgba(0,0,0,0.82)] backdrop-blur-md sm:w-[440px] lg:w-[475px]"
    >
      {/* Top Bar: Clear Back to Stage + Character Header */}
      <div className="border-b border-[#b98d46]/30 bg-gradient-to-b from-[#260e10]/90 to-[#180a09]/90 px-5 pb-4 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#c69a4e]/45 bg-[#230e0f]/80 px-3 py-1 text-xs font-medium tracking-wide text-[#f0d396] transition hover:border-[#e6be6c] hover:bg-[#331416] hover:text-[#fff3d6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to stage
        </button>

        <div className="mt-3.5 flex items-center gap-3.5">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#d4a652]/80 bg-[#2a1510] shadow-[0_0_18px_rgba(212,166,82,0.28)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={encounter.avatar}
              alt={encounter.displayName}
              className="h-full w-full object-cover object-top sepia-[0.18]"
            />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold leading-tight tracking-wide text-[#fbf1de]">
              {encounter.displayName}
            </h2>
            <p className="mt-0.5 text-xs text-[#d6be96]">
              {encounter.landmark} · {timeLabel}
            </p>
            <span className="mt-1.5 inline-block rounded border border-[#c69a4e]/40 bg-[#2b1412] px-2 py-0.5 text-[11px] font-medium text-[#e9c880]">
              {encounter.roleLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable Conversation Area */}
      <div
        ref={scrollRef}
        className="theatre-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4"
      >
        {/* Canonical Scene Setup */}
        {sceneSetup && (
          <div className="rounded-lg border border-[#b98d46]/30 bg-[#20100e]/80 px-4 py-3 font-serif-book text-[15px] italic leading-relaxed text-[#e6d5b8]">
            {sceneSetup}
          </div>
        )}

        {/* Two Clickable Suggested Openers when empty */}
        {messages.length === 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#bfa57b]">
              Begin the dialogue
            </p>
            {encounter.openers.map((opener) => (
              <button
                key={opener}
                type="button"
                disabled={busy}
                onClick={() => handleOpenerClick(opener)}
                className="block w-full rounded-lg border border-[#b98d46]/35 bg-[#22110f]/75 px-3.5 py-2.5 text-left font-serif-book text-[15px] leading-snug text-[#f2e4ca] transition hover:border-[#e5be6d]/80 hover:bg-[#311614] disabled:opacity-50"
              >
                &ldquo;{opener}&rdquo;
              </button>
            ))}
          </div>
        )}

        {/* Messages */}
        {messages.map((message) => {
          const isAssistant = message.role === "assistant";
          return (
            <div
              key={message.id}
              className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[88%] whitespace-pre-line rounded-xl px-4 py-2.5 text-[15px] leading-relaxed ${
                  isAssistant
                    ? "border border-[#b98d46]/35 bg-[#231210]/95 font-serif-book text-[#f5ead4]"
                    : "border border-[#9e2c32]/55 bg-[#5a161d]/90 text-[#fdf4e6]"
                }`}
              >
                {message.content}
              </div>
            </div>
          );
        })}

        {/* Waiting indicator before first token arrives */}
        {busy && lastIsUser && (
          <div className="flex justify-start">
            <div className="rounded-xl border border-[#b98d46]/30 bg-[#231210]/85 px-4 py-2.5 font-serif-book text-sm italic text-[#d5bc92]">
              The strings stir…
            </div>
          </div>
        )}

        {offlineFallbackUsed && (
          <p className="pt-1 text-center font-serif-book text-xs italic text-[#b69c74]/85">
            Local stage voice — live AI backend offline
          </p>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#b98d46]/30 bg-[#130807]/95 px-4 py-3.5"
      >
        <button
          type="button"
          title="Clear conversation"
          onClick={handleClear}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#b98d46]/35 bg-[#21100e] text-[#cfa968] transition hover:border-[#e5be6d] hover:text-[#f8df9c]"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={handleInputChange}
          placeholder={`Speak to ${encounter.displayName}…`}
          className="h-10 flex-1 rounded-lg border border-[#b98d46]/40 bg-[#1e0f0d] px-3.5 text-sm text-[#f7ecd7] placeholder:text-[#a88f6c] focus:border-[#e5be6d] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#e0b660]/70 bg-gradient-to-b from-[#9c232d] to-[#6f141c] px-4 text-sm font-medium text-[#fdf3df] shadow transition hover:from-[#b32a36] hover:to-[#821922] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-3.5 w-3.5" />
          Send
        </button>
      </form>
    </aside>
  );
}
