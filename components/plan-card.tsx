"use client";

import { useMemo, useState } from "react";
import type { Plan, PlanLine } from "@/lib/planner";
import { formatMoney, lineTotalCents } from "@/lib/money";
import { Button } from "@/components/ui/button";

function lineKey(line: PlanLine) {
  return `${line.itemId}:${line.variantId}:${line.addonId ?? ""}`;
}

export function PlanCard({
  plan,
  lines: controlledLines,
  onLinesChange,
  onLocate,
  onReview,
}: {
  plan: Plan;
  lines?: PlanLine[];
  onLinesChange?: (lines: PlanLine[]) => void;
  onLocate: (itemId: string) => void;
  onReview: (lines: PlanLine[]) => void;
}) {
  const [localLines, setLocalLines] = useState(plan.lines);
  const [sourceId, setSourceId] = useState(plan.id);
  if (plan.id !== sourceId) {
    setSourceId(plan.id);
    setLocalLines(plan.lines);
  }
  const lines = controlledLines ?? localLines;
  function commit(next: PlanLine[]) {
    if (onLinesChange) onLinesChange(next);
    else setLocalLines(next);
  }

  const subtotalCents = useMemo(
    () => lines.reduce((sum, line) => sum + line.lineTotalCents, 0),
    [lines],
  );

  function updateQuantity(key: string, quantity: number) {
    commit(
      lines.flatMap((line) => {
        if (lineKey(line) !== key) return [line];
        if (quantity < 1) return [];
        const nextQuantity = Math.min(99, quantity);
        return [
          {
            ...line,
            quantity: nextQuantity,
            lineTotalCents: lineTotalCents(line.unitPriceCents, nextQuantity),
          },
        ];
      }),
    );
  }

  return (
    <section
      data-plan-card
      className="mt-3 flex max-h-56 flex-col overflow-hidden rounded-2xl border border-line bg-white text-sm"
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <h3 className="font-display text-lg tracking-wide text-rosso uppercase italic">
          Planning card
        </h3>
        <p className="mt-1 text-muted">
          Change quantities here. Review opens a summary you can copy. It does not place an order.
        </p>
        {lines.length === 0 ? (
          <p className="mt-3">Nothing is selected on this card.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {lines.map((line) => {
              const key = lineKey(line);
              return (
                <li key={key} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{line.name}</p>
                    <p className="text-muted">
                      {line.variantLabel} · {formatMoney(line.unitPriceCents)} each ·{" "}
                      {formatMoney(line.lineTotalCents)}
                    </p>
                    <button
                      type="button"
                      className="mt-1 min-h-11 font-semibold text-rosso-deep underline"
                      onClick={() => onLocate(line.itemId)}
                    >
                      Show in menu
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="min-h-11 min-w-11 rounded-full border border-line bg-white text-lg font-bold"
                      aria-label={`Decrease ${line.name}`}
                      onClick={() => updateQuantity(key, line.quantity - 1)}
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center font-semibold tabular-nums">{line.quantity}</span>
                    <button
                      type="button"
                      className="min-h-11 min-w-11 rounded-full border border-line bg-white text-lg font-bold"
                      aria-label={`Increase ${line.name}`}
                      onClick={() => updateQuantity(key, line.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {plan.gaps.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">What this selection does not cover</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              {plan.gaps.map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="shrink-0 border-t border-line bg-white p-3">
        <p className="font-semibold">Estimated menu subtotal: {formatMoney(subtotalCents)}</p>
        <p className="text-muted">Taxes, delivery, and other charges are not included.</p>
        <Button
          type="button"
          variant="default"
          className="mt-2 w-full"
          disabled={lines.length === 0}
          onClick={() => onReview(lines)}
        >
          Review this plan
        </Button>
      </div>
    </section>
  );
}
