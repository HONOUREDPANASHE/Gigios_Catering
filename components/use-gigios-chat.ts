"use client";

import { useEffect, useRef, useState } from "react";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type Audience = "staff" | "customer";

type ChatConfig = {
  audience: Audience;
  voiceToggle: boolean;
  groqConfigured: boolean;
};

const audienceKey = "gigios-chat-audience";

function customerFacingError(message: string) {
  if (/groq|api[_ ]?key|\.env|console\.groq/i.test(message)) {
    return "The assistant is unavailable right now. Please try again in a minute.";
  }
  return message;
}

export function useGigiosChat() {
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [streaming, setStreaming] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedText, setFailedText] = useState<string | null>(null);
  const [config, setConfig] = useState<ChatConfig | null>(null);
  const [audience, setAudience] = useState<Audience>("customer");
  const sendingRef = useRef(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/config")
      .then((response) => response.json())
      .then((data: ChatConfig) => {
        if (cancelled) return;
        setConfig(data);
        let next = data.audience;
        if (data.voiceToggle) {
          try {
            const saved = sessionStorage.getItem(audienceKey);
            if (saved === "staff" || saved === "customer") next = saved;
          } catch {
            /* storage unavailable */
          }
        }
        setAudience(next);
      })
      .catch(() => {
        if (!cancelled) {
          setConfig({ audience: "customer", voiceToggle: false, groqConfigured: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function persist(next: ChatTurn[]) {
    messagesRef.current = next;
    setMessages(next);
  }

  async function submit(raw: string) {
    const text = raw.trim();
    if (!text || sendingRef.current) return;
    sendingRef.current = true;
    const history = [...messagesRef.current, { role: "user" as const, content: text }];
    messagesRef.current = history;
    setMessages(history);
    setSending(true);
    setError(null);
    setFailedText(null);
    setStreaming("");

    let reply = "";
    let streamError = "";
    try {
      const payload: { messages: ChatTurn[]; audience?: Audience } = { messages: history };
      if (config?.voiceToggle) payload.audience = audience;
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Something went wrong. Please try again.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf("\n\n")) !== -1) {
          const chunk = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          if (!chunk.startsWith("data: ")) continue;
          let event: { type?: string; text?: string; message?: string };
          try {
            event = JSON.parse(chunk.slice(6)) as { type?: string; text?: string; message?: string };
          } catch {
            continue;
          }
          if (event.type === "text" && event.text) {
            reply += event.text;
            setStreaming(reply);
          } else if (event.type === "error" && event.message) {
            streamError = event.message;
          }
        }
      }
    } catch (err) {
      streamError = err instanceof Error ? err.message : "Couldn't reach the assistant. Please try again.";
    }

    if (reply && !streamError) {
      const next = [...history, { role: "assistant" as const, content: reply }];
      messagesRef.current = next;
      setMessages(next);
      persist(next);
      setStreaming("");
      setError(null);
      setFailedText(null);
    } else {
      const kept = history.slice(0, -1);
      messagesRef.current = kept;
      setMessages(kept);
      persist(kept);
      setStreaming("");
      setError(customerFacingError(streamError || "No response. Please try again."));
      setFailedText(text);
    }
    sendingRef.current = false;
    setSending(false);
  }

  function retry() {
    if (!failedText) return;
    void submit(failedText);
  }

  function reset() {
    if (sendingRef.current) return;
    messagesRef.current = [];
    setMessages([]);
    setStreaming("");
    setError(null);
    setFailedText(null);
    persist([]);
  }

  function chooseAudience(next: Audience) {
    if (sendingRef.current || next === audience) return;
    setAudience(next);
    try {
      sessionStorage.setItem(audienceKey, next);
    } catch {
      /* storage unavailable */
    }
    reset();
  }

  return {
    messages,
    streaming,
    sending,
    error,
    failedText,
    config,
    audience,
    submit,
    retry,
    reset,
    chooseAudience,
  };
}
