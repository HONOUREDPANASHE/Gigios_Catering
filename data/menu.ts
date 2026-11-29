/**
 * Gigio’s catering menu, transcribed from the supplied Catering & Events PDF.
 * Prices are integer cents. Edit this file to update the menu — the page and
 * the assistant both read it. See data/review-flags.ts for uncertain readings.
 */

export type ServeRange = { min: number; max: number };

export type MenuVariant = {
  id: string;
  label: string;
  priceCents: number;
  pieces?: number;
  serves?: ServeRange;
  detail?: string;
  minimumQuantity?: number;
};

export type MenuAddOn = {
  id: string;
  name: string;
  priceCentsByVariant: Record<string, number>;
  note?: string;
};

export type MenuItem = {
  id: string;
  name: string;
  description?: string;
  variants: MenuVariant[];
  addOns?: MenuAddOn[];
};

export type MenuCategory = {
  id: string;
  name: string;
  intro?: string;
  /** Printed minimum that applies across the category, not per item. */
  combinedMinimum?: number;
  combinedMinimumDetail?: string;
  items: MenuItem[];
};

const extraToppingNote =
  "Printed under Cheese as “Each extra topping +3 / +3.50.” The PDF does not print a separate topping list. The names below are the toppings already named on the other party pizzas.";

/** Toppings named on the other party pizzas in the catering menu. Cheese is the only item that can add them. */
export const cheeseToppings = [
  { id: "sausage", name: "Sausage" },
  { id: "mushrooms", name: "Mushrooms" },
  { id: "green-pepper", name: "Green pepper" },
  { id: "onions", name: "Onions" },
  { id: "pepperoni", name: "Pepperoni" },
  { id: "bacon", name: "Bacon" },
  { id: "genoa-salami", name: "Genoa salami" },
] as const;

export type CheeseToppingId = (typeof cheeseToppings)[number]["id"];

