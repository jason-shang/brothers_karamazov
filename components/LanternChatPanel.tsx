"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useChat } from "ai/react";
import { Send, Trash2, X, Flame, Sparkles } from "lucide-react";
import characterPrompts from "@/public/characterPrompts.json";
import type { CharacterPromptData } from "@/app/api/chat/prompts";
import {
  generateLocalFallbackReply,
  getActById,
  getCharacterInAct,
  LENSES,
  type LensId,
  type SceneId,
} from "@/lib/storyData";

export interface LanternChatPanelProps {
  scene: SceneId;
  character: string;
  lens: LensId;
  onClose: () => void;
  onStreamingChange: (streaming: boolean) => void;
}

const promptsData = characterPrompts as CharacterPromptData;

export default function LanternChatPanel({
  scene,
  character,
  lens,
  onClose,
  onStreamingChange,
}: LanternChatPanelProps) {
  const act = getActById(scene);
  const encounter = getCharacterInAct(scene, character);
  const lensDef = LENSES[lens];

  const [usingLocalChronicle, setUsingLocalChronicle] = useState(false);
  const [fallbackStreaming, setFallbackStreaming] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSubmittedRef = useRef<string>("");
  const fallbackTurnRef = useRef<number>(0);
  const fallbackTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const sceneFraming =
    promptsData[scene]?.[character]?.user ??
    encounter?.whisper ??
    "The lantern flame steadies in the winter hush.";

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    append,
    setMessages,
    isLoading,
  } = useChat({
    id: `${scene}:${character}`,
    streamProtocol: "text",
    body: {
      scene,
      character,
    },
    keepLastMessageOnError: true,
    onError: () => {
      // Graceful local literary fallback when /api/chat returns 500 without Vercel OIDC env vars
      setUsingLocalChronicle(true);
      const replyText = generateLocalFallbackReply(
        scene,
        character,
        lastSubmittedRef.current,
        fallbackTurnRef.current
      );
      fallbackTurnRef.current += 1;

      if (fallbackTimerRef.current) {
        clearInterval(fallbackTimerRef.current);
      }

      const fallbackId = `local-${scene}-${character}-${fallbackTurnRef.current}`;
      const words = replyText.split(" ");
      let wordIdx = 0;
      setFallbackStreaming(true);

      setMessages((prev) => [
        ...prev,
        {
          id: fallbackId,
          role: "assistant",
          content: "",
        },
      ]);

      fallbackTimerRef.current = setInterval(() => {
        wordIdx += 2;
        const slice = words.slice(0, wordIdx).join(" ");
        setMessages((prev) =>
          prev.map((m) => (m.id === fallbackId ? { ...m, content: slice } : m))
        );
        if (wordIdx >= words.length) {
          if (fallbackTimerRef.current) {
            clearInterval(fallbackTimerRef.current);
            fallbackTimerRef.current = null;
          }
          setFallbackStreaming(false);
        }
      }, 36);
    },
  });

  const activeStreaming = isLoading || fallbackStreaming;

  useEffect(() => {
    onStreamingChange(activeStreaming);
  }, [activeStreaming, onStreamingChange]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        clearInterval(fallbackTimerRef.current);
      }
      onStreamingChange(false);
    };
  }, [onStreamingChange]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeStreaming]);

  useEffect(() => {
    const t = setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => clearTimeout(t);
  }, [scene, character]);

  const submitForm = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || activeStreaming) return;
    lastSubmittedRef.current = trimmed;
    handleSubmit(e);
  };

  const handleSuggestedPrompt = (prompt: string) => {
    if (activeStreaming) return;
    lastSubmittedRef.current = prompt;
    void append({
      role: "user",
      content: prompt,
    });
  };

  const handleClear = () => {
    if (fallbackTimerRef.current) {
      clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setFallbackStreaming(false);
    setMessages([]);
    fallbackTurnRef.current = 0;
  };

  const lastMessageIsUser = messages[messages.length - 1]?.role === "user";

  return (
    <aside
      aria-label={`Conversation with ${encounter?.displayName ?? character}`}
      className="fixed inset-0 z-40 flex justify-end"
    >
      {/* Left translucent click-to-dismiss veil keeping the lantern-lit 3D scene alive & visible */}
      <button
        type="button"
        aria-label="Return to Skotoprigonyevsk lane"
        onClick={onClose}
        className="hidden flex-1 cursor-default bg-gradient-to-r from-transparent via-[#06080f]/25 to-[#06080f]/65 transition-opacity duration-500 md:block"
      />

      {/* Right atmospheric smoked-glass dialogue folio */}
      <div
        className="relative flex h-full w-full flex-col border-l bg-[#090c14]/88 text-[#efe6d4] shadow-[-24px_0_70px_rgba(0,0,0,0.75)] backdrop-blur-xl md:w-[530px] lg:w-[580px]"
        style={{
          borderColor: `${lensDef.accentHex}38`,
        }}
      >
        {/* Subtle lantern-glow top hairline */}
        <div
          className="h-[2px] w-full transition-opacity duration-500"
          style={{
            background: `linear-gradient(90deg, transparent, ${lensDef.accentHex}, transparent)`,
            opacity: activeStreaming ? 1 : 0.55,
          }}
        />

        {/* Character Portrait, Canonical Landmark & Role Badge Header */}
        <header className="flex items-start gap-4 border-b border-[#d9bc88]/15 px-6 py-5">
          <div className="relative shrink-0">
            <div
              className="relative h-16 w-16 overflow-hidden rounded-full border-2 shadow-lg transition-all duration-500"
              style={{
                borderColor: lensDef.accentHex,
                boxShadow: activeStreaming
                  ? `0 0 24px ${lensDef.accentHex}66`
                  : `0 0 12px ${lensDef.accentHex}33`,
              }}
            >
              <Image
                src={encounter?.avatar ?? "/static/avatars/alyosha.png"}
                alt={encounter?.displayName ?? character}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <span
              className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#090c14] bg-[#141925]"
              title="Lantern presence"
            >
              <Flame
                className="h-3 w-3 transition-transform duration-300"
                style={{
                  color: lensDef.accentHex,
                  transform: activeStreaming ? "scale(1.22)" : "scale(1)",
                }}
              />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-semibold tracking-[0.03em] text-[#f7efe0]">
                {encounter?.displayName ?? character}
              </h2>
              <span
                className="rounded-sm border px-2 py-0.5 font-sans text-[10px] font-medium uppercase tracking-[0.12em]"
                style={{
                  borderColor: `${lensDef.accentHex}55`,
                  backgroundColor: `${lensDef.accentHex}16`,
                  color: lensDef.secondaryHex,
                }}
              >
                {encounter?.roleBadge ?? "Town Acquaintance"}
              </span>
            </div>

            <p className="mt-1 font-serif text-[14px] text-[#d7cab2]">
              {encounter?.landmark ?? act.title}
            </p>
            <p className="mt-0.5 font-sans text-[11px] uppercase tracking-[0.14em] text-[#9b907d]">
              Act {act.roman} · {act.timeLabel} · {lensDef.name}&apos;s Lens
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleClear}
              title="Clear dialogue"
              className="rounded-sm border border-[#d9bc88]/20 p-2 text-[#b9ac94] transition-colors hover:border-[#d9bc88]/50 hover:text-[#f6ecd9]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Step back into the lane (Esc)"
              className="rounded-sm border border-[#d9bc88]/20 p-2 text-[#b9ac94] transition-colors hover:border-[#d9bc88]/50 hover:text-[#f6ecd9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Transcript & Canon Framing */}
        <div
          ref={scrollRef}
          className="lantern-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {/* Exact canon scene framing from public/characterPrompts.json */}
          <div
            className="rounded-sm border px-4 py-3.5"
            style={{
              borderColor: `${lensDef.accentHex}2a`,
              background: `linear-gradient(135deg, rgba(20, 24, 36, 0.72), rgba(11, 14, 22, 0.85))`,
            }}
          >
            <p className="mb-1.5 font-sans text-[10px] uppercase tracking-[0.18em] text-[#b4a488]">
              Scene Framing
            </p>
            <p className="font-serif text-[15px] italic leading-relaxed text-[#e6dcc8]">
              {sceneFraming}
            </p>
          </div>

          {/* Scene-authentic suggested opening prompts when thread is fresh */}
          {messages.length === 0 && encounter && (
            <div className="space-y-2.5 pt-1">
              <p className="flex items-center gap-1.5 font-sans text-[10px] uppercase tracking-[0.18em] text-[#a79980]">
                <Sparkles className="h-3 w-3" style={{ color: lensDef.accentHex }} />
                Speak into the lantern light
              </p>
              <div className="space-y-2">
                {encounter.suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={activeStreaming}
                    onClick={() => handleSuggestedPrompt(prompt)}
                    className="group block w-full rounded-sm border border-[#d9bc88]/20 bg-[#121724]/70 px-4 py-3 text-left font-serif text-[15px] leading-snug text-[#e7decb] transition-all duration-200 hover:border-[#e6c37a]/55 hover:bg-[#192033]/90 disabled:opacity-50"
                  >
                    <span className="text-[#c5a770] transition-colors group-hover:text-[#f2d08b]">
                      &ldquo;
                    </span>
                    {prompt}
                    <span className="text-[#c5a770] transition-colors group-hover:text-[#f2d08b]">
                      &rdquo;
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Dialogue Messages */}
          {messages.map((m) => {
            const isAssistant = m.role === "assistant";
            return (
              <div
                key={m.id}
                className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[88%] rounded-sm border px-4 py-3 ${
                    isAssistant
                      ? "border-[#d9bc88]/20 bg-[#121724]/82 text-[#efe7d7]"
                      : "border-[#d9bc88]/35 bg-[#1e2330]/85 text-[#f7efe1]"
                  }`}
                  style={
                    isAssistant
                      ? { borderLeftColor: lensDef.accentHex, borderLeftWidth: "2px" }
                      : undefined
                  }
                >
                  <p className="mb-1 font-sans text-[10px] uppercase tracking-[0.15em] text-[#a89b84]">
                    {isAssistant
                      ? encounter?.displayName ?? character
                      : encounter?.roleBadge ?? "You"}
                  </p>
                  <p className="whitespace-pre-line font-serif text-[16px] leading-[1.68]">
                    {m.content}
                  </p>
                </div>
              </div>
            );
          })}

          {isLoading && lastMessageIsUser && (
            <div className="flex justify-start">
              <div
                className="rounded-sm border border-[#d9bc88]/20 bg-[#121724]/75 px-4 py-3 font-serif text-[15px] italic text-[#cbbda4]"
                style={{ borderLeftColor: lensDef.accentHex, borderLeftWidth: "2px" }}
              >
                The lantern flame wavers as {encounter?.shortName ?? character} answers…
              </div>
            </div>
          )}

          {usingLocalChronicle && (
            <p className="text-center font-sans text-[10px] uppercase tracking-[0.14em] text-[#9b8f7a]">
              Candlelit chronicle fallback active · live AI gateway offline
            </p>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={submitForm}
          className="border-t border-[#d9bc88]/15 bg-[#070a11]/90 px-5 py-4"
        >
          <div className="flex items-center gap-2.5">
            <input
              ref={inputRef}
              value={input}
              onChange={handleInputChange}
              placeholder={`Address ${encounter?.shortName ?? character}…`}
              disabled={activeStreaming}
              className="flex-1 rounded-sm border border-[#d9bc88]/25 bg-[#111521]/90 px-3.5 py-2.5 font-serif text-[15px] text-[#f4ecdc] placeholder-[#8f8470] outline-none transition-colors focus:border-[#e6c37a]/65"
            />
            <button
              type="submit"
              disabled={activeStreaming || !input.trim()}
              style={{
                backgroundColor: `${lensDef.accentHex}24`,
                borderColor: `${lensDef.accentHex}66`,
                color: lensDef.secondaryHex,
              }}
              className="inline-flex h-[44px] items-center gap-1.5 rounded-sm border px-4 font-sans text-[11px] font-medium uppercase tracking-[0.14em] transition-all hover:brightness-115 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Speak</span>
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </aside>
  );
}
