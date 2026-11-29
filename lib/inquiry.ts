import { menuCategories } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import {
  categoryOf,
  cheeseToppingNames,
  cheeseToppingUnitCents,
  getItem,
  getVariant,
  normalizeCheeseToppings,
  unitPriceCents,
} from "@/lib/menu";
import { formatMoney, lineTotalCents } from "@/lib/money";

export type InquiryLine = {
  itemId: string;
  variantId: string;
  addonId: string | null;
  /** Cheese only. Missing or empty means a plain cheese pizza. */
  toppingIds?: string[];
  quantity: number;
};

export type PricedInquiryLine = InquiryLine & {
  name: string;
  variantLabel: string;
  toppingNames: string[];
  unitPriceCents: number;
  lineTotalCents: number;
};

export function lineKey(line: Pick<InquiryLine, "itemId" | "variantId" | "addonId" | "toppingIds">): string {
  const toppings = line.itemId === "cheese" ? normalizeCheeseToppings(line.toppingIds).join(",") : "";
  return `${line.itemId}:${line.variantId}:${line.addonId ?? ""}:${toppings}`;
}

export function priceInquiryLine(line: InquiryLine): PricedInquiryLine {
  const item = getItem(line.itemId);
  const variant = getVariant(item, line.variantId);
  const toppingNames = line.itemId === "cheese" ? cheeseToppingNames(line.toppingIds) : [];
  const unit =
    line.itemId === "cheese"
      ? cheeseToppingUnitCents(line.variantId, line.toppingIds)
      : unitPriceCents(line.itemId, line.variantId, line.addonId);
  const addOn = line.addonId ? item.addOns?.find((row) => row.id === line.addonId) : undefined;
  const name = addOn ? `${item.name} — ${addOn.name}` : item.name;
  return {
    ...line,
    toppingIds: line.itemId === "cheese" ? normalizeCheeseToppings(line.toppingIds) : line.toppingIds,
    name,
    variantLabel: variant.label,
    toppingNames,
    unitPriceCents: unit,
    lineTotalCents: lineTotalCents(unit, line.quantity),
  };
}

export function orderItemTitle(line: PricedInquiryLine): string {
  return line.itemId === "cheese" ? "Cheese Pizza" : line.name;
}

export function orderItemDetail(line: PricedInquiryLine): string {
  const size = line.variantLabel.replaceAll('"', "″");
  if (line.toppingNames.length > 0) return `${size}, ${line.toppingNames.join(", ")}`;
  return size;
}

export function orderItemBullet(line: PricedInquiryLine): string {
  return `${line.quantity} × ${orderItemTitle(line)} (${orderItemDetail(line)}) — ${formatMoney(line.unitPriceCents)} each — ${formatMoney(line.lineTotalCents)}`;
}

export function inquirySubtotalCents(lines: InquiryLine[]): number {
  return lines.reduce((sum, line) => sum + priceInquiryLine(line).lineTotalCents, 0);
}

export function minimumWarnings(lines: InquiryLine[]): string[] {
  const warnings: string[] = [];
  const priced = lines.map(priceInquiryLine);
  for (const line of priced) {
    if (line.addonId) continue;
    const variant = getVariant(getItem(line.itemId), line.variantId);
    if (variant.minimumQuantity && line.quantity < variant.minimumQuantity) {
      warnings.push(
        `${line.name} is below the printed minimum of ${variant.minimumQuantity} dozen.`,
      );
    }
  }

  for (const category of menuCategories) {
    if (!category.combinedMinimum) continue;
    const quantity = lines
      .filter((line) => !line.addonId && categoryOf(line.itemId)?.id === category.id)
      .reduce((sum, line) => sum + line.quantity, 0);
    if (quantity > 0 && quantity < category.combinedMinimum) {
      warnings.push(
        `${category.name}: the menu says minimum order of ${category.combinedMinimum} pizzas. This summary has ${quantity}.`,
      );
    }
  }
  return warnings;
}

export type DeliveryDetails = {
  fullName: string;
  phone: string;
  location: string;
  date: string;
  time: string;
  groupSize: string;
  notes: string;
};

export type CateringEmail = {
  to: string;
  subject: string;
  body: string;
  text: string;
};

export function formatDeliveryDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return "";
  }
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDeliveryTime(value: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return "";
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 > 23 || minute > 59) return "";
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour = hour24 % 12 || 12;
  return `${hour}:${match[2]} ${suffix}`;
}

export function buildCateringEmail(lines: InquiryLine[], details: DeliveryDetails): CateringEmail {
  const priced = lines.map(priceInquiryLine);
  const subtotal = priced.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const dateLabel = formatDeliveryDate(details.date);
  const timeLabel = formatDeliveryTime(details.time);
  const subject = `Catering delivery order for ${dateLabel}`;
  const rows = [
    "Hi Gigio’s team,",
    "",
    "I’d like to place a catering order for delivery.",
    "",
    "Items:",
    ...(priced.length ? priced.map((line) => `- ${orderItemBullet(line)}`) : ["- none selected yet"]),
    "",
    `Estimated menu subtotal: ${formatMoney(subtotal)}`,
    "",
    `Delivery location: ${details.location.trim()}`,
    `Delivery date: ${dateLabel}`,
    `Preferred delivery time: ${timeLabel} (Evanston time)`,
    `Contact number: ${details.phone.trim()}`,
  ];
  const groupSize = details.groupSize.trim();
  if (groupSize) rows.push("", `Group size: ${groupSize}`);
  const notes = details.notes.trim();
  if (notes) rows.push("", `Notes for the restaurant: ${notes}`);
  rows.push(
    "",
    "Could you please confirm availability for that date and time, the total including tax and delivery, and how I can pay?",
    "",
    "Thank you,",
    details.fullName.trim(),
  );
  const body = rows.join("\n");
  const text = `To: ${restaurant.emailPrinted}\nSubject: ${subject}\n\n${body}`;
  return { to: restaurant.emailPrinted, subject, body, text };
}

export function cateringMailto(email: CateringEmail): string {
  return `mailto:${email.to}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.body)}`;
}

export function deliveryFieldErrors(
  details: DeliveryDetails,
  itemCount: number,
): Partial<Record<"fullName" | "phone" | "location" | "date" | "time" | "items", string>> {
  const errors: Partial<Record<"fullName" | "phone" | "location" | "date" | "time" | "items", string>> = {};
  if (itemCount < 1) errors.items = "Add at least one item from the menu.";
  if (!details.fullName.trim()) errors.fullName = "Enter your full name.";
  if (details.phone.replace(/\D/g, "").length < 10) {
    errors.phone = "Enter a contact number with at least 10 digits.";
  }
  if (!details.location.trim()) errors.location = "Enter the street address, building, and room or suite.";
  if (!formatDeliveryDate(details.date)) errors.date = "Choose a delivery date.";
  if (!formatDeliveryTime(details.time)) errors.time = "Choose a preferred delivery time.";
  return errors;
}
