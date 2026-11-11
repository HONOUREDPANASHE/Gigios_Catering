"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  buildInquirySummary,
  inquirySubtotalCents,
  minimumWarnings,
  priceInquiryLine,
  type InquiryLine,
} from "@/lib/inquiry";
import { formatMoney } from "@/lib/money";
import { Button } from "@/components/ui/button";

export function InquiryDialog({
  open,
  onOpenChange,
  lines,
  onChangeQuantity,
  groupSize,
  budget,
  onGroupSize,
  onBudget,
  occasion,
  onOccasion,
  notes,
  onNotes,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: InquiryLine[];
  onChangeQuantity: (line: InquiryLine, quantity: number) => void;
  groupSize: string;
  budget: string;
  onGroupSize: (value: string) => void;
  onBudget: (value: string) => void;
  occasion: string;
  onOccasion: (value: string) => void;
  notes: string;
  onNotes: (value: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const priced = lines.map(priceInquiryLine);
  const subtotal = inquirySubtotalCents(lines);
  const warnings = minimumWarnings(lines);
  const group = Number(groupSize);
  const budgetCents = budget.trim()
    ? Math.round(Number(budget.replace(/[$,]/g, "")) * 100)
    : null;
  const summary = buildInquirySummary({
    lines,
    groupSize: Number.isInteger(group) && group > 0 ? group : null,
    budgetCents:
      budgetCents != null && Number.isInteger(budgetCents) && budgetCents > 0
        ? budgetCents
        : null,
    occasion,
    notes,
  });

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[min(92dvh,46rem)] w-[min(42rem,calc(100%-1.5rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-5 shadow-xl">
          <Dialog.Title className="font-display text-3xl tracking-wide text-rosso uppercase italic">
            Review catering inquiry
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-6 text-muted">
            Copy this summary and send it to Gigio’s yourself. This page does not place an order, reserve a date, or deliver the note to the restaurant.
          </Dialog.Description>

          {priced.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-[#fff8f4] p-3 text-sm">
              No items yet. Add something from the menu, or add a plan from the assistant.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {priced.map((line) => (
                <li key={`${line.itemId}-${line.variantId}-${line.addonId}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">{line.name}</p>
                    <p className="text-sm text-muted">
                      {line.variantLabel} · {formatMoney(line.unitPriceCents)} each ·{" "}
                      {formatMoney(line.lineTotalCents)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="min-h-11 min-w-11 rounded-full border border-line font-bold"
                      aria-label={`Decrease ${line.name}`}
                      onClick={() => onChangeQuantity(line, line.quantity - 1)}
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center font-semibold tabular-nums">{line.quantity}</span>
                    <button
                      type="button"
                      className="min-h-11 min-w-11 rounded-full border border-line font-bold"
                      aria-label={`Increase ${line.name}`}
                      onClick={() => onChangeQuantity(line, line.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 font-semibold">Estimated menu subtotal: {formatMoney(subtotal)}</p>
          <p className="text-sm text-muted">
            Taxes, delivery, and other charges are not included.
          </p>
          {warnings.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm text-rosso-deep">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Group size
              <input
                value={groupSize}
                onChange={(event) => onGroupSize(event.target.value)}
                inputMode="numeric"
                className="mt-1 min-h-11 w-full rounded-xl border border-line px-3 font-normal"
              />
            </label>
            <label className="text-sm font-semibold">
              Budget in dollars
              <input
                value={budget}
                onChange={(event) => onBudget(event.target.value)}
                inputMode="decimal"
                className="mt-1 min-h-11 w-full rounded-xl border border-line px-3 font-normal"
              />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">
              Occasion
              <input
                value={occasion}
                onChange={(event) => onOccasion(event.target.value)}
                maxLength={120}
                className="mt-1 min-h-11 w-full rounded-xl border border-line px-3 font-normal"
                placeholder="Office lunch, student event, birthday…"
              />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">
              Notes for the restaurant
              <textarea
                value={notes}
                onChange={(event) => onNotes(event.target.value)}
                maxLength={1000}
                rows={3}
                className="mt-1 w-full rounded-xl border border-line px-3 py-2 font-normal"
                placeholder="Timing, sauce choice, or anything you want them to confirm"
              />
            </label>
          </div>

          <label className="mt-4 block text-sm font-semibold" htmlFor="inquiry-summary">
            Summary to copy
          </label>
          <textarea
            id="inquiry-summary"
            readOnly
            value={summary}
            rows={10}
            className="mt-1 w-full rounded-xl border border-line bg-[#fff8f4] px-3 py-2 text-sm"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={() => void copySummary()}>
              {copied ? "Copied" : "Copy summary"}
            </Button>
            <Dialog.Close asChild>
              <Button type="button" variant="outline">
                Close
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
