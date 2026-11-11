"use client";

import { useEffect, useState } from "react";
import type { MenuItem } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import type { Facts } from "@/lib/facts";
import type { InquiryLine } from "@/lib/inquiry";
import type { Plan, PlanLine } from "@/lib/planner";
import { Button } from "@/components/ui/button";
import { ChatPanel, type UiMessage } from "@/components/chat-panel";
import { InquiryDialog } from "@/components/inquiry-dialog";
import { MenuBrowser } from "@/components/menu-browser";
import { CheckerStrip, Wordmark } from "@/components/wordmark";

type AssistantMode = "demo" | "live" | "unknown";

function lineKey(line: Pick<InquiryLine, "itemId" | "variantId" | "addonId">) {
  return `${line.itemId}:${line.variantId}:${line.addonId ?? ""}`;
}

export function CateringApp() {
  const [tab, setTab] = useState<"menu" | "chat">("menu");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<InquiryLine[]>([]);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [mode, setMode] = useState<AssistantMode>("unknown");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remembered, setRemembered] = useState<Facts>({ groupSize: null, budgetCents: null });
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [highlightTick, setHighlightTick] = useState(0);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [groupSize, setGroupSize] = useState("");
  const [budget, setBudget] = useState("");
  const [groupDirty, setGroupDirty] = useState(false);
  const [budgetDirty, setBudgetDirty] = useState(false);
  const [occasion, setOccasion] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const apply = () => {
      const height = window.visualViewport?.height ?? window.innerHeight;
      document.documentElement.style.setProperty("--app-height", `${Math.round(height)}px`);
    };
    apply();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", apply);
    viewport?.addEventListener("scroll", apply);
    window.addEventListener("resize", apply);
    return () => {
      viewport?.removeEventListener("resize", apply);
      viewport?.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat")
      .then((response) => response.json())
      .then((data: { mode?: AssistantMode }) => {
        if (!cancelled && (data.mode === "demo" || data.mode === "live")) setMode(data.mode);
      })
      .catch(() => {
        if (!cancelled) setMode("demo");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function mergeLines(additions: InquiryLine[]) {
    setLines((current) => {
      const next = [...current];
      for (const addition of additions) {
        const index = next.findIndex((line) => lineKey(line) === lineKey(addition));
        if (index >= 0) {
          const existing = next[index];
          if (!existing) continue;
          next[index] = {
            ...existing,
            quantity: Math.min(99, existing.quantity + addition.quantity),
          };
        } else {
          next.push(addition);
        }
      }
      return next;
    });
  }

  function changeQuantity(target: InquiryLine, quantity: number) {
    setLines((current) =>
      current
        .map((line) => (lineKey(line) === lineKey(target) ? { ...line, quantity } : line))
        .filter((line) => line.quantity > 0),
    );
  }

  function applyRemembered(next: Facts) {
    setRemembered(next);
    if (!groupDirty && next.groupSize) setGroupSize(String(next.groupSize));
    if (!budgetDirty && next.budgetCents != null) {
      setBudget((next.budgetCents / 100).toFixed(2).replace(/\.00$/, ""));
    }
  }

  async function requestReply(history: UiMessage[]) {
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        mode?: AssistantMode;
        remembered?: Facts;
        message?: {
          content: string;
          suggestions: string[];
          highlightItemIds: string[];
          plan: Plan | null;
        };
      };
      if (!response.ok || !data.message) {
        setError(data.error || "The assistant didn’t respond. Please try again.");
        return;
      }
      if (data.mode === "demo" || data.mode === "live") setMode(data.mode);
      if (data.remembered) applyRemembered(data.remembered);
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.message?.content ?? "",
          suggestions: data.message?.suggestions ?? [],
          highlightItemIds: data.message?.highlightItemIds ?? [],
          plan: data.message?.plan ?? null,
        },
      ]);
    } catch {
      setError("The assistant didn’t respond. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  function send(text: string) {
    const content = text.trim();
    if (!content || sending) return;
    const history: UiMessage[] = [
      ...messages,
      { id: crypto.randomUUID(), role: "user", content },
    ];
    setMessages(history);
    setTab("chat");
    void requestReply(history);
  }

  function retry() {
    if (sending || messages.at(-1)?.role !== "user") return;
    void requestReply(messages);
  }

  function askAbout(item: MenuItem) {
    send(`Tell me about ${item.name} on the catering menu.`);
  }

  function locate(itemId: string) {
    setQuery("");
    setTab("menu");
    setHighlightedId(itemId);
    setHighlightTick((tick) => tick + 1);
  }

  function reviewPlan(plan: Plan, edited: PlanLine[]) {
    const originalKeys = new Set(
      plan.lines.map((line) => `${line.itemId}:${line.variantId}:${line.addonId ?? ""}`),
    );
    const nextLines: InquiryLine[] = edited
      .filter((line) => line.quantity > 0)
      .map((line) => ({
        itemId: line.itemId,
        variantId: line.variantId,
        addonId: line.addonId,
        quantity: line.quantity,
      }));
    setLines((current) => {
      const kept = current.filter(
        (line) => !originalKeys.has(`${line.itemId}:${line.variantId}:${line.addonId ?? ""}`),
      );
      return [...kept, ...nextLines];
    });
    setTab("chat");
    setInquiryOpen(true);
  }

  const count = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <div
      className="flex flex-col overflow-hidden bg-background"
      style={{ height: "var(--app-height, 100dvh)" }}
    >
      <CheckerStrip />
      <header className="shrink-0 border-b border-line px-4 py-2 sm:px-6 sm:py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              className={tab === "chat" ? "lg:hidden" : "hidden"}
              onClick={() => setInquiryOpen(true)}
            >
              Review{count > 0 ? ` (${count})` : ""}
            </Button>
            <div className="text-right">
              <p className="font-display text-xl tracking-[0.14em] text-rosso uppercase">
                Catering & events
              </p>
              <a className="text-sm font-semibold text-rosso-deep underline" href={`tel:${restaurant.phoneTel}`}>
                {restaurant.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
        <div className={`mt-3 flex flex-wrap items-end justify-between gap-3 ${tab === "chat" ? "hidden lg:flex" : ""}`}>
          <div className="max-w-3xl">
            <h1 className="font-display text-[1.7rem] leading-none tracking-wide text-ink uppercase italic sm:text-4xl">
              Pizza for your whole crew.
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-muted sm:mt-2 sm:text-base sm:leading-6">
              Browse the menu or ask the assistant to plan an order. Copy a summary to the restaurant. This page does not place an order.
            </p>
          </div>
          <Button type="button" variant="default" onClick={() => setInquiryOpen(true)}>
            Review catering inquiry{count > 0 ? ` (${count})` : ""}
          </Button>
        </div>
      </header>

      <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-line px-4 py-2 lg:hidden" role="tablist" aria-label="Choose menu or assistant">
        <button
          type="button"
          role="tab"
          id="tab-menu"
          aria-selected={tab === "menu"}
          aria-controls="panel-menu"
          className={
            tab === "menu"
              ? "min-h-11 rounded-full bg-button font-semibold text-white"
              : "min-h-11 rounded-full border border-line bg-white font-semibold"
          }
          onClick={() => setTab("menu")}
        >
          Menu
        </button>
        <button
          type="button"
          role="tab"
          id="tab-chat"
          aria-selected={tab === "chat"}
          aria-controls="panel-chat"
          className={
            tab === "chat"
              ? "min-h-11 rounded-full bg-button font-semibold text-white"
              : "min-h-11 rounded-full border border-line bg-white font-semibold"
          }
          onClick={() => setTab("chat")}
        >
          Ask the assistant
        </button>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div
          id="panel-menu"
          role="tabpanel"
          aria-labelledby="tab-menu"
          className={tab === "menu" ? "h-full min-h-0" : "hidden h-full min-h-0 lg:block"}
        >
          <div id="menu-scroller" className="h-full overflow-y-auto">
            <MenuBrowser
              query={query}
              onQueryChange={setQuery}
              inquiry={lines}
              onAdd={(line) => mergeLines([line])}
              onChangeQuantity={changeQuantity}
              onAsk={askAbout}
              highlightedId={highlightedId}
              highlightTick={highlightTick}
              askingDisabled={sending}
            />
          </div>
        </div>
        <div
          id="panel-chat"
          role="tabpanel"
          aria-labelledby="tab-chat"
          className={
            tab === "chat"
              ? "flex h-full min-h-0 flex-col overflow-hidden border-line lg:border-l"
              : "hidden h-full min-h-0 overflow-hidden border-line lg:flex lg:flex-col lg:border-l"
          }
        >
          <ChatPanel
            messages={messages}
            mode={mode}
            sending={sending}
            error={error}
            remembered={remembered}
            onSend={send}
            onRetry={retry}
            onNew={() => {
              setMessages([]);
              setError(null);
              setRemembered({ groupSize: null, budgetCents: null });
            }}
            onLocate={locate}
            onReviewPlan={reviewPlan}
          />
        </div>
      </div>

      <InquiryDialog
        open={inquiryOpen}
        onOpenChange={setInquiryOpen}
        lines={lines}
        onChangeQuantity={changeQuantity}
        groupSize={groupSize}
        budget={budget}
        onGroupSize={(value) => {
          setGroupDirty(true);
          setGroupSize(value);
        }}
        onBudget={(value) => {
          setBudgetDirty(true);
          setBudget(value);
        }}
        occasion={occasion}
        onOccasion={setOccasion}
        notes={notes}
        onNotes={setNotes}
      />
    </div>
  );
}
