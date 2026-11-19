"use client";

import { useEffect, useState } from "react";
import type { MenuItem } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { askAboutItemMessage } from "@/lib/ask-item";
import type { InquiryLine } from "@/lib/inquiry";
import { Button } from "@/components/ui/button";
import { ChatPanel } from "@/components/chat-panel";
import { useGigiosChat } from "@/components/use-gigios-chat";
import { InquiryDialog } from "@/components/inquiry-dialog";
import { MenuBrowser } from "@/components/menu-browser";
import { CheckerStrip, Wordmark } from "@/components/wordmark";

function lineKey(line: Pick<InquiryLine, "itemId" | "variantId" | "addonId">) {
  return `${line.itemId}:${line.variantId}:${line.addonId ?? ""}`;
}

export function CateringApp() {
  const [tab, setTab] = useState<"menu" | "chat">("menu");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<InquiryLine[]>([]);
  const chat = useGigiosChat();
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [groupSize, setGroupSize] = useState("");
  const [budget, setBudget] = useState("");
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

  function send(text: string) {
    setTab("chat");
    void chat.submit(text);
  }

  function askAbout(item: MenuItem) {
    send(askAboutItemMessage(item, lines));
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
              highlightedId={null}
              highlightTick={0}
              askingDisabled={chat.sending}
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
            messages={chat.messages}
            streaming={chat.streaming}
            sending={chat.sending}
            error={chat.error}
            audience={chat.audience}
            voiceToggle={chat.config?.voiceToggle ?? false}
            groqConfigured={chat.config ? chat.config.groqConfigured : null}
            onSubmit={send}
            onRetry={chat.retry}
            onNew={chat.reset}
            onAudience={chat.chooseAudience}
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
        onGroupSize={setGroupSize}
        onBudget={setBudget}
        occasion={occasion}
        onOccasion={setOccasion}
        notes={notes}
        onNotes={setNotes}
      />
    </div>
  );
}
