"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { cheeseToppings, menuCategories, type MenuItem, type MenuVariant } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { lineKey, type InquiryLine } from "@/lib/inquiry";
import { cheeseToppingUnitCents, normalizeCheeseToppings } from "@/lib/menu";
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
  onAdded,
  stickyReview,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  inquiry: InquiryLine[];
  onAdd: (line: InquiryLine) => void;
  onChangeQuantity: (line: InquiryLine, quantity: number) => void;
  onAsk: (item: MenuItem) => void;
  askingDisabled: boolean;
  onAdded: (message: string) => void;
  stickyReview: ReactNode;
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
          <div className="flex shrink-0 items-center gap-3">
          <label className="relative block h-11 min-w-0 w-full md:w-[230px]">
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
          {stickyReview}
          </div>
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
                  onAdded={onAdded}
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
  onAdded,
}: {
  item: MenuItem;
  inquiry: InquiryLine[];
  onAdd: (line: InquiryLine) => void;
  onChangeQuantity: (line: InquiryLine, quantity: number) => void;
  onAsk: (item: MenuItem) => void;
  askingDisabled: boolean;
  onAdded: (message: string) => void;
}) {
  const cheese = item.id === "cheese";
  const [variantId, setVariantId] = useState(item.variants[0]?.id ?? "");
  const [toppingIds, setToppingIds] = useState<string[]>([]);
  const [toppingsOpen, setToppingsOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const variant = item.variants.find((row) => row.id === variantId) ?? item.variants[0];
  const selectedToppings = cheese ? normalizeCheeseToppings(toppingIds) : [];
  const draft: InquiryLine | null = variant
    ? { itemId: item.id, variantId: variant.id, addonId: null, toppingIds: selectedToppings, quantity: 1 }
    : null;
  const current = draft ? inquiry.find((line) => lineKey(line) === lineKey(draft)) : undefined;
  const minimum = variant?.minimumQuantity ?? 1;
  const [draftQuantity, setDraftQuantity] = useState(minimum);
  const quantity = current?.quantity ?? draftQuantity;

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  function unitFor(variantRowId: string): number {
    if (cheese) return cheeseToppingUnitCents(variantRowId, selectedToppings);
    return item.variants.find((row) => row.id === variantRowId)?.priceCents ?? 0;
  }

  function setQuantity(next: number) {
    const bounded = Math.min(99, Math.max(minimum, next));
    if (current) onChangeQuantity(current, bounded);
    else setDraftQuantity(bounded);
  }

  function add() {
    if (!variant || !draft) return;
    const line = { ...draft, quantity };
    if (current) onChangeQuantity({ ...current, quantity }, quantity);
    else onAdd(line);
    setJustAdded(true);
    const toppingText = selectedToppings.length ? ` with ${selectedToppings.length} topping${selectedToppings.length === 1 ? "" : "s"}` : "";
    onAdded(`Added ${quantity} ${item.name}, ${variant.label}${toppingText}.`);
  }

  return (
    <article id={`item-${item.id}`} className="py-5">
      <div className="lg:grid lg:max-w-[52rem] lg:grid-cols-[minmax(0,1fr)_13rem] lg:items-start lg:gap-8">
        <div>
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
            {item.addOns
              ?.filter((addOn) => !(cheese && addOn.id === "extra-topping"))
              .map((addOn) => (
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
          <PriceList item={item} variantId={variant?.id} unitFor={unitFor} cheese={cheese} className="mt-2 lg:hidden" />
        </div>
        <PriceList item={item} variantId={variant?.id} unitFor={unitFor} cheese={cheese} className="mt-2 hidden lg:block" />
      </div>
      <div className="mt-3 flex max-w-[52rem] flex-wrap items-center gap-2">
        {item.variants.map((row) => {
          const selected = row.id === variant?.id;
          return (
            <button
              key={row.id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setVariantId(row.id);
                const next = { itemId: item.id, variantId: row.id, addonId: null, toppingIds: selectedToppings };
                const existing = inquiry.find((line) => lineKey(line) === lineKey(next));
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
        {cheese && (
          <button
            type="button"
            aria-expanded={toppingsOpen}
            className="min-h-11 rounded-full border border-[#d9d4cf] bg-white px-3 text-sm text-[#231f20]"
            onClick={() => setToppingsOpen((open) => !open)}
          >
            {selectedToppings.length > 0 ? `Toppings (${selectedToppings.length})` : "Add toppings"}
          </button>
        )}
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
          className="min-h-11 min-w-28 rounded-full bg-[#231f20] px-4 text-sm font-bold text-white hover:bg-black"
        >
          {justAdded ? "✓ Added" : `Add ${variant?.label ?? ""}`}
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
      {cheese && toppingsOpen && (
        <div className="mt-3 max-w-[52rem] rounded-2xl border border-[#e6e2df] p-3">
          <p className="text-sm text-[#5c5654]">Each extra topping is $3.00 on a 16″ and $3.50 on an 18″.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {cheeseToppings.map((topping) => {
              const selected = selectedToppings.includes(topping.id);
              return (
                <button
                  key={topping.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    const nextIds = toppingIds.includes(topping.id)
                      ? toppingIds.filter((id) => id !== topping.id)
                      : [...toppingIds, topping.id];
                    setToppingIds(nextIds);
                    const next = {
                      itemId: item.id,
                      variantId: variant?.id ?? "",
                      addonId: null,
                      toppingIds: normalizeCheeseToppings(nextIds),
                    };
                    const existing = inquiry.find((line) => lineKey(line) === lineKey(next));
                    setDraftQuantity(existing?.quantity ?? minimum);
                  }}
                  className={`min-h-11 rounded-full px-3 text-sm ${
                    selected ? "bg-[#231f20] font-semibold text-white" : "border border-[#d9d4cf] bg-white"
                  }`}
                >
                  {topping.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}

function PriceList({
  item,
  variantId,
  unitFor,
  cheese,
  className,
}: {
  item: MenuItem;
  variantId: string | undefined;
  unitFor: (variantId: string) => number;
  cheese: boolean;
  className: string;
}) {
  return (
    <ul className={`font-[family-name:var(--font-troia)] text-[16px] text-[#231f20] ${className}`}>
      {item.variants.map((row) => {
        const selected = row.id === variantId;
        return (
          <li key={row.id} className={`flex items-baseline justify-between gap-4 ${selected ? "font-bold" : "font-normal text-[#5c5654]"}`}>
            <span>{row.label}</span>
            <span className="tabular-nums">
              {formatMoney(unitFor(row.id))}
              {cheese && selected ? " per pizza" : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
