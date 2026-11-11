"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { starterSuggestions } from "@/lib/compose";
import type { Facts } from "@/lib/facts";
import { formatMoney } from "@/lib/money";
import { getItem, priceLabel } from "@/lib/menu";
import type { Plan, PlanLine } from "@/lib/planner";
import { Button } from "@/components/ui/button";
import { PlanCard } from "@/components/plan-card";

export type UiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggestions?: string[];
  highlightItemIds?: string[];
  plan?: Plan | null;
};

function paragraphs(content: string) {
  return content
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function ChatPanel({
  messages,
  mode,
  sending,
  error,
  remembered,
  onSend,
  onRetry,
  onNew,
  onLocate,
  onReviewPlan,
}: {
  messages: UiMessage[];
  mode: "demo" | "live" | "unknown";
  sending: boolean;
  error: string | null;
  remembered: Facts;
  onSend: (text: string) => void;
  onRetry: () => void;
  onNew: () => void;
  onLocate: (itemId: string) => void;
  onReviewPlan: (plan: Plan, lines: Plan["lines"]) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const suggestions =
    messages.length === 0
      ? starterSuggestions()
      : (messages.findLast((message) => message.role === "assistant")?.suggestions ?? []);
  const latestAssistant = [...messages].reverse().find((message) => message.role === "assistant");
  const latestPlan = [...messages].reverse().find((message) => message.plan)?.plan ?? null;
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlanLine[]>([]);
  if (latestPlan && latestPlan.id !== draftId) {
    setDraftId(latestPlan.id);
    setDraft(latestPlan.lines);
  }
  const draftSubtotal = useMemo(
    () => draft.reduce((sum, line) => sum + line.lineTotalCents, 0),
    [draft],
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const frame = requestAnimationFrame(() => {
      const cards = el.querySelectorAll<HTMLElement>("[data-plan-card]");
      const card = cards[cards.length - 1];
      const last = messages.at(-1);
      if (last?.role === "assistant" && last.plan && card) {
        const top = card.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 8;
        el.scrollTop = Math.max(0, top);
        stickRef.current = false;
        return;
      }
      if (!stickRef.current) return;
      el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, sending, error]);

  function submitText(text: string) {
    if (!text.trim() || sending) return;
    stickRef.current = true;
    onSend(text);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col overflow-hidden bg-[#fff4ee]">
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-rosso uppercase italic">
            Catering assistant
          </h2>
          <p className="text-sm text-muted">
            {mode === "live"
              ? "Live assistant. Prices on the cards come from the menu."
              : mode === "demo"
                ? "Demo mode. Answers come from the menu, not a live AI model."
                : "Checking the assistant…"}
          </p>
          {(remembered.groupSize || remembered.budgetCents != null) && (
            <p className="mt-1 text-sm font-semibold">
              Noted
              {remembered.groupSize ? `: ${remembered.groupSize} people` : ""}
              {remembered.budgetCents != null
                ? `${remembered.groupSize ? " · " : ": "}budget ${formatMoney(remembered.budgetCents)}`
                : ""}
            </p>
          )}
        </div>
        <Button type="button" variant="outline" onClick={onNew} disabled={sending || messages.length === 0}>
          New conversation
        </Button>
      </div>

      <div
        ref={scrollerRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
        onScroll={() => {
          const el = scrollerRef.current;
          if (!el) return;
          stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        <div className="max-w-none space-y-3">
          <div className="mr-6 rounded-2xl rounded-tl-sm bg-white px-3 py-3 text-[0.98rem] leading-6 shadow-sm">
            Hi! I’m Gigio’s catering assistant. I can help you explore the menu, compare options, and plan an order for your group. What are you planning?
          </div>
          {messages.map((message) => (
            <div key={message.id} className={message.role === "user" ? "ml-8" : "mr-6"}>
              <div
                className={
                  message.role === "user"
                    ? "rounded-2xl rounded-tr-sm bg-button px-3 py-3 text-[0.98rem] leading-6 text-white"
                    : "rounded-2xl rounded-tl-sm bg-white px-3 py-3 text-[0.98rem] leading-6 shadow-sm"
                }
              >
                {paragraphs(message.content).map((paragraph, index) => (
                  <p key={`${message.id}-${index}`} className="mt-2 first:mt-0">
                    {paragraph}
                  </p>
                ))}
                {message.role === "assistant" &&
                  message.highlightItemIds &&
                  message.highlightItemIds.length > 0 &&
                  !message.plan && (
                    <ul className="mt-3 space-y-2">
                      {message.highlightItemIds.map((itemId) => {
                        let item: ReturnType<typeof getItem> | null = null;
                        try {
                          item = getItem(itemId);
                        } catch {
                          item = null;
                        }
                        if (!item) return null;
                        return (
                          <li
                            key={itemId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#fff8f4] px-3 py-2"
                          >
                            <span>
                              <span className="font-semibold">{item.name}</span>
                              <span className="mt-0.5 block text-sm text-muted">{priceLabel(item)}</span>
                            </span>
                            <button
                              type="button"
                              className="min-h-11 font-semibold text-rosso-deep underline"
                              onClick={() => onLocate(itemId)}
                            >
                              Show in menu
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                {message.plan && (
                  <PlanCard
                    plan={message.plan}
                    lines={message.plan.id === draftId ? draft : undefined}
                    onLinesChange={message.plan.id === draftId ? setDraft : undefined}
                    onLocate={onLocate}
                    onReview={(lines) => onReviewPlan(message.plan as Plan, lines)}
                  />
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="mr-6 rounded-2xl bg-white px-3 py-3 text-sm text-muted shadow-sm" role="status">
              Gigio’s assistant is writing a reply…
            </div>
          )}
        </div>
        <div className="sr-only" aria-live="polite">
          {latestAssistant?.content ?? ""}
        </div>
      </div>

      <div className="shrink-0 border-t border-line bg-[#fff4ee] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {latestPlan && (
          <Button
            type="button"
            className="mb-2 w-full"
            disabled={draft.length === 0}
            onClick={() => onReviewPlan(latestPlan, draft)}
          >
            Review this plan · {formatMoney(draftSubtotal)}
          </Button>
        )}
        {error && (
          <div role="alert" className="mb-3 rounded-2xl border border-rosso bg-white px-3 py-3">
            <p>{error}</p>
            <Button type="button" className="mt-2" onClick={onRetry} disabled={sending}>
              Try again
            </Button>
          </div>
        )}
        {suggestions.length > 0 && (
          <div className="mb-2 flex gap-2 overflow-x-auto pb-1" aria-label="Suggested questions">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={sending}
                onClick={() => submitText(suggestion)}
                className="min-h-11 shrink-0 rounded-full border border-line bg-white px-3 text-left text-sm font-semibold hover:border-rosso disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        <form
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
              maxLength={1500}
              required
              placeholder="Ask about a tray, a group size, or a budget"
              className="min-h-11 w-full resize-none rounded-2xl border border-line bg-white px-3 py-2 text-base"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submitText(inputRef.current?.value ?? "");
                }
              }}
            />
            <Button type="submit" disabled={sending}>
              Send
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted">Enter to send. Shift+Enter for a new line.</p>
        </form>
      </div>
    </div>
  );
}
