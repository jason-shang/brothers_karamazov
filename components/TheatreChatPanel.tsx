"use client";

import React, { useEffect, useRef, useState } from "react";
import { useChat } from "ai/react";
import type { CharacterPromptData } from "@/app/api/chat/prompts";
import characterPrompts from "@/public/characterPrompts.json";
import Playbill from "@/components/Playbill";
import { getCameoAvatarUrl } from "@/lib/cameos";
import { getActById, type CharacterEncounter, type SceneId } from "@/lib/storyData";

interface TheatreChatPanelProps {
  encounter: CharacterEncounter;
  timeLabel: string;
  onClose: () => void;
  onSelectAct: (sceneId: SceneId) => void;
  onSelectCharacter: (characterKey: string) => void;
  onSpeakingChange: (speaking: boolean) => void;
}

const promptsData = characterPrompts as CharacterPromptData;

export default function TheatreChatPanel({
  encounter,
  timeLabel,
  onClose,
  onSelectAct,
  onSelectCharacter,
  onSpeakingChange,
}: TheatreChatPanelProps) {
  const [offlineFallbackUsed, setOfflineFallbackUsed] = useState(false);
  const [localStreaming, setLocalStreaming] = useState(false);
  const fallbackIndexRef = useRef(0);
  const localTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const act = getActById(encounter.sceneId);
  const characterIndex = act.encounters.findIndex(
    (item) => item.characterKey === encounter.characterKey
  );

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

  const selectRelativeCharacter = (direction: -1 | 1) => {
    const nextIndex =
      (characterIndex + direction + act.encounters.length) % act.encounters.length;
    onSelectCharacter(act.encounters[nextIndex].characterKey);
  };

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
      className="libretto fixed inset-y-0 right-0 z-30 flex w-full flex-col sm:w-[460px] lg:w-[490px]"
    >
      <div className="libretto__masthead">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onClose} className="letterpress-button">
            <span aria-hidden="true">←</span> Return to the stage
          </button>
          <span className="libretto__folio">{act.numeral} · {timeLabel}</span>
        </div>

        <div className="mt-3 flex items-center gap-3.5">
          <div className="cameo-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getCameoAvatarUrl(encounter.avatar)}
              alt={encounter.displayName}
              className="h-full w-full object-cover object-top"
            />
            <span aria-hidden="true" className="wax-seal">K</span>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="libretto__character">{encounter.displayName}</h2>
            <p className="libretto__place">{encounter.landmark}</p>
            <p className="libretto__role">{encounter.roleLabel}</p>
          </div>
          <div className="character-arrows" aria-label="Change character">
            <button
              type="button"
              onClick={() => selectRelativeCharacter(-1)}
              aria-label="Previous character"
              title="Previous character"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => selectRelativeCharacter(1)}
              aria-label="Next character"
              title="Next character"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <Playbill sceneId={encounter.sceneId} onSelectAct={onSelectAct} compact />

      <div className="cameo-strip" aria-label={`Characters in ${act.numeral}`}>
        {act.encounters.map((item) => {
          const isActive = item.characterKey === encounter.characterKey;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "true" : undefined}
              aria-label={`Speak with ${item.displayName}`}
              title={item.displayName}
              onClick={() => onSelectCharacter(item.characterKey)}
              className={`cameo-strip__item ${isActive ? "cameo-strip__item--active" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={getCameoAvatarUrl(item.avatar)} alt="" />
              <span>{item.displayName}</span>
            </button>
          );
        })}
      </div>

      <div ref={scrollRef} className="theatre-scroll libretto__conversation">
        {sceneSetup && <div className="scene-setup">{sceneSetup}</div>}

        {messages.length === 0 && (
          <div className="mt-5 space-y-3">
            <p className="libretto__section-label">Suggested cues</p>
            {encounter.openers.map((opener, index) => (
              <button
                key={opener}
                type="button"
                disabled={busy}
                onClick={() => handleOpenerClick(opener)}
                className="opener-cue"
              >
                <span className="opener-cue__number">{index + 1}.</span>
                <span>&ldquo;{opener}&rdquo;</span>
              </button>
            ))}
          </div>
        )}

        {messages.map((message) => {
          const isAssistant = message.role === "assistant";
          return (
            <div
              key={message.id}
              className={isAssistant ? "libretto-reply" : "visitor-reply"}
            >
              {message.content}
            </div>
          );
        })}

        {busy && lastIsUser && (
          <div className="libretto-reply libretto-reply--waiting">
            The strings stir…
          </div>
        )}

        {offlineFallbackUsed && (
          <p className="local-voice">
            Local stage voice — live AI backend offline
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="libretto__writing-desk">
        <label htmlFor="theatre-dialogue-input" className="sr-only">
          Speak to {encounter.displayName}
        </label>
        <input
          id="theatre-dialogue-input"
          ref={inputRef}
          type="text"
          value={input}
          onChange={handleInputChange}
          placeholder={`Speak to ${encounter.displayName}…`}
          className="writing-line"
        />
        <div className="writing-actions">
          <button type="button" onClick={handleClear} className="letterpress-button">
            Clear
          </button>
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="letterpress-button letterpress-button--send"
          >
            Send
          </button>
        </div>
      </form>
    </aside>
  );
}
