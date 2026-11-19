"use client";

import { useEffect, useRef } from "react";
import type { Audience, ChatTurn } from "@/components/use-gigios-chat";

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
      <div className="max-w-[88%] self-end rounded-[14px] rounded-br bg-[#e8292c] px-3 py-2.5 whitespace-pre-wrap text-white">
        {text}
      </div>
    );
  }
  return (
    <div
      className={
        role === "error"
          ? "max-w-[88%] self-start rounded-2xl rounded-bl-sm bg-[#fdecea] px-3 py-2.5 text-[#8a1c13]"
          : "chat-md max-w-[88%] self-start rounded-[14px] rounded-bl bg-[#f6f1ec] px-3 py-2.5"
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
  onSubmit,
  onRetry,
  onNew,
  onClose,
  onAudience,
}: {
  messages: ChatTurn[];
  streaming: string;
  sending: boolean;
  error: string | null;
  audience: Audience;
  voiceToggle: boolean;
  onSubmit: (text: string) => void;
  onRetry: () => void;
  onNew: () => void;
  onClose: () => void;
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
    <section
      data-chat-panel
      role="dialog"
      aria-label="Gigio's catering assistant"
      className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-[#e6ded6] bg-white text-[15px] leading-snug text-[#1f1a17] shadow-[0_12px_40px_rgba(0,0,0,0.25)] max-[959px]:rounded-none"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <header className="flex items-center justify-between gap-2 bg-[#e8292c] px-3.5 py-3 text-white">
        <div>
          <strong className="block text-base">Gigio&apos;s Catering</strong>
          <small className="block text-xs text-white/90">{voice.subtitle}</small>
        </div>
        <div className="flex items-center">
          <button
            type="button"
            className="rounded-md px-2 py-1.5 text-[13px] hover:bg-white/15 disabled:opacity-50"
            onClick={onNew}
            disabled={sending || messages.length === 0}
          >
            New chat
          </button>
          <button type="button" className="rounded-md px-2 py-1.5 text-[13px] hover:bg-white/15" aria-label="Close chat" onClick={onClose}>
            ✕
          </button>
        </div>
      </header>
      {voiceToggle && (
        <div className="flex items-center gap-2 border-b border-[#e6ded6] bg-[#f6f1ec] px-3.5 py-2 text-xs text-[#6b625c]">
          <span>Testing voice:</span>
          <div role="radiogroup" aria-label="Who the assistant talks to" className="flex overflow-hidden rounded-full border border-[#e6ded6]">
            {(["staff", "customer"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={audience === option}
                className={
                  audience === option
                    ? "min-h-11 bg-[#e8292c] px-3 text-xs text-white capitalize"
                    : "min-h-11 bg-white px-3 text-xs capitalize"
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
        className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 py-3.5"
        onScroll={() => {
          const el = scrollerRef.current;
          if (!el) return;
          stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        <Bubble role="assistant" text={voice.greeting} />
        {messages.length === 0 && !sending && (
          <div className="flex flex-wrap gap-2" aria-label="Suggested questions">
            {voice.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="rounded-full border border-[#e6ded6] bg-white px-2.5 py-1.5 text-left text-[13px] transition-colors hover:border-[#e8292c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f6feb]"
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
            <button
              type="button"
              className="mt-2 min-h-11 rounded-[10px] bg-[#e8292c] px-3.5 text-sm font-semibold text-white disabled:opacity-50"
              onClick={onRetry}
              disabled={sending}
            >
              Try again
            </button>
          </div>
        )}
      </div>
      <form
        className="shrink-0 border-t border-[#e6ded6] bg-white px-2.5 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        onSubmit={(event) => {
          event.preventDefault();
          submitText(inputRef.current?.value ?? "");
        }}
      >
        <label htmlFor="chat-input" className="sr-only">
          Your message
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            maxLength={2000}
            placeholder={voice.placeholder}
            aria-label="Your message"
            className="max-h-[120px] min-h-11 w-full resize-none rounded-[10px] border border-[#e6ded6] bg-white px-2.5 py-2 text-[15px] leading-snug"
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
          <button
            type="submit"
            disabled={sending}
            className="min-h-11 rounded-[10px] bg-[#e8292c] px-3.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Send
          </button>
        </div>
        <p className="mt-1 text-center text-[11px] text-muted">
          AI assistant · estimates only · orders by phone or email
        </p>
      </form>
    </section>
  );
}
