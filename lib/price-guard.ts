import type { Facts } from "@/lib/facts";
import { allEntries, unitPriceCents } from "@/lib/menu";
import { formatMoney, parseDollarsToCents } from "@/lib/money";
import type { Plan } from "@/lib/planner";

export function collectAllowedCents(facts: Facts, plan: Plan | null): Set<number> {
  const allowed = new Set<number>();
  const add = (cents: number) => {
    if (Number.isInteger(cents) && cents >= 0) allowed.add(cents);
  };

  for (const { item } of allEntries()) {
    for (const variant of item.variants) {
      for (let quantity = 1; quantity <= 40; quantity += 1) {
        add(variant.priceCents * quantity);
      }
    }
    for (const addOn of item.addOns ?? []) {
      for (const price of Object.values(addOn.priceCentsByVariant)) {
        for (let quantity = 1; quantity <= 20; quantity += 1) {
          add(price * quantity);
        }
      }
    }
  }

  if (facts.budgetCents != null) add(facts.budgetCents);
  if (plan) {
    add(plan.subtotalCents);
    for (const line of plan.lines) {
      add(line.unitPriceCents);
      add(line.lineTotalCents);
    }
  }
  return allowed;
}

export function replyPricesAreAllowed(text: string, allowed: Set<number>): boolean {
  const matches = text.match(/\$\s*\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?/g) ?? [];
  return matches.every((raw) => {
    const cents = parseDollarsToCents(raw);
    return cents != null && allowed.has(cents);
  });
}

export function moneyMention(cents: number): string {
  return formatMoney(cents);
}

export function variantUnit(itemId: string, variantId: string, addOnId?: string | null) {
  return unitPriceCents(itemId, variantId, addOnId);
}