export const menuCategories: MenuCategory[] = [
  {
    id: "party-pizzas",
    name: "Party Pizzas",
    intro: "Our original thin crust. Minimum order of 3 pizzas.",
    combinedMinimum: 3,
    combinedMinimumDetail:
      "Minimum order of 3 pizzas. The menu does not say whether sizes or varieties can be mixed.",
    items: [
      {
        id: "cheese",
        name: "Cheese",
        variants: [
          { id: "16", label: '16"', priceCents: 1999 },
          { id: "18", label: '18"', priceCents: 2399 },
        ],
        addOns: [
          {
            id: "extra-topping",
            name: "Extra topping",
            priceCentsByVariant: { "16": 300, "18": 350 },
            note: extraToppingNote,
          },
        ],
      },
      {
        id: "gigios-special",
        name: "Gigio's Special",
        description: "Sausage, mushrooms, green pepper & onions.",
        variants: [
          { id: "16", label: '16"', priceCents: 2999 },
          { id: "18", label: '18"', priceCents: 3299 },
        ],
      },
      {
        id: "vegetarian",
        name: "Vegetarian",
        description: "Mushrooms, onion, green peppers.",
        variants: [
          { id: "16", label: '16"', priceCents: 2699 },
          { id: "18", label: '18"', priceCents: 3199 },
        ],
      },
      {
        id: "meat-lovers",
        name: "Meat Lovers",
        description: "Sausage, pepperoni, bacon, Genoa salami.",
        variants: [
          { id: "16", label: '16"', priceCents: 3299 },
          { id: "18", label: '18"', priceCents: 3499 },
        ],
      },
    ],
  },
  {
    id: "sandwich-trays",
    name: "Sandwich Trays",
    intro: "Cut slider-size, by the dozen. Minimum 2 dozen per item.",
    items: [
      {
        id: "italian-beef",
        name: "Italian Beef",
        description: "Thinly sliced house-made beef, served with jus.",
        variants: [
          {
            id: "dozen",
            label: "Per dozen",
            priceCents: 4800,
            minimumQuantity: 2,
            detail: "Slider-size. Minimum 2 dozen.",
          },
        ],
      },
      {
        id: "chicken-parm",
        name: "Chicken Parm",
        description: "Panko-breaded chicken, mozzarella, marinara.",
        variants: [
          {
            id: "dozen",
            label: "Per dozen",
            priceCents: 5400,
            minimumQuantity: 2,
            detail: "Slider-size. Minimum 2 dozen.",
          },
        ],
      },
      {
        id: "italian-sausage",
        name: "Italian Sausage",
        description: "Char-grilled mild sausage.",
        variants: [
          {
            id: "dozen",
            label: "Per dozen",
            priceCents: 3800,
            minimumQuantity: 2,
            detail: "Slider-size. Minimum 2 dozen.",
          },
        ],
      },
      {
        id: "hamburger",
        name: "Hamburger",
        description: "1/3 lb patties, lettuce, tomato, onion, pickle.",
        variants: [
          {
            id: "dozen",
            label: "Per dozen",
            priceCents: 4800,
            minimumQuantity: 2,
            detail: "Slider-size. Minimum 2 dozen.",
          },
        ],
      },
      {
        id: "meatball",
        name: "Meatball",
        description: "House-made pork & beef meatballs, marinara.",
        variants: [
          {
            id: "dozen",
            label: "Per dozen",
            priceCents: 4800,
            minimumQuantity: 2,
            detail: "Slider-size. Minimum 2 dozen.",
          },
        ],
      },
    ],
  },
  {
    id: "sides",
    name: "Sides",
    intro: "Prices shown half pan / full pan.",
    items: [
      {
        id: "hand-cut-fries",
        name: "Hand-Cut Fries",
        variants: [
          { id: "half", label: "Half pan", priceCents: 3500 },
          { id: "full", label: "Full pan", priceCents: 6500 },
        ],
      },
      {
        id: "onion-rings",
        name: "Onion Rings",
        variants: [
          { id: "half", label: "Half pan", priceCents: 4200 },
          { id: "full", label: "Full pan", priceCents: 7800 },
        ],
      },
      {
        id: "mozzarella-sticks",
        name: "Mozzarella Sticks",
        variants: [
          { id: "half", label: "Half pan", priceCents: 5500, pieces: 50 },
          { id: "full", label: "Full pan", priceCents: 10000, pieces: 100 },
        ],
      },
      {
        id: "chicken-tenders",
        name: "Chicken Tenders",
        variants: [
          { id: "half", label: "Half pan", priceCents: 6000, pieces: 30 },
          { id: "full", label: "Full pan", priceCents: 11000, pieces: 60 },
        ],
      },
      {
        id: "chicken-wings",
        name: "Chicken Wings",
        description: "Buffalo or BBQ.",
        variants: [
          {
            id: "half",
            label: "Half pan",
            priceCents: 7000,
            pieces: 50,
            detail: "Buffalo or BBQ.",
          },
          {
            id: "full",
            label: "Full pan",
            priceCents: 13000,
            pieces: 100,
            detail: "Buffalo or BBQ.",
          },
        ],
      },
    ],
  },
  {
    id: "taco-bar",
    name: "South of the Border Taco Bar",
    intro:
      "Includes rice, beans, lettuce, tomato, cilantro, cheese, sour cream.",
    items: [
      {
        id: "beef-or-chicken",
        name: "Beef or Chicken",
        variants: [
          { id: "half", label: "Half tray", priceCents: 6000 },
          { id: "full", label: "Full tray", priceCents: 11000 },
        ],
      },
      {
        id: "steak-or-al-pastor",
        name: "Steak or Al Pastor",
        variants: [
          { id: "half", label: "Half tray", priceCents: 7000 },
          { id: "full", label: "Full tray", priceCents: 13000 },
        ],
      },
    ],
  },
  {
    id: "soup",
    name: "Soup",
    intro: "By the gallon. Serves 12–15.",
    items: [
      {
        id: "chicken-noodle",
        name: "Chicken Noodle",
        description: "Homemade.",
        variants: [
          {
            id: "gallon",
            label: "Gallon",
            priceCents: 5000,
            serves: { min: 12, max: 15 },
          },
        ],
      },
      {
        id: "chili",
        name: "Chili",
        variants: [
          {
            id: "gallon",
            label: "Gallon",
            priceCents: 4500,
            serves: { min: 12, max: 15 },
          },
        ],
      },
    ],
  },
  {
    id: "sweet-treats",
    name: "Sweet Treats",
    items: [
      {
        id: "nutella-pizza",
        name: "Nutella Pizza",
        description: '14" thin crust, Nutella, powdered sugar.',
        variants: [{ id: "14", label: '14"', priceCents: 1900 }],
      },
      {
        id: "brownie-tray",
        name: "Brownie Tray",
        variants: [
          {
            id: "half",
            label: "Half tray",
            priceCents: 3000,
            pieces: 12,
            detail: "12 brownies.",
          },
          {
            id: "full",
            label: "Full tray",
            priceCents: 6000,
            pieces: 24,
            detail: "24 brownies.",
          },
        ],
      },
      {
        id: "cookie-tray",
        name: "Cookie Tray",
        variants: [
          {
            id: "half",
            label: "Half tray",
            priceCents: 3000,
            pieces: 12,
            detail: "12 cookies.",
          },
          {
            id: "full",
            label: "Full tray",
            priceCents: 6000,
            pieces: 24,
            detail: "24 cookies.",
          },
        ],
      },
    ],
  },
  {
    id: "salads",
    name: "Salads",
    intro:
      "Dressings: Italian, Ranch, Caesar, Balsamic Vinaigrette. Half pan serves 10–12. Full pan serves 20–25. Prices shown half / full.",
    items: [
      {
        id: "garden-salad",
        name: "Garden Salad",
        description:
          "Romaine, iceberg, cherry tomatoes, cucumber, radish, carrot.",
        variants: [
          {
            id: "half",
            label: "Half pan",
            priceCents: 4500,
            serves: { min: 10, max: 12 },
          },
          {
            id: "full",
            label: "Full pan",
            priceCents: 8500,
            serves: { min: 20, max: 25 },
          },
        ],
        addOns: [
          {
            id: "grilled-chicken",
            name: "Add Grilled Chicken",
            priceCentsByVariant: { half: 2500, full: 4500 },
          },
          {
            id: "steak",
            name: "Add Steak",
            priceCentsByVariant: { half: 3000, full: 5500 },
          },
        ],
      },
      {
        id: "caesar-salad",
        name: "Caesar Salad",
        description: "Romaine, parmesan, croutons, caesar dressing.",
        variants: [
          {
            id: "half",
            label: "Half pan",
            priceCents: 4800,
            serves: { min: 10, max: 12 },
          },
          {
            id: "full",
            label: "Full pan",
            priceCents: 9000,
            serves: { min: 20, max: 25 },
          },
        ],
        addOns: [
          {
            id: "grilled-chicken",
            name: "Add Grilled Chicken",
            priceCentsByVariant: { half: 2500, full: 4500 },
          },
        ],
      },
      {
        id: "pollo-chopped-salad",
        name: "Pollo Chopped Salad",
        description: "Grilled chicken, bacon, blue cheese, penne, raisins.",
        variants: [
          {
            id: "half",
            label: "Half pan",
            priceCents: 7500,
            serves: { min: 10, max: 12 },
          },
          {
            id: "full",
            label: "Full pan",
            priceCents: 14000,
            serves: { min: 20, max: 25 },
          },
        ],
      },
    ],
  },
  {
    id: "extras",
    name: "Extra Stuff",
    items: [
      {
        id: "disposable-flatware",
        name: "Disposable Flatware",
        variants: [{ id: "person", label: "Per person", priceCents: 100 }],
      },
      {
        id: "soda-2-liter",
        name: "2-Liter Soda",
        description: "Coke, Diet Coke, Sprite.",
        variants: [{ id: "each", label: "Each", priceCents: 400 }],
      },
      {
        id: "soda-6-pack",
        name: "6 Pack Soda Cans",
        description: "Coke, Diet Coke, Sprite.",
        variants: [{ id: "each", label: "Each", priceCents: 1000 }],
      },
      {
        id: "ice",
        name: "10 lb Bag of Ice",
        variants: [{ id: "each", label: "Each", priceCents: 300 }],
      },
    ],
  },
];

