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
  const [chatOpen, setChatOpen] = useState<boolean | null>(null);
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
    setChatOpen(true);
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
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-background px-4 py-3 sm:px-6">
        <Wordmark />
        <div className="flex items-center gap-3">
          <a className="text-sm font-semibold text-rosso-deep underline" href={`tel:${restaurant.phoneTel}`}>
            {restaurant.phoneDisplay}
          </a>
          <Button type="button" onClick={() => setInquiryOpen(true)}>
            Review{count > 0 ? ` (${count})` : ""}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <div id="menu-scroller" className="h-full min-w-0 flex-1 overflow-y-auto pb-24">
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
        <aside
          className={
            chatOpen === false
              ? "hidden"
              : chatOpen === true
                ? "fixed inset-0 z-40 flex bg-background min-[960px]:static min-[960px]:z-auto min-[960px]:w-[420px] min-[960px]:shrink-0 min-[960px]:items-end min-[960px]:justify-center min-[960px]:bg-transparent min-[960px]:p-5"
                : "fixed inset-0 z-40 hidden bg-background min-[960px]:static min-[960px]:z-auto min-[960px]:flex min-[960px]:w-[420px] min-[960px]:shrink-0 min-[960px]:items-end min-[960px]:justify-center min-[960px]:bg-transparent min-[960px]:p-5"
          }
        >
          <div
            data-chat-frame
            className="h-full w-full min-[960px]:h-[min(600px,calc(var(--app-height)-40px))] min-[960px]:w-[380px]"
          >
            <ChatPanel
              messages={chat.messages}
              streaming={chat.streaming}
              sending={chat.sending}
              error={chat.error}
              audience={chat.audience}
              voiceToggle={chat.config?.voiceToggle ?? false}
              onSubmit={send}
              onRetry={chat.retry}
              onNew={chat.reset}
              onClose={() => setChatOpen(false)}
              onAudience={chat.chooseAudience}
            />
          </div>
        </aside>
      </div>
      {chatOpen !== true && (
        <button
          type="button"
          className={`fixed right-5 bottom-5 z-30 rounded-full bg-[#e8292c] px-5 py-3.5 text-[15px] font-semibold text-white shadow-[0_6px_20px_rgba(0,0,0,0.2)] ${chatOpen === null ? "min-[960px]:hidden" : ""}`}
          onClick={() => setChatOpen(true)}
        >
          Plan your catering order
        </button>
      )}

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
