"use client";

import { useChat } from "ai/react";
import { useEffect, useRef } from "react";
import { CharacterPromptData } from "@/app/api/chat/prompts";
import characterPrompts from "@/public/characterPrompts.json";
import type { TownPerson } from "./people";
import s from "./town.module.css";

const prompts: CharacterPromptData = characterPrompts;

// One conversation with one townsperson, through the same /api/chat route
// (and the same scene + character prompts) as the original chat box.
export default function ChatPanel({
  person,
  onClose,
}: {
  person: TownPerson;
  onClose: () => void;
}) {
  const { messages, input, setInput, handleInputChange, handleSubmit, append, isLoading, error } =
    useChat({
      id: person.id,
      streamProtocol: "text",
      body: { scene: person.scene, character: person.character },
    });

  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages, isLoading]);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const starter = prompts[person.scene]?.[person.character]?.user;
  const waiting = isLoading && messages[messages.length - 1]?.role === "user";

  const ask = (text: string) => {
    if (isLoading) return;
    setInput("");
    append({ role: "user", content: text });
  };

  return (
    <>
      <div className={s.chHead}>
        <div
          className={s.face}
          style={{ backgroundImage: `url(/static/avatars-small/${person.avatar}.webp)` }}
          aria-hidden
        />
        <div>
          <b>{person.name}</b>
          <span>{person.where}</span>
        </div>
        <button className={`${s.iconBtn} ${s.close}`} onClick={onClose} aria-label="Close conversation">
          ×
        </button>
      </div>

      <div className={s.log} ref={logRef} aria-live="polite">
        {starter && <div className={s.dir}>{starter}</div>}
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className={s.me}>
              {m.content}
            </div>
          ) : (
            <div key={m.id} className={s.say}>
              {m.content}
            </div>
          ),
        )}
        {waiting && (
          <div className={s.dots} aria-label={`${person.label} is thinking`}>
            <span />
            <span />
            <span />
          </div>
        )}
        {error && (
          <div className={s.note}>
            {person.label} didn’t answer. The chat service may be down or out of budget. Try again in a moment.
          </div>
        )}
      </div>

      <div className={s.chFoot}>
        {messages.length === 0 && (
          <div className={s.sugs}>
            {person.suggestions.map((q) => (
              <button key={q} type="button" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        <form className={s.form} onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            className={s.input}
            value={input}
            onChange={handleInputChange}
            placeholder="Say something…"
            aria-label="Your message"
            autoComplete="off"
          />
          <button className={s.send} disabled={isLoading || !input.trim()} aria-label="Send">
            ↑
          </button>
        </form>
      </div>
    </>
  );
}
