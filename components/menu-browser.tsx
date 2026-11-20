"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { menuCategories, type MenuItem, type MenuVariant } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import type { InquiryLine } from "@/lib/inquiry";
import { formatMoney } from "@/lib/money";

function variantNote(item: MenuItem, variant: MenuVariant): string | null {
  const bits: string[] = [];
  if (variant.pieces) bits.push(`${variant.pieces} pieces`);
  if (variant.serves) bits.push(`serves ${variant.serves.min}–${variant.serves.max}`);
  if (variant.detail && variant.detail !== item.description) bits.push(variant.detail);
  if (variant.minimumQuantity) bits.push(`minimum ${variant.minimumQuantity} dozen`);
  return bits.length ? bits.join(" · ") : null;
}

export function MenuBrowser({
  query,
  onQueryChange,
  inquiry,
  onAdd,
  onChangeQuantity,
  onAsk,
  askingDisabled,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  inquiry: InquiryLine[];
  onAdd: (line: InquiryLine) => void;
  onChangeQuantity: (line: InquiryLine, quantity: number) => void;
  onAsk: (item: MenuItem) => void;
  askingDisabled: boolean;
}) {
  const needle = query.trim().toLowerCase();
  const categories = menuCategories
    .map((category) => ({
      category,
      items: category.items.filter((item) => {
        if (!needle) return true;
        const haystack = [category.name, item.name, item.description, ...item.variants.map((variant) => variant.label)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      }),
    }))
    .filter((group) => group.items.length > 0);
  const [activeId, setActiveId] = useState(menuCategories[0]?.id ?? "");
  const visibleKey = categories.map((group) => group.category.id).join("|");

  useEffect(() => {
    const sections = categories
      .map((group) => document.getElementById(`category-${group.category.id}`))
      .filter((node): node is HTMLElement => Boolean(node));
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const next = visible[0]?.target.id.replace("category-", "");
        if (next) setActiveId(next);
      },
      { rootMargin: "-72px 0px -55% 0px", threshold: [0.1, 0.4] },
    );
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
    // Rebind when the visible categories change. `visibleKey` is that list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey]);

  function scrollToCategory(id: string) {
    setActiveId(id);
    const target = document.getElementById(`category-${id}`);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const toolbar = document.getElementById("menu-toolbar");
    const offset = (toolbar?.getBoundingClientRect().height ?? 64) + 8;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div>
      <div id="catering-menu" className="sticky top-0 z-20 scroll-mt-0 border-b border-[#e4e0dc] bg-white">
        <div id="menu-toolbar" className="flex flex-col-reverse gap-3 py-3 md:flex-row md:items-center md:gap-6">
          <nav aria-label="Menu categories" className="flex min-w-0 flex-1 gap-5 overflow-x-auto">
            {menuCategories.map((category) => {
              const active = activeId === category.id;
              const available = categories.some((group) => group.category.id === category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => scrollToCategory(category.id)}
                  disabled={!available}
                  className={`min-h-11 shrink-0 border-0 bg-transparent px-1 text-[15px] whitespace-nowrap no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#231f20] disabled:opacity-35 ${
                    active ? "font-bold text-[#ee302f]" : "font-normal text-[#231f20] hover:text-[#ee302f]"
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </nav>
          <label className="relative block h-11 w-full shrink-0 md:w-[230px]">
            <span className="sr-only">Search the catering menu</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6d6764]" aria-hidden="true" />
            <input
              id="menu-search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search"
              className="h-11 w-full rounded-full border border-[#d9d4cf] bg-white pr-4 pl-10 text-[15px] text-[#231f20] outline-none focus-visible:border-[#231f20]"
              type="search"
            />
          </label>
        </div>
        <p className="sr-only" aria-live="polite">
          {query.trim() ? `${categories.reduce((sum, group) => sum + group.items.length, 0)} menu items match.` : ""}
        </p>
      </div>

      {categories.length === 0 && (
        <p className="py-10 text-[#5c5654]">No menu items match “{query.trim()}”. Try a category such as salad, pizza, or soup.</p>
      )}

      <div className="space-y-12 pt-8 pb-28">
        {categories.map(({ category, items }) => (
          <section key={category.id} id={`category-${category.id}`} className="scroll-mt-20" aria-labelledby={`heading-${category.id}`}>
            <h2
              id={`heading-${category.id}`}
              className="font-[family-name:var(--font-placa)] text-[30px] leading-none font-bold tracking-wide text-[#ee302f] uppercase sm:text-[34px]"
            >
              {category.name}
            </h2>
            <div className="menu-slash mt-2" aria-hidden="true" />
            {category.intro && (
              <p className="font-[family-name:var(--font-placa)] mt-3 text-sm tracking-wide text-[#231f20] uppercase">
                {category.intro}
              </p>
            )}
            <div className="mt-4 divide-y divide-[#ece8e4] border-y border-[#ece8e4]">
              {items.map((item) => (
                <MenuRow
                  key={item.id}
                  item={item}
                  inquiry={inquiry}
                  onAdd={onAdd}
                  onChangeQuantity={onChangeQuantity}
                  onAsk={onAsk}
                  askingDisabled={askingDisabled}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <aside className="border-t border-[#ece8e4] py-8 text-sm text-[#231f20]">
        <h2 className="font-[family-name:var(--font-placa)] text-xl font-bold tracking-wide uppercase">For catering inquiries and orders</h2>
        <p className="mt-3 text-lg font-bold">
          <a className="underline" href={`tel:${restaurant.phoneTel}`}>
            {restaurant.phoneDisplay}
          </a>
        </p>
        <p className="mt-1">
          <a className="underline" href={`mailto:${restaurant.email}`}>
            {restaurant.emailPrinted}
          </a>
        </p>
        <p className="mt-3 max-w-xl leading-6">{restaurant.sameDay}</p>
        <p className="mt-2 max-w-xl leading-6">{restaurant.delivery}</p>
        <p className="mt-2 max-w-xl leading-6">{restaurant.deliveryFees}</p>
        <p className="mt-3 font-semibold">{restaurant.addressPrinted}</p>
      </aside>
    </div>
  );
}

function MenuRow({
  item,
  inquiry,
  onAdd,
  onChangeQuantity,
  onAsk,
  askingDisabled,
}: {
  item: MenuItem;
  inquiry: InquiryLine[];
  onAdd: (line: InquiryLine) => void;
  onChangeQuantity: (line: InquiryLine, quantity: number) => void;
  onAsk: (item: MenuItem) => void;
  askingDisabled: boolean;
}) {
  const [variantId, setVariantId] = useState(item.variants[0]?.id ?? "");
  const variant = item.variants.find((row) => row.id === variantId) ?? item.variants[0];
  const current = inquiry.find((line) => line.itemId === item.id && line.variantId === variant?.id && line.addonId == null);
  const minimum = variant?.minimumQuantity ?? 1;
  const [draftQuantity, setDraftQuantity] = useState(minimum);
  const quantity = current?.quantity ?? draftQuantity;

  function setQuantity(next: number) {
    const bounded = Math.min(99, Math.max(minimum, next));
    if (current) onChangeQuantity(current, bounded);
    else setDraftQuantity(bounded);
  }

  function add() {
    if (!variant) return;
    if (current) onChangeQuantity(current, quantity);
    else onAdd({ itemId: item.id, variantId: variant.id, addonId: null, quantity });
  }

  return (
    <article id={`item-${item.id}`} className="grid grid-cols-1 gap-x-6 py-5 md:grid-cols-[minmax(0,1fr)_11rem]">
      <div className="md:col-start-1">
        <h3 className="font-[family-name:var(--font-troia)] text-[18px] font-bold text-[#231f20]">{item.name}</h3>
        {item.description && (
          <p className="font-[family-name:var(--font-troia)] mt-1 max-w-2xl text-[15px] text-[#231f20] italic">{item.description}</p>
        )}
        <ul className="mt-1 text-[14px] text-[#5c5654] italic">
          {item.variants.map((row) => {
            const note = variantNote(item, row);
            return note ? (
              <li key={`${row.id}-note`}>
                {row.label}: {note}
              </li>
            ) : null;
          })}
          {item.addOns?.map((addOn) => (
            <li key={addOn.id}>
              {addOn.name}:{" "}
              {Object.entries(addOn.priceCentsByVariant)
                .map(([id, cents]) => {
                  const label = item.variants.find((row) => row.id === id)?.label ?? id;
                  return `${label} +${formatMoney(cents)}`;
                })
                .join(", ")}
            </li>
          ))}
        </ul>
      </div>
      <ul className="font-[family-name:var(--font-troia)] mt-2 text-[16px] font-bold text-[#231f20] md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:text-right">
        {item.variants.map((row) => (
          <li key={row.id} className={`flex items-baseline justify-between gap-4 md:justify-end ${row.id === variant?.id ? "" : "font-normal text-[#5c5654]"}`}>
            <span>{row.label}</span>
            <span className="tabular-nums">{formatMoney(row.priceCents)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2 md:col-start-1">
          {item.variants.map((row) => {
            const selected = row.id === variant?.id;
            return (
              <button
                key={row.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setVariantId(row.id);
                  const existing = inquiry.find((line) => line.itemId === item.id && line.variantId === row.id && line.addonId == null);
                  setDraftQuantity(existing?.quantity ?? row.minimumQuantity ?? 1);
                }}
                className={`min-h-11 rounded-full px-3 text-sm ${
                  selected ? "bg-[#231f20] font-bold text-white" : "border border-[#d9d4cf] bg-white text-[#231f20]"
                }`}
              >
                {row.label}
              </button>
            );
          })}
          <div className="flex items-center">
            <button
              type="button"
              className="min-h-11 min-w-11 border border-[#d9d4cf] bg-white text-lg"
              aria-label={`Decrease ${item.name} ${variant?.label ?? ""}`}
              onClick={() => setQuantity(quantity - 1)}
            >
              −
            </button>
            <span className="min-w-8 text-center text-sm font-bold tabular-nums">{quantity}</span>
            <button
              type="button"
              className="min-h-11 min-w-11 border border-[#d9d4cf] bg-white text-lg"
              aria-label={`Increase ${item.name} ${variant?.label ?? ""}`}
              onClick={() => setQuantity(quantity + 1)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={add}
            className="min-h-11 rounded-full bg-[#231f20] px-4 text-sm font-bold text-white hover:bg-black"
          >
            Add {variant?.label}
          </button>
          <button
            type="button"
            onClick={() => onAsk(item)}
            disabled={askingDisabled}
            className="min-h-11 px-1 text-sm text-[#231f20] underline decoration-transparent underline-offset-4 hover:decoration-[#231f20] disabled:opacity-50"
          >
            Ask about this item
          </button>
      </div>
    </article>
  );
}
