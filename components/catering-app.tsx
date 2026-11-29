"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import type { MenuItem } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { askAboutItemMessage } from "@/lib/ask-item";
import { inquirySubtotalCents, lineKey, type DeliveryDetails, type InquiryLine } from "@/lib/inquiry";
import { formatMoney } from "@/lib/money";
import { ChatPanel } from "@/components/chat-panel";
import { useGigiosChat } from "@/components/use-gigios-chat";
import { InquiryDialog } from "@/components/inquiry-dialog";
import { MenuBrowser } from "@/components/menu-browser";
import { CheckerStrip, Wordmark } from "@/components/wordmark";

const emptyDelivery: DeliveryDetails = {
  fullName: "",
  phone: "",
  location: "",
  date: "",
  time: "",
  groupSize: "",
  notes: "",
};

export function CateringApp() {
  const [chatOpen, setChatOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<InquiryLine[]>([]);
  const chat = useGigiosChat();
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryDetails>(emptyDelivery);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [reviewPulse, setReviewPulse] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const headerRef = useRef<HTMLElement>(null);
  const menuScroll = useRef(0);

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
    const node = headerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setHeaderVisible(entry?.isIntersecting ?? true));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!reviewPulse) return;
    const timer = window.setTimeout(() => setReviewPulse(false), 900);
    return () => window.clearTimeout(timer);
  }, [reviewPulse]);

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
    const bounded = Math.min(99, Math.max(0, quantity));
    setLines((current) =>
      current
        .map((line) => (lineKey(line) === lineKey(target) ? { ...line, quantity: bounded } : line))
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
  const subtotal = inquirySubtotalCents(lines);

  function noteAddition(message: string) {
    setAnnouncement(message);
    setReviewPulse(true);
  }

  function reviewButton(compact: boolean) {
    const label = count > 0 ? `Review (${count}) · ${formatMoney(subtotal)}` : "Review";
    return (
      <button
        type="button"
        data-review-button
        onClick={() => setInquiryOpen(true)}
        className={`min-h-12 rounded-full bg-[#231f20] px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f20] ${reviewPulse ? "review-pulse" : ""} ${compact ? "px-3" : "px-5 text-base"}`}
      >
        {compact && count > 0 ? `Review (${count})` : label}
        <span className="sr-only">{count > 0 ? `, estimated menu subtotal ${formatMoney(subtotal)}` : ""}</span>
      </button>
    );
  }

  function openInteractiveMenu(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const target = document.getElementById("catering-menu");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className={`bg-white text-[#231f20] ${chatOpen ? "min-[960px]:pr-[400px]" : ""}`}>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <CheckerStrip />
      <header ref={headerRef} className="flex items-center justify-between gap-3 bg-white px-4 py-4 sm:px-8">
        <Wordmark />
        <div className="flex items-center gap-3 sm:gap-4">
          <a className="text-sm font-semibold whitespace-nowrap text-[#231f20]" href={`tel:${restaurant.phoneTel}`}>
            {restaurant.phoneDisplay}
          </a>
          {headerVisible ? reviewButton(false) : null}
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
          onAdded={noteAddition}
          stickyReview={headerVisible ? null : reviewButton(true)}
        />
      </main>

      {chatOpen && (
        <div className="fixed inset-0 z-40 flex bg-white min-[960px]:inset-y-0 min-[960px]:right-0 min-[960px]:left-auto min-[960px]:w-[400px] min-[960px]:border-l min-[960px]:border-[#e6e2df]">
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
              onClose={() => {
                setChatOpen(false);
                const top = menuScroll.current;
                window.requestAnimationFrame(() => window.scrollTo(0, top));
              }}
              onAudience={chat.chooseAudience}
            />
          </div>
        </div>
      )}
      {!chatOpen && (
        <button
          type="button"
          className="fixed right-4 bottom-4 z-30 inline-flex min-h-14 items-center gap-2 rounded-full bg-[#e8292c] px-5 text-base font-semibold text-white shadow-[0_6px_20px_rgba(0,0,0,0.2)]"
          onClick={() => {
            menuScroll.current = window.scrollY;
            setChatOpen(true);
          }}
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          Catering chat
        </button>
      )}

      <InquiryDialog
        open={inquiryOpen}
        onOpenChange={setInquiryOpen}
        lines={lines}
        onChangeQuantity={changeQuantity}
        details={delivery}
        onDetails={setDelivery}
      />
    </div>
  );
}
