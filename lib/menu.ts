import {
  categoryForItem,
  cheeseToppings,
  menuCategories,
  type CheeseToppingId,
  type MenuAddOn,
  type MenuCategory,
  type MenuItem,
  type MenuVariant,
} from "@/data/menu";
import { formatMoney } from "@/lib/money";

export type MenuEntry = { category: MenuCategory; item: MenuItem };

const entries: MenuEntry[] = menuCategories.flatMap((category) =>
  category.items.map((item) => ({ category, item })),
);

export function allEntries(): MenuEntry[] {
  return entries;
}

export function getItem(itemId: string): MenuItem {
  const entry = entries.find((row) => row.item.id === itemId);
  if (!entry) throw new Error(`Unknown menu item: ${itemId}`);
  return entry.item;
}

export function getEntry(itemId: string): MenuEntry {
  const entry = entries.find((row) => row.item.id === itemId);
  if (!entry) throw new Error(`Unknown menu item: ${itemId}`);
  return entry;
}

export function getVariant(item: MenuItem, variantId: string): MenuVariant {
  const variant = item.variants.find((row) => row.id === variantId);
  if (!variant) {
    throw new Error(`Unknown variant ${variantId} on ${item.id}`);
  }
  return variant;
}

export function getAddOn(item: MenuItem, addOnId: string): MenuAddOn {
  const addOn = item.addOns?.find((row) => row.id === addOnId);
  if (!addOn) throw new Error(`Unknown add-on ${addOnId} on ${item.id}`);
  return addOn;
}

/** Drops blanks, unknowns, and duplicates. Order follows the printed party-pizza toppings. */
export function normalizeCheeseToppings(ids: readonly string[] | undefined): CheeseToppingId[] {
  const selected = new Set((ids ?? []).map((id) => id.trim()).filter(Boolean));
  return cheeseToppings.filter((topping) => selected.has(topping.id)).map((topping) => topping.id);
}

export function cheeseToppingNames(ids: readonly string[] | undefined): string[] {
  const selected = new Set(normalizeCheeseToppings(ids));
  return cheeseToppings.filter((topping) => selected.has(topping.id)).map((topping) => topping.name);
}

export function cheeseToppingUnitCents(variantId: string, toppingIds: readonly string[] | undefined): number {
  const item = getItem("cheese");
  const base = getVariant(item, variantId).priceCents;
  const each = getAddOn(item, "extra-topping").priceCentsByVariant[variantId];
  if (each == null) throw new Error(`Cheese topping has no price for ${variantId}`);
  return base + normalizeCheeseToppings(toppingIds).length * each;
}

export function unitPriceCents(
  itemId: string,
  variantId: string,
  addOnId?: string | null,
): number {
  const item = getItem(itemId);
  if (addOnId) {
    const addOn = getAddOn(item, addOnId);
    const price = addOn.priceCentsByVariant[variantId];
    if (price == null) {
      throw new Error(`Add-on ${addOnId} has no price for ${variantId}`);
    }
    return price;
  }
  return getVariant(item, variantId).priceCents;
}

export function priceLabel(item: MenuItem): string {
  return item.variants
    .map((variant) => `${variant.label} ${formatMoney(variant.priceCents)}`)
    .join(" · ");
}

export function searchMenu(query: string): MenuEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  return entries.filter(({ category, item }) => {
    const haystack = [
      category.name,
      category.intro ?? "",
      item.name,
      item.description ?? "",
      ...item.variants.flatMap((variant) => [
        variant.label,
        variant.detail ?? "",
      ]),
      ...(item.addOns?.map((addOn) => addOn.name) ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
}

const aliases: { itemId: string; pattern: RegExp }[] = [
  { itemId: "gigios-special", pattern: /gigio'?s special|\bspecial pizza\b/i },
  { itemId: "meat-lovers", pattern: /meat lovers?/i },
  { itemId: "vegetarian", pattern: /\bvegetarian pizza\b|\bveggie pizza\b/i },
  { itemId: "cheese", pattern: /\bcheese pizza\b|\bplain cheese\b/i },
  { itemId: "italian-beef", pattern: /italian beef/i },
  { itemId: "chicken-parm", pattern: /chicken parm/i },
  { itemId: "italian-sausage", pattern: /italian sausage/i },
  { itemId: "hamburger", pattern: /\bhamburgers?\b|\bburgers?\b/i },
  { itemId: "meatball", pattern: /meatballs?/i },
  { itemId: "hand-cut-fries", pattern: /\bfries\b/i },
  { itemId: "onion-rings", pattern: /onion rings/i },
  { itemId: "mozzarella-sticks", pattern: /mozzarella|mozz sticks/i },
  { itemId: "chicken-tenders", pattern: /chicken tenders|\btenders\b/i },
  { itemId: "chicken-wings", pattern: /chicken wings|\bwings\b/i },
  { itemId: "beef-or-chicken", pattern: /taco bar|beef or chicken/i },
  { itemId: "steak-or-al-pastor", pattern: /al pastor|steak taco/i },
  { itemId: "chicken-noodle", pattern: /chicken noodle/i },
  { itemId: "chili", pattern: /\bchili\b/i },
  { itemId: "nutella-pizza", pattern: /nutella/i },
  { itemId: "brownie-tray", pattern: /brownies?/i },
  { itemId: "cookie-tray", pattern: /cookies?/i },
  { itemId: "garden-salad", pattern: /garden salad/i },
  { itemId: "caesar-salad", pattern: /caesar/i },
  { itemId: "pollo-chopped-salad", pattern: /pollo|chopped salad/i },
  { itemId: "disposable-flatware", pattern: /flatware|forks|plates/i },
  { itemId: "soda-2-liter", pattern: /2-liter|two-liter|2 liter/i },
  { itemId: "soda-6-pack", pattern: /6 pack|six pack|soda cans/i },
  { itemId: "ice", pattern: /\bice\b/i },
];

export function findMentionedItemIds(text: string): string[] {
  const found = new Set<string>();
  const normalized = normalize(text);
  for (const { item } of entries) {
    const name = normalize(item.name);
    if (name.length >= 8) {
      if (normalized.includes(name)) found.add(item.id);
      continue;
    }
    const pattern = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (pattern.test(normalized)) found.add(item.id);
  }
  for (const alias of aliases) {
    if (alias.pattern.test(text)) found.add(alias.itemId);
  }
  return [...found];
}

export function itemExists(itemId: string): boolean {
  return entries.some((entry) => entry.item.id === itemId);
}

export function categoryOf(itemId: string): MenuCategory | undefined {
  return categoryForItem(itemId);
}
