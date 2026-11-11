"use client";

import type { Plan, PlanLine } from "@/lib/planner";
import { formatMoney } from "@/lib/money";
import { Button } from "@/components/ui/button";

export function PlanCard({
  plan,
  onLocate,
  onAdd,
  added,
}: {
  plan: Plan;
  onLocate: (itemId: string) => void;
  onAdd: (lines: PlanLine[]) => void;
  added: boolean;
}) {
  return (
    <section className="mt-3 rounded-2xl border border-line bg-white p-3 text-sm">
      <h3 className="font-display text-lg tracking-wide text-rosso uppercase italic">
        Planning card
      </h3>
      <p className="mt-1 text-muted">
        Prices are calculated from the catering menu. This is planning help, not a quote or an order.
      </p>
      {plan.lines.length === 0 ? (
        <p className="mt-3">No items fit this budget at the published prices.</p>
      ) : (
        <table className="mt-3 w-full border-collapse text-left">
          <caption className="sr-only">Suggested catering items and prices</caption>
          <thead>
            <tr className="text-xs tracking-wide text-muted uppercase">
              <th className="py-1 pr-2 font-semibold">Item</th>
              <th className="py-1 pr-2 font-semibold">Qty</th>
              <th className="py-1 pr-2 font-semibold">Each</th>
              <th className="py-1 font-semibold">Line</th>
            </tr>
          </thead>
          <tbody>
            {plan.lines.map((line) => (
              <tr key={`${line.itemId}-${line.variantId}-${line.addonId}`} className="border-t border-line align-top">
                <td className="py-2 pr-2">
                  <div className="font-semibold">{line.name}</div>
                  <div className="text-muted">{line.variantLabel}</div>
                  <button
                    type="button"
                    className="mt-1 text-sm font-semibold text-rosso-deep underline"
                    onClick={() => onLocate(line.itemId)}
                  >
                    Show in menu
                  </button>
                </td>
                <td className="py-2 pr-2 tabular-nums">{line.quantity}</td>
                <td className="py-2 pr-2 tabular-nums">{formatMoney(line.unitPriceCents)}</td>
                <td className="py-2 tabular-nums">{formatMoney(line.lineTotalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-3 font-semibold">
        Estimated menu subtotal: {formatMoney(plan.subtotalCents)}
        {plan.withinBudget == null
          ? ""
          : plan.withinBudget
            ? ` · within ${formatMoney(plan.budgetCents ?? 0)}`
            : ` · over ${formatMoney(plan.budgetCents ?? 0)}`}
      </p>
      <p className="mt-1 text-muted">
        Taxes, delivery, and other charges are not included. The menu says additional fees apply outside the delivery radius and does not list the amounts.
      </p>
      {plan.gaps.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          {plan.gaps.map((gap) => (
            <li key={gap}>{gap}</li>
          ))}
        </ul>
      )}
      {plan.lines.length > 0 && (
        <Button
          type="button"
          variant="cream"
          className="mt-3"
          onClick={() => onAdd(plan.lines)}
          disabled={added}
        >
          {added ? "Added to inquiry" : "Add this plan to the inquiry"}
        </Button>
      )}
    </section>
  );
}
