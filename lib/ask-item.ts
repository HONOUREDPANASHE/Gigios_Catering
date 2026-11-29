import type { MenuItem } from "@/data/menu";
import type { InquiryLine } from "@/lib/inquiry";
import { cheeseToppingNames } from "@/lib/menu";
import { formatMoney } from "@/lib/money";

// The question the menu sends into the replacement chatbot. It names the item and the
// published prices from this site's menu, plus any quantities already selected.
export function askAboutItemMessage(item: MenuItem, inquiry: InquiryLine[]): string {
  const prices = item.variants
    .map((variant) => {
      const pieces = variant.pieces ? `, ${variant.pieces} pieces` : "";
      return `${variant.label} ${formatMoney(variant.priceCents)}${pieces}`;
    })
    .join("; ");
  const selected = inquiry
    .filter((line) => line.itemId === item.id)
    .map((line) => {
      const variant = item.variants.find((row) => row.id === line.variantId);
      const label = variant?.label ?? line.variantId;
      const toppings = line.itemId === "cheese" ? cheeseToppingNames(line.toppingIds) : [];
      const extra = toppings.length > 0 ? `, ${toppings.join(", ")}` : "";
      return `${line.quantity} × ${item.name} (${label}${extra})`;
    });
  const parts = [
    `Tell me about ${item.name} on the catering menu.`,
    item.description ?? "",
    `Published sizes and prices: ${prices}.`,
  ];
  if (selected.length > 0) {
    parts.push(`Already selected on this page: ${selected.join(", ")}.`);
  }
  return parts.filter(Boolean).join(" ");
}
