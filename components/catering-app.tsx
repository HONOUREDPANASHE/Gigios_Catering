"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Image from "next/image";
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
  const [chatOpen, setChatOpen] = useState(false);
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

  function openInteractiveMenu(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const target = document.getElementById("catering-menu");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className="bg-white text-[#231f20]">
      <CheckerStrip />
      <header className="flex items-center justify-between gap-4 bg-white px-4 py-4 sm:px-8">
        <Wordmark />
        <div className="flex items-center gap-4">
          <a className="text-sm font-semibold whitespace-nowrap text-[#231f20]" href={`tel:${restaurant.phoneTel}`}>
            {restaurant.phoneDisplay}
          </a>
          <Button type="button" className="bg-[#231f20] hover:bg-black" onClick={() => setInquiryOpen(true)}>
            Review{count > 0 ? ` (${count})` : ""}
          </Button>
        </div>
      </header>

      <section className="relative w-full overflow-hidden bg-[#231f20] aspect-[4/5] sm:aspect-[16/9] lg:aspect-[3/1]">
        <Image
          src="/gigios-storefront.jpg"
          alt="Gigio's Pizzeria storefront in Evanston: the chef sign on the brick facade above a black awning."
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_32%] max-lg:object-[center_18%]"
        />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/45 via-black/15 to-transparent" />
        <div className="relative flex h-full flex-col items-center justify-end px-4 pb-16 text-center sm:pb-14 lg:justify-center lg:pb-0 lg:pt-16">
          <h1 className="font-[family-name:var(--font-display)] text-[2.6rem] leading-none font-bold tracking-tight text-white uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] sm:text-6xl lg:text-7xl">
            Gigio&apos;s Catering
          </h1>
          <div className="mt-5 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
            <a
              href="#catering-menu"
              onClick={openInteractiveMenu}
              className="inline-flex h-[52px] items-center justify-center rounded-full bg-[#231f20] px-7 text-sm font-bold tracking-wide text-white uppercase ring-1 ring-white/80 hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              View Interactive Menu
            </a>
            <a
              href="/gigios-catering-menu.pdf"
              target="_blank"
              rel="noreferrer"
              aria-label="View PDF menu, opens the catering menu PDF in a new tab"
              className="inline-flex h-[52px] items-center justify-center rounded-full border border-[#231f20] bg-white px-7 text-sm font-bold tracking-wide text-[#231f20] uppercase hover:bg-[#f6f4f2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              View PDF Menu
            </a>
          </div>
        </div>
      </section>

      <main className="mx-auto w-[92%] max-w-[1500px]">
        <MenuBrowser
          query={query}
          onQueryChange={setQuery}
          inquiry={lines}
          onAdd={(line) => mergeLines([line])}
          onChangeQuantity={changeQuantity}
          onAsk={askAbout}
          askingDisabled={chat.sending}
        />
      </main>

      {chatOpen && (
        <div className="fixed inset-0 z-40 flex bg-white min-[960px]:inset-auto min-[960px]:right-5 min-[960px]:bottom-5 min-[960px]:h-[min(600px,calc(100dvh-40px))] min-[960px]:w-[380px] min-[960px]:bg-transparent">
          <div data-chat-frame className="h-full w-full">
            <ChatPanel
              messages={chat.messages}
              streaming={chat.streaming}
              sending={chat.sending}
              error={chat.error}
              audience={chat.audience}
              voiceToggle={chat.config?.voiceToggle ?? false}
              onSubmit={(text) => void chat.submit(text)}
              onRetry={chat.retry}
              onNew={chat.reset}
              onClose={() => setChatOpen(false)}
              onAudience={chat.chooseAudience}
            />
          </div>
        </div>
      )}
      {!chatOpen && (
        <button
          type="button"
          className="fixed right-4 bottom-4 z-30 rounded-full bg-[#e8292c] px-4 py-3 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(0,0,0,0.2)] min-[700px]:right-5 min-[700px]:bottom-5 min-[700px]:px-5 min-[700px]:py-3.5 min-[700px]:text-[15px]"
          aria-label="Plan your catering order"
          onClick={() => setChatOpen(true)}
        >
          <span className="min-[700px]:hidden">Chat</span>
          <span className="hidden min-[700px]:inline">Plan your catering order</span>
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
