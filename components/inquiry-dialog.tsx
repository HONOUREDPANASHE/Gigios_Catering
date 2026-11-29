"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  buildCateringEmail,
  cateringMailto,
  deliveryFieldErrors,
  inquirySubtotalCents,
  minimumWarnings,
  orderItemBullet,
  orderItemDetail,
  orderItemTitle,
  priceInquiryLine,
  type DeliveryDetails,
  type InquiryLine,
} from "@/lib/inquiry";
import { formatMoney } from "@/lib/money";

const fieldClass = "mt-1 min-h-11 w-full rounded-xl border border-[#e6e2df] px-3 font-normal";

export function InquiryDialog({
  open,
  onOpenChange,
  lines,
  onChangeQuantity,
  details,
  onDetails,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: InquiryLine[];
  onChangeQuantity: (line: InquiryLine, quantity: number) => void;
  details: DeliveryDetails;
  onDetails: (details: DeliveryDetails) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const priced = lines.map(priceInquiryLine);
  const subtotal = inquirySubtotalCents(lines);
  const warnings = minimumWarnings(lines);
  const email = buildCateringEmail(lines, details);
  const errors = deliveryFieldErrors(details, lines.length);
  const showErrors = attempted;

  function update(partial: Partial<DeliveryDetails>) {
    onDetails({ ...details, ...partial });
  }

  function requireReady(): boolean {
    setAttempted(true);
    return Object.keys(deliveryFieldErrors(details, lines.length)).length === 0;
  }

  function createDraft(event: MouseEvent<HTMLAnchorElement>) {
    if (!requireReady()) event.preventDefault();
  }

  async function copyEmail() {
    if (!requireReady()) return;
    try {
      await navigator.clipboard.writeText(email.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-[70] flex max-h-[min(92dvh,48rem)] w-[min(42rem,calc(100%-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-white shadow-xl">
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <Dialog.Title className="font-[family-name:var(--font-display)] text-3xl tracking-wide text-[#231f20]">
              Review your catering order
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-[#5c5654]">
              Check your items and delivery details, then open your email draft to send your request to Gigio’s.
            </Dialog.Description>

            {showErrors && errors.items && (
              <p className="mt-3 text-sm text-[#c42120]" role="alert">
                {errors.items}
              </p>
            )}
            {priced.length === 0 ? (
              <p className="mt-4 text-sm text-[#5c5654]">No items yet. Add something from the menu.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#e6e2df] border-y border-[#e6e2df]">
                {priced.map((line) => (
                  <li key={`${line.itemId}-${line.variantId}-${line.addonId}-${line.toppingNames.join(",")}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold">{orderItemTitle(line)}</p>
                      <p className="text-sm text-[#5c5654]">
                        {orderItemDetail(line)} · {formatMoney(line.unitPriceCents)} each · {formatMoney(line.lineTotalCents)}
                      </p>
                      <p className="sr-only">{orderItemBullet(line)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="min-h-11 min-w-11 rounded-full border border-[#e6e2df] font-bold"
                        aria-label={`Decrease ${orderItemTitle(line)}`}
                        onClick={() => onChangeQuantity(line, line.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center font-semibold tabular-nums">{line.quantity}</span>
                      <button
                        type="button"
                        className="min-h-11 min-w-11 rounded-full border border-[#e6e2df] font-bold"
                        aria-label={`Increase ${orderItemTitle(line)}`}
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
            <p className="text-sm text-[#5c5654]">Tax and delivery are additional.</p>
            {warnings.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm text-[#c42120]">
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}

            <div className="mt-5 grid gap-3">
              <Field label="Full name" error={showErrors ? errors.fullName : undefined} htmlFor="delivery-name">
                <input id="delivery-name" autoComplete="name" value={details.fullName} onChange={(event) => update({ fullName: event.target.value })} className={fieldClass} />
              </Field>
              <Field label="Contact number" error={showErrors ? errors.phone : undefined} htmlFor="delivery-phone">
                <input id="delivery-phone" type="tel" autoComplete="tel" value={details.phone} onChange={(event) => update({ phone: event.target.value })} className={fieldClass} />
              </Field>
              <Field label="Delivery location" hint="Street address, building, and room or suite" error={showErrors ? errors.location : undefined} htmlFor="delivery-location">
                <input id="delivery-location" autoComplete="street-address" value={details.location} onChange={(event) => update({ location: event.target.value })} className={fieldClass} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Delivery date" error={showErrors ? errors.date : undefined} htmlFor="delivery-date">
                  <input id="delivery-date" type="date" value={details.date} onChange={(event) => update({ date: event.target.value })} className={fieldClass} />
                </Field>
                <Field label="Preferred delivery time" hint="Evanston local time" error={showErrors ? errors.time : undefined} htmlFor="delivery-time">
                  <input id="delivery-time" type="time" value={details.time} onChange={(event) => update({ time: event.target.value })} className={fieldClass} />
                </Field>
              </div>
              <Field label="Group size" optional htmlFor="delivery-group">
                <input id="delivery-group" inputMode="numeric" value={details.groupSize} onChange={(event) => update({ groupSize: event.target.value })} className={fieldClass} />
              </Field>
              <Field label="Notes for the restaurant" optional htmlFor="delivery-notes">
                <textarea
                  id="delivery-notes"
                  value={details.notes}
                  onChange={(event) => update({ notes: event.target.value })}
                  maxLength={1000}
                  rows={3}
                  className="mt-1 w-full rounded-xl border border-[#e6e2df] px-3 py-2 font-normal"
                  placeholder="Sauce on the side, a door code, or anything else to confirm"
                />
              </Field>
            </div>

            <h2 className="mt-5 text-sm font-semibold">Email preview</h2>
            <pre className="mt-1 font-[family-name:var(--font-troia)] text-sm leading-6 whitespace-pre-wrap">{email.text}</pre>

            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={cateringMailto(email)}
                onClick={createDraft}
                className="inline-flex min-h-11 items-center rounded-full bg-[#231f20] px-5 text-sm font-semibold text-white hover:bg-black"
              >
                Create email draft
              </a>
              <button type="button" onClick={() => void copyEmail()} className="min-h-11 rounded-full border border-[#231f20] bg-white px-5 text-sm font-semibold text-[#231f20] hover:bg-[#f6f4f2]">
                {copied ? "Copied" : "Copy email"}
              </button>
              <Dialog.Close className="min-h-11 rounded-full px-4 text-sm font-semibold text-[#231f20] underline-offset-4 hover:underline">
                Close
              </Dialog.Close>
            </div>
            <p className="mt-2 text-sm text-[#5c5654]">Your email app will open with the details filled in.</p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Field({
  label,
  hint,
  optional,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  optional?: boolean;
  error?: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold" htmlFor={htmlFor}>
      {label}
      {optional ? <span className="ml-1 font-normal text-[#5c5654]">optional</span> : null}
      {hint ? <span className="mt-0.5 block font-normal text-[#5c5654]">{hint}</span> : null}
      {children}
      {error ? (
        <span className="mt-1 block font-normal text-[#c42120]" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}
