"use client";

import { useId, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, FormEvent } from "react";

// Chat state for /api/chat, which streams the reply as plain text.

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
  error?: Error;
}

interface UseTextChatOptions {
  // Chats with the same id share their state, and keep it after unmounting.
  id?: string;
  // Extra fields sent with every request, next to `messages`.
  body?: Record<string, unknown>;
  onFinish?: () => void;
  onError?: (error: Error) => void;
}

const EMPTY_STATE: ChatState = { messages: [], isLoading: false };
const chats = new Map<string, ChatState>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getChat(id: string) {
  return chats.get(id) ?? EMPTY_STATE;
}

function updateChat(id: string, changes: Partial<ChatState>) {
  chats.set(id, { ...getChat(id), ...changes });
  listeners.forEach((listener) => listener());
}

async function streamReply(
  messages: ChatMessage[],
  body: Record<string, unknown> | undefined,
  onText: (text: string) => void
) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: messages.map(({ role, content }) => ({ role, content })),
      ...body,
    }),
  });
  if (!response.ok || !response.body) {
    throw new Error(`Chat request failed (HTTP ${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
}

export function useTextChat({ id, body, onFinish, onError }: UseTextChatOptions = {}) {
  const fallbackId = useId();
  const chatId = id ?? fallbackId;
  const { messages, isLoading, error } = useSyncExternalStore(
    subscribe,
    () => getChat(chatId),
    () => EMPTY_STATE
  );
  const [input, setInput] = useState("");

  const setMessages = (
    next: ChatMessage[] | ((current: ChatMessage[]) => ChatMessage[])
  ) => {
    updateChat(chatId, {
      messages: typeof next === "function" ? next(getChat(chatId).messages) : next,
    });
  };

  const append = async (message: Pick<ChatMessage, "role" | "content">) => {
    const previous = getChat(chatId).messages;
    const request = [...previous, { ...message, id: crypto.randomUUID() }];
    const replyId = crypto.randomUUID();
    let replyStarted = false;

    updateChat(chatId, { messages: request, isLoading: true, error: undefined });
    try {
      await streamReply(request, body, (text) => {
        replyStarted = true;
        updateChat(chatId, {
          messages: [...request, { id: replyId, role: "assistant", content: text }],
        });
      });
      onFinish?.();
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      // Nothing came back: take the unanswered question out again.
      if (!replyStarted) updateChat(chatId, { messages: previous });
      onError?.(error);
      updateChat(chatId, { error });
    } finally {
      updateChat(chatId, { isLoading: false });
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setInput(event.target.value);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input) return;
    void append({ role: "user", content: input });
    setInput("");
  };

  return {
    messages,
    input,
    isLoading,
    error,
    append,
    setMessages,
    handleInputChange,
    handleSubmit,
  };
}
