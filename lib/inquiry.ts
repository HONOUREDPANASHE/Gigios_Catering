import { menuCategories } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { categoryOf, getItem, getVariant, unitPriceCents } from "@/lib/menu";
import { formatMoney, lineTotalCents } from "@/lib/money";

export type InquiryLine = {
  itemId: string;
  variantId: string;
  addonId: string | null;
  quantity: number;
};

export type PricedInquiryLine = InquiryLine & {
  name: string;
  variantLabel: string;
  unitPriceCents: number;
  lineTotalCents: number;
};

export function priceInquiryLine(line: InquiryLine): PricedInquiryLine {
  const item = getItem(line.itemId);
  const variant = getVariant(item, line.variantId);
  const unit = unitPriceCents(line.itemId, line.variantId, line.addonId);
  const addOn = line.addonId
    ? item.addOns?.find((row) => row.id === line.addonId)
    : undefined;
  const name = addOn ? `${item.name} — ${addOn.name}` : item.name;
  return {
    ...line,
    name,
    variantLabel: variant.label,
    unitPriceCents: unit,
    lineTotalCents: lineTotalCents(unit, line.quantity),
  };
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

export function buildInquirySummary(input: {
  lines: InquiryLine[];
  groupSize: number | null;
  budgetCents: number | null;
  occasion: string;
  notes: string;
}): string {
  const priced = input.lines.map(priceInquiryLine);
  const subtotal = priced.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const warnings = minimumWarnings(input.lines);
  const rows = [
    `${restaurant.possessive} Pizza — catering inquiry summary`,
    "Planning summary only. This is not an order, a reservation, or a confirmed quote.",
    "",
  ];
  if (input.groupSize) rows.push(`Group size: ${input.groupSize}`);
  if (input.budgetCents != null) {
    rows.push(`Budget noted by the customer: ${formatMoney(input.budgetCents)}`);
  }
  const occasion = input.occasion.trim();
  if (occasion) rows.push(`Occasion: ${occasion}`);
  const notes = input.notes.trim();
  if (notes) rows.push(`Notes: ${notes}`);
  rows.push("");
  if (priced.length === 0) {
    rows.push("Items: none selected yet.");
  } else {
    rows.push("Items:");
    for (const line of priced) {
      rows.push(
        `- ${line.quantity} × ${line.name} (${line.variantLabel}) — ${formatMoney(line.unitPriceCents)} each — ${formatMoney(line.lineTotalCents)}`,
      );
    }
    rows.push("");
    rows.push(`Estimated menu subtotal: ${formatMoney(subtotal)}`);
  }
  rows.push(
    "Taxes, delivery, and other charges are not included. The catering menu says additional fees apply outside the delivery radius and does not list those amounts.",
  );
  if (warnings.length) {
    rows.push("");
    rows.push("Menu notes:");
    for (const warning of warnings) rows.push(`- ${warning}`);
  }
  rows.push("");
  rows.push("Restaurant contact, from the catering menu:");
  rows.push(restaurant.phoneDisplay);
  rows.push(restaurant.emailPrinted);
  rows.push(restaurant.addressPrinted);
  rows.push(restaurant.sameDay);
  rows.push(restaurant.delivery);
  return rows.join("\n");
}
