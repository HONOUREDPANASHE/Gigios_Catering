"use client";

import { useEffect } from "react";
import { menuCategories, type MenuItem, type MenuVariant } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import type { InquiryLine } from "@/lib/inquiry";
import { formatMoney } from "@/lib/money";
import { searchMenu } from "@/lib/menu";
import { Button } from "@/components/ui/button";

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
  highlightedId,
  highlightTick,
  askingDisabled,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  inquiry: InquiryLine[];
  onAdd: (line: InquiryLine) => void;
  onChangeQuantity: (line: InquiryLine, quantity: number) => void;
  onAsk: (item: MenuItem) => void;
  highlightedId: string | null;
  highlightTick: number;
  askingDisabled: boolean;
}) {
  const results = searchMenu(query);
  const categories = menuCategories
    .map((category) => ({
      category,
      items: results
        .filter((entry) => entry.category.id === category.id)
        .map((entry) => entry.item),
    }))
    .filter((group) => group.items.length > 0);

  useEffect(() => {
    if (!highlightedId) return;
    let frame = 0;
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const item = document.getElementById(`item-${highlightedId}`);
        const scroller = document.getElementById("menu-scroller");
        if (!item || !scroller || scroller.getClientRects().length === 0) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const top =
          item.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top +
          scroller.scrollTop -
          84;
        scroller.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [highlightedId, highlightTick]);

  function scrollToCategory(id: string) {
    const target = document.getElementById(`category-${id}`);
    const scroller = document.getElementById("menu-scroller");
    if (!target || !scroller) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top =
      target.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop -
      84;
    scroller.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className="px-4 py-4 sm:px-6">
      <div className="sticky top-0 z-10 -mx-4 bg-background/95 px-4 pb-3 backdrop-blur sm:-mx-6 sm:px-6">
        <label htmlFor="menu-search" className="text-sm font-semibold">
          Search the catering menu
        </label>
        <input
          id="menu-search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Try pizza, salad, wings, cookie…"
          className="mt-1 min-h-11 w-full rounded-full border border-line bg-white px-4 text-base"
          type="search"
        />
        <p className="sr-only" aria-live="polite">
          {query.trim()
            ? `${results.length} menu ${results.length === 1 ? "item" : "items"} match.`
            : ""}
        </p>
        <nav aria-label="Menu categories" className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {menuCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => scrollToCategory(category.id)}
              className="min-h-11 shrink-0 rounded-full border border-line bg-white px-3 text-sm font-semibold hover:border-rosso"
            >
              {category.name}
            </button>
          ))}
        </nav>
      </div>

      {categories.length === 0 && (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-white p-4">
          No menu items match “{query.trim()}”. Try a category such as salad, pizza, or soup.
        </p>
      )}

      <div className="space-y-8">
        {categories.map(({ category, items }) => (
          <section key={category.id} id={`category-${category.id}`} aria-labelledby={`heading-${category.id}`}>
            <h2
              id={`heading-${category.id}`}
              className="font-display text-3xl tracking-wide text-rosso uppercase italic"
            >
              {category.name}
            </h2>
            <div className="category-rule mt-1" aria-hidden="true" />
            {category.intro && <p className="mt-2 text-sm font-semibold tracking-wide uppercase">{category.intro}</p>}
            <div className="mt-3 divide-y divide-line border-y border-line">
              {items.map((item) => {
                const highlighted = highlightedId === item.id;
                return (
                  <article
                    key={item.id}
                    id={`item-${item.id}`}
                    className={
                      highlighted
                        ? "scroll-mt-24 bg-[#fff1ee] px-2 py-4 ring-2 ring-rosso"
                        : "scroll-mt-24 px-2 py-4"
                    }
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-bold tracking-wide uppercase">{item.name}</h3>
                        {item.description && (
                          <p className="mt-1 max-w-xl text-[0.98rem] text-muted">{item.description}</p>
                        )}
                      </div>
                      <ul className="text-right text-[0.98rem] font-semibold tabular-nums">
                        {item.variants.map((variant) => (
                          <li key={variant.id}>
                            <span className="mr-2 font-medium text-muted">{variant.label}</span>
                            {formatMoney(variant.priceCents)}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <ul className="mt-1 text-sm text-muted">
                      {item.variants.map((variant) => {
                        const note = variantNote(item, variant);
                        return note ? (
                          <li key={`${variant.id}-note`}>
                            {variant.label}: {note}
                          </li>
                        ) : null;
                      })}
                      {item.addOns?.map((addOn) => (
                        <li key={addOn.id}>
                          {addOn.name}:{" "}
                          {Object.entries(addOn.priceCentsByVariant)
                            .map(([variantId, cents]) => {
                              const label =
                                item.variants.find((variant) => variant.id === variantId)?.label ??
                                variantId;
                              return `${label} +${formatMoney(cents)}`;
                            })
                            .join(", ")}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => onAsk(item)}
                        disabled={askingDisabled}
                      >
                        Ask about this item
                      </Button>
                      {item.variants.map((variant) => {
                        const current = inquiry.find(
                          (line) =>
                            line.itemId === item.id &&
                            line.variantId === variant.id &&
                            line.addonId == null,
                        );
                        if (!current) {
                          return (
                            <Button
                              key={variant.id}
                              type="button"
                              variant="cream"
                                onClick={() =>
                                onAdd({
                                  itemId: item.id,
                                  variantId: variant.id,
                                  addonId: null,
                                  quantity: variant.minimumQuantity ?? 1,
                                })
                              }
                            >
                              Add {variant.label}
                            </Button>
                          );
                        }
                        return (
                          <div key={variant.id} className="flex items-center gap-1">
                            <button
                              type="button"
                              className="min-h-11 min-w-11 rounded-full border border-line bg-white font-bold"
                              aria-label={`Decrease ${item.name} ${variant.label}`}
                              onClick={() => onChangeQuantity(current, current.quantity - 1)}
                            >
                              −
                            </button>
                            <span className="min-w-8 text-center text-sm font-semibold tabular-nums">
                              {current.quantity}
                            </span>
                            <button
                              type="button"
                              className="min-h-11 min-w-11 rounded-full border border-line bg-white font-bold"
                              aria-label={`Increase ${item.name} ${variant.label}`}
                              onClick={() => onChangeQuantity(current, current.quantity + 1)}
                            >
                              +
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <aside className="mt-8 rounded-3xl bg-cream p-5 text-rosso-deep">
        <h2 className="font-display text-2xl tracking-wide uppercase italic">
          For catering inquiries & orders
        </h2>
        <p className="mt-3 text-2xl font-bold tracking-wide">
          <a className="underline" href={`tel:${restaurant.phoneTel}`}>
            {restaurant.phoneDisplay}
          </a>
        </p>
        <p className="mt-1 font-semibold break-all">
          <a className="underline" href={`mailto:${restaurant.email}`}>
            {restaurant.emailPrinted}
          </a>
        </p>
        <p className="mt-4 text-sm leading-6">{restaurant.sameDay}</p>
        <p className="mt-2 text-sm leading-6">{restaurant.delivery}</p>
        <p className="mt-2 text-sm leading-6">{restaurant.deliveryFees}</p>
        <p className="mt-4 text-sm font-bold tracking-wide">{restaurant.addressPrinted}</p>
        <p className="text-sm font-bold">
          <a className="underline" href={restaurant.website}>
            {restaurant.websitePrinted}
          </a>
        </p>
        <p className="mt-4">
          <a
            className="font-semibold underline"
            href="/gigios-catering-menu.pdf"
            target="_blank"
            rel="noreferrer"
          >
            View the original catering menu (PDF)
          </a>
        </p>
      </aside>
      <p className="mt-4 pb-8 text-sm text-muted">{restaurant.sourceNote}</p>
    </div>
  );
}