function assertMenu(categories: MenuCategory[]) {
  const itemIds = new Set<string>();
  const categoryIds = new Set<string>();
  for (const category of categories) {
    if (categoryIds.has(category.id)) {
      throw new Error(`Duplicate category id: ${category.id}`);
    }
    categoryIds.add(category.id);
    if (category.items.length === 0) {
      throw new Error(`Category ${category.id} has no items.`);
    }
    for (const item of category.items) {
      if (itemIds.has(item.id)) throw new Error(`Duplicate item id: ${item.id}`);
      itemIds.add(item.id);
      if (item.variants.length === 0) {
        throw new Error(`Item ${item.id} has no variants.`);
      }
      const variantIds = new Set<string>();
      for (const variant of item.variants) {
        if (variantIds.has(variant.id)) {
          throw new Error(`Duplicate variant ${variant.id} on ${item.id}`);
        }
        variantIds.add(variant.id);
        if (!Number.isInteger(variant.priceCents) || variant.priceCents <= 0) {
          throw new Error(`Invalid price on ${item.id} ${variant.id}`);
        }
        if (variant.serves && variant.serves.max < variant.serves.min) {
          throw new Error(`Invalid serving range on ${item.id}`);
        }
      }
      for (const addOn of item.addOns ?? []) {
        for (const variantId of Object.keys(addOn.priceCentsByVariant)) {
          if (!variantIds.has(variantId)) {
            throw new Error(
              `Add-on ${addOn.id} on ${item.id} references unknown variant ${variantId}`,
            );
          }
          const price = addOn.priceCentsByVariant[variantId];
          if (!Number.isInteger(price) || price <= 0) {
            throw new Error(`Invalid add-on price on ${item.id} ${addOn.id}`);
          }
        }
      }
    }
  }
}

assertMenu(menuCategories);

export function categoryForItem(itemId: string): MenuCategory | undefined {
  return menuCategories.find((category) =>
    category.items.some((item) => item.id === itemId),
  );
}
