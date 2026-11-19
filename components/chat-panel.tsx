"use client";

import { useEffect, useRef } from "react";
import type { Audience, ChatTurn } from "@/components/use-gigios-chat";
import { Button } from "@/components/ui/button";

const voices: Record<
  Audience,
  { subtitle: string; greeting: string; placeholder: string; suggestions: string[] }
> = {
  customer: {
    subtitle: "Ask what to order for your event",
    greeting:
      "Hi! I'm Gigio's catering assistant. Tell me about your event — how many people, what kind of event — and I'll help you figure out what to order.",
    placeholder: "e.g. Pizza for 25 people on Friday",
    suggestions: [
      "Pizza for 30 people at a work lunch",
      "What should we order for a study group of 12?",
      "Vegetarian options for a party",
      "Do you deliver to Skokie?",
    ],
  },
  staff: {
    subtitle: "Build catering orders and replies",
    greeting:
      "Happy to help. Tell me what the customer needs — headcount, budget, date — and I'll build the order and give you a line to send them.",
    placeholder: "e.g. Customer needs lunch for 25, $300 budget",
    suggestions: [
      "Customer has $250 for 30 people. What can they get?",
      "Salad for 20 people. What's the cheapest way?",
      "Guest has a tree nut allergy. Is the menu safe?",
      'Can they do half cheese, half pepperoni on an 18"?',
    ],
  },
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

function inline(value: string) {
  return escapeHtml(value).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

export function renderMarkdown(text: string) {
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    let match: RegExpMatchArray | null;
    if ((match = line.match(/^\s*[-*•]\s+(.*)/))) {
      if (list !== "ul") {
        closeList();
        out.push("<ul>");
        list = "ul";
      }
      out.push(`<li>${inline(match[1] ?? "")}</li>`);
    } else if ((match = line.match(/^\s*\d+[.)]\s+(.*)/))) {
      if (list !== "ol") {
        closeList();
        out.push("<ol>");
        list = "ol";
      }
      out.push(`<li>${inline(match[1] ?? "")}</li>`);
    } else if ((match = line.match(/^#{1,6}\s+(.*)/))) {
      closeList();
      out.push(`<h4>${inline(match[1] ?? "")}</h4>`);
    } else if (line.trim() === "") {
      closeList();
    } else {
      closeList();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  return out.join("");
}

function Bubble({
  role,
  text,
  copyButton = false,
}: {
  role: "user" | "assistant" | "error";
  text: string;
  copyButton?: boolean;
}) {
  if (role === "user") {
    return (
      <div className="max-w-[88%] self-end rounded-2xl rounded-br-sm bg-button px-3 py-2.5 whitespace-pre-wrap text-white">
        {text}
      </div>
    );
  }
  return (
    <div
      className={
        role === "error"
          ? "max-w-[88%] self-start rounded-2xl rounded-bl-sm bg-[#fdecea] px-3 py-2.5 text-[#8a1c13]"
          : "chat-md max-w-[88%] self-start rounded-2xl rounded-bl-sm bg-white px-3 py-2.5 shadow-sm"
      }
    >
      {role === "error" ? (
        text
      ) : (
        <div dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />
      )}
      {copyButton && (
        <button
          type="button"
          className="mt-1 text-xs text-muted underline"
          onClick={async (event) => {
            const button = event.currentTarget;
            try {
              await navigator.clipboard.writeText(text);
              button.textContent = "Copied";
            } catch {
              button.textContent = "Couldn't copy";
            }
          }}
        >
          Copy
        </button>
      )}
    </div>
  );
}

export function ChatPanel({
  messages,
  streaming,
  sending,
  error,
  audience,
  voiceToggle,
  groqConfigured,
  onSubmit,
  onRetry,
  onNew,
  onAudience,
}: {
  messages: ChatTurn[];
  streaming: string;
  sending: boolean;
  error: string | null;
  audience: Audience;
  voiceToggle: boolean;
  groqConfigured: boolean | null;
  onSubmit: (text: string) => void;
  onRetry: () => void;
  onNew: () => void;
  onAudience: (audience: Audience) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);
  const voice = voices[audience];

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !stickRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, streaming, sending, error]);

  function submitText(text: string) {
    if (!text.trim() || sending) return;
    stickRef.current = true;
    onSubmit(text);
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.style.height = "auto";
    }
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col overflow-hidden bg-[#fff4ee]">
      <div className="flex items-start justify-between gap-3 border-b border-line bg-button px-4 py-3 text-white">
        <div>
          <h2 className="font-display text-2xl tracking-wide uppercase italic">Gigio&apos;s Catering</h2>
          <p className="text-sm text-white/90">{voice.subtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="border-white/40 bg-transparent text-white hover:bg-white/15"
          onClick={onNew}
          disabled={sending || messages.length === 0}
        >
          New chat
        </Button>
      </div>
      {voiceToggle && (
        <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-2 text-xs text-muted">
          <span>Testing voice:</span>
          <div role="radiogroup" aria-label="Who the assistant talks to" className="flex overflow-hidden rounded-full border border-line">
            {(["staff", "customer"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={audience === option}
                className={
                  audience === option
                    ? "min-h-11 bg-button px-3 font-semibold text-white capitalize"
                    : "min-h-11 bg-white px-3 capitalize"
                }
                onClick={() => onAudience(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      )}
      <div
        ref={scrollerRef}
        className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-4"
        onScroll={() => {
          const el = scrollerRef.current;
          if (!el) return;
          stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {groqConfigured === false && (
          <p className="rounded-2xl border border-line bg-white px-3 py-2 text-sm">
            This assistant calls Groq on the server. Add <code>GROQ_API_KEY</code> to <code>.env.local</code> and
            restart. Create a key at https://console.groq.com/keys
          </p>
        )}
        <Bubble role="assistant" text={voice.greeting} />
        {messages.length === 0 && !sending && (
          <div className="flex flex-wrap gap-2" aria-label="Suggested questions">
            {voice.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="min-h-11 rounded-full border border-line bg-white px-3 text-left text-sm font-semibold hover:border-rosso"
                onClick={() => submitText(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        {messages.map((message, index) => (
          <Bubble
            key={`${message.role}-${index}`}
            role={message.role}
            text={message.content}
            copyButton={message.role === "assistant"}
          />
        ))}
        {sending && (
          <Bubble role="assistant" text={streaming || "Thinking…"} />
        )}
        {error && (
          <div className="max-w-[88%] self-start rounded-2xl bg-[#fdecea] px-3 py-2.5 text-[#8a1c13]">
            <p>{error}</p>
            <Button type="button" className="mt-2" onClick={onRetry} disabled={sending}>
              Try again
            </Button>
          </div>
        )}
      </div>
      <form
        className="shrink-0 border-t border-line bg-[#fff4ee] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onSubmit={(event) => {
          event.preventDefault();
          submitText(inputRef.current?.value ?? "");
        }}
      >
        <label htmlFor="chat-input" className="text-sm font-semibold">
          Message the catering assistant
        </label>
        <div className="mt-1 flex items-end gap-2">
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={2}
            maxLength={2000}
            placeholder={voice.placeholder}
            aria-label="Your message"
            className="min-h-11 w-full resize-none rounded-2xl border border-line bg-white px-3 py-2 text-base"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submitText(inputRef.current?.value ?? "");
              }
            }}
            onInput={(event) => {
              const field = event.currentTarget;
              field.style.height = "auto";
              field.style.height = `${field.scrollHeight}px`;
            }}
          />
          <Button type="submit" disabled={sending}>
            Send
          </Button>
        </div>
        <p className="mt-1 text-center text-[11px] text-muted">
          AI assistant · estimates only · orders by phone or email
        </p>
      </form>
    </div>
  );
}
