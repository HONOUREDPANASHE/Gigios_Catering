import type { Facts } from "@/lib/facts";
import { getEntry, getItem, getVariant, unitPriceCents } from "@/lib/menu";
import { formatMoney, lineTotalCents } from "@/lib/money";

export type PlanFocus =
  | "general"
  | "pizza"
  | "vegetarian"
  | "sandwiches"
  | "taco"
  | "soup"
  | "sweets"
  | "salad";

export type PlannerInput = Facts & {
  focus: PlanFocus;
  sandwichItemId?: string;
  saladItemId?: string;
  soupItemId?: string;
  tacoItemId?: string;
  wantsFullTray?: boolean;
  includeCookies?: boolean;
  includeBrownies?: boolean;
  includeFries?: boolean;
  saladProtein?: "chicken" | "steak" | null;
};

export type PlanLine = {
  itemId: string;
  variantId: string;
  addonId: string | null;
  name: string;
  variantLabel: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  note: string;
};

export type Plan = {
  id: string;
  lines: PlanLine[];
  subtotalCents: number;
  withinBudget: boolean | null;
  budgetCents: number | null;
  groupSize: number | null;
  gaps: string[];
  assumptions: string[];
};

const PIZZA_SERVING_GAP =
  "The catering menu does not say how many people a party pizza serves, so these pizzas are not presented as a full meal for the group. Party pizzas have a printed minimum of 3.";

function makeLine(
  itemId: string,
  variantId: string,
  quantity: number,
  note: string,
  addonId?: string,
): PlanLine {
  const item = getItem(itemId);
  const variant = getVariant(item, variantId);
  const minimum = variant.minimumQuantity ?? 1;
  const safeQuantity = Math.max(quantity, minimum);
  if (addonId) {
    const addOn = item.addOns?.find((row) => row.id === addonId);
    if (!addOn) throw new Error(`Missing add-on ${addonId}`);
    const unit = unitPriceCents(itemId, variantId, addonId);
    return {
      itemId,
      variantId,
      addonId,
      name: `${item.name} — ${addOn.name}`,
      variantLabel: variant.label,
      quantity: safeQuantity,
      unitPriceCents: unit,
      lineTotalCents: lineTotalCents(unit, safeQuantity),
      note,
    };
  }
  return {
    itemId,
    variantId,
    addonId: null,
    name: item.name,
    variantLabel: variant.label,
    quantity: safeQuantity,
    unitPriceCents: variant.priceCents,
    lineTotalCents: lineTotalCents(variant.priceCents, safeQuantity),
    note,
  };
}

function saladChoice(groupSize: number | null, itemId: string) {
  const item = getItem(itemId);
  const half = getVariant(item, "half");
  const full = getVariant(item, "full");
  if (groupSize == null) {
    return {
      variantId: "half",
      quantity: 1,
      note: `Half pan serves ${half.serves?.min}–${half.serves?.max}. No group size was given, so this is not matched to a guest count. A full pan serves ${full.serves?.min}–${full.serves?.max}.`,
    };
  }
  if (groupSize <= 12) {
    return {
      variantId: "half",
      quantity: 1,
      note: `Half pan is published as serving ${half.serves?.min}–${half.serves?.max}, which includes a group of ${groupSize}.`,
    };
  }
  if (groupSize <= 19) {
    return {
      variantId: "full",
      quantity: 1,
      note: `A half pan serves ${half.serves?.min}–${half.serves?.max}, which is short of ${groupSize}. The next published size is a full pan (serves ${full.serves?.min}–${full.serves?.max}). The menu has no size between those ranges, so the full pan is the next size up and is not a confirmed match for ${groupSize} guests.`,
    };
  }
  if (groupSize <= 25) {
    return {
      variantId: "full",
      quantity: 1,
      note: `Full pan is published as serving ${full.serves?.min}–${full.serves?.max}, which includes a group of ${groupSize}.`,
    };
  }
  const quantity = Math.ceil(groupSize / (full.serves?.min ?? 20));
  return {
    variantId: "full",
    quantity,
    note: `One full pan serves ${full.serves?.min}–${full.serves?.max}. ${quantity} full pans are counted from the low end of that range (${full.serves?.min}), which covers at least ${quantity * (full.serves?.min ?? 20)} servings.`,
  };
}

function gallonChoice(groupSize: number | null, itemId: string) {
  const item = getItem(itemId);
  const gallon = getVariant(item, "gallon");
  const min = gallon.serves?.min ?? 12;
  const max = gallon.serves?.max ?? 15;
  if (groupSize == null) {
    return {
      quantity: 1,
      note: `A gallon is published as serving ${min}–${max}. No group size was given, so this is one gallon, not a guest estimate.`,
    };
  }
  if (groupSize < min) {
    return {
      quantity: 1,
      note: `A gallon serves ${min}–${max}, which is more than a group of ${groupSize}. The menu doesn’t sell a smaller catering size.`,
    };
  }
  if (groupSize <= max) {
    return {
      quantity: 1,
      note: `A gallon is published as serving ${min}–${max}, which includes a group of ${groupSize}.`,
    };
  }
  const quantity = Math.ceil(groupSize / min);
  return {
    quantity,
    note: `One gallon serves ${min}–${max}, which is short of ${groupSize}. ${quantity} gallons use the low end of that range (${min}) and cover ${quantity * min}–${quantity * max} servings.`,
  };
}

function pieceTray(
  itemId: string,
  groupSize: number | null,
  noun: string,
): { variantId: string; quantity: number; note: string; gap?: string } {
  const item = getItem(itemId);
  const half = getVariant(item, "half");
  const full = getVariant(item, "full");
  const halfPieces = half.pieces ?? 0;
  const fullPieces = full.pieces ?? 0;
  if (groupSize == null) {
    return {
      variantId: "half",
      quantity: 1,
      note: `Half tray is ${halfPieces} ${noun}. No group size was given, so this is not matched to a guest count. A full tray is ${fullPieces} ${noun}.`,
    };
  }
  if (groupSize <= halfPieces) {
    return {
      variantId: "half",
      quantity: 1,
      note: `Half tray is ${halfPieces} ${noun}. That is at least one per person for a group of ${groupSize}. The menu does not describe the size of each piece.`,
    };
  }
  if (groupSize <= fullPieces) {
    return {
      variantId: "full",
      quantity: 1,
      note: `Full tray is ${fullPieces} ${noun}. That is at least one per person for a group of ${groupSize}, with ${fullPieces - groupSize} left over if you count one each. The menu does not describe the size of each piece.`,
    };
  }
  const quantity = Math.ceil(groupSize / fullPieces);
  const pieces = quantity * fullPieces;
  return {
    variantId: "full",
    quantity,
    note: `${quantity} full trays are ${pieces} ${noun} (${fullPieces} per tray). That is at least one per person for a group of ${groupSize}. The menu does not describe the size of each piece.`,
  };
}

type Candidate = { line: PlanLine; required: boolean };

function fit(
  candidates: Candidate[],
  budgetCents: number | null,
): { lines: PlanLine[]; withinBudget: boolean | null; dropped: PlanLine[] } {
  if (budgetCents == null) {
    return {
      lines: candidates.map((candidate) => candidate.line),
      withinBudget: null,
      dropped: [],
    };
  }
  const lines: PlanLine[] = [];
  const dropped: PlanLine[] = [];
  let total = 0;
  for (const candidate of candidates) {
    const next = total + candidate.line.lineTotalCents;
    if (next <= budgetCents) {
      lines.push(candidate.line);
      total = next;
      continue;
    }
    if (candidate.required && lines.length === 0) {
      lines.push(candidate.line);
      total = next;
      continue;
    }
    dropped.push(candidate.line);
  }
  if (lines.length === 0) {
    return { lines, withinBudget: false, dropped };
  }
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  return { lines, withinBudget: subtotal <= budgetCents, dropped };
}

function finish(
  input: PlannerInput,
  lines: PlanLine[],
  withinBudget: boolean | null,
  gaps: string[],
  assumptions: string[],
): Plan {
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const id = lines
    .map((line) => `${line.itemId}:${line.variantId}:${line.addonId ?? ""}:${line.quantity}`)
    .join("|");
  return {
    id: id || "empty",
    lines,
    subtotalCents,
    withinBudget,
    budgetCents: input.budgetCents,
    groupSize: input.groupSize,
    gaps,
    assumptions,
  };
}

function droppedNotes(dropped: PlanLine[], budgetCents: number): string[] {
  return dropped.map(
    (line) =>
      `${line.quantity} × ${line.name} (${line.variantLabel}) is ${formatMoney(line.lineTotalCents)} and was left off so the selection could stay within ${formatMoney(budgetCents)}.`,
  );
}

function proteinLine(
  saladItemId: string,
  variantId: string,
  protein: "chicken" | "steak",
): PlanLine | null {
  const item = getItem(saladItemId);
  const addonId = protein === "chicken" ? "grilled-chicken" : "steak";
  const addOn = item.addOns?.find((row) => row.id === addonId);
  if (!addOn || addOn.priceCentsByVariant[variantId] == null) return null;
  return makeLine(
    saladItemId,
    variantId,
    1,
    "Add-on price printed for this pan size. The menu does not say the add-on changes the serving count.",
    addonId,
  );
}

export function buildPlan(input: PlannerInput): Plan {
  const gaps: string[] = [];
  const assumptions: string[] = [];
  const budget = input.budgetCents;

  if (input.focus === "sandwiches") {
    const itemId = input.sandwichItemId ?? "italian-beef";
    const sandwich = makeLine(
      itemId,
      "dozen",
      2,
      "Slider-size, sold by the dozen. The menu requires a minimum of 2 dozen per item and does not say how many guests a dozen serves.",
    );
    gaps.push(
      "Sandwich trays do not have a published guest count, so this quantity is the printed minimum, not a headcount estimate.",
    );
    const candidates: Candidate[] = [{ line: sandwich, required: true }];
    if (input.groupSize || budget != null) {
      const choice = saladChoice(input.groupSize, "garden-salad");
      candidates.push({
        line: makeLine("garden-salad", choice.variantId, choice.quantity, choice.note),
        required: false,
      });
    }
    const fitted = fit(candidates, budget);
    if (budget != null) gaps.push(...droppedNotes(fitted.dropped, budget));
    assumptions.push(
      `Example sandwich is ${getItem(itemId).name}. Other trays have their own prices and the same 2-dozen minimum.`,
    );
    return finish(input, fitted.lines, fitted.withinBudget, gaps, assumptions);
  }

  if (input.focus === "taco") {
    const itemId = input.tacoItemId ?? "beef-or-chicken";
    const variantId = input.wantsFullTray ? "full" : "half";
    const taco = makeLine(
      itemId,
      variantId,
      1,
      "The menu lists half tray and full tray prices and does not say how many people either tray serves.",
    );
    gaps.push(
      "The taco bar has no published serving size. This tray is a price illustration, not a claim that it feeds the group.",
    );
    const other = getVariant(getItem(itemId), variantId === "half" ? "full" : "half");
    assumptions.push(
      `The other printed size of ${getItem(itemId).name} is ${other.label} at ${formatMoney(other.priceCents)}.`,
    );
    const candidates: Candidate[] = [{ line: taco, required: true }];
    const fitted = fit(candidates, budget);
    if (budget != null) gaps.push(...droppedNotes(fitted.dropped, budget));
    return finish(input, fitted.lines, fitted.withinBudget, gaps, assumptions);
  }

  if (input.focus === "soup") {
    const itemId = input.soupItemId ?? "chicken-noodle";
    const choice = gallonChoice(input.groupSize, itemId);
    const soup = makeLine(itemId, "gallon", choice.quantity, choice.note);
    const fitted = fit([{ line: soup, required: true }], budget);
    if (budget != null) gaps.push(...droppedNotes(fitted.dropped, budget));
    return finish(input, fitted.lines, fitted.withinBudget, gaps, assumptions);
  }

  if (input.focus === "sweets") {
    return sweetsPlan(input, gaps, assumptions);
  }

  if (input.focus === "salad") {
    const itemId = input.saladItemId ?? "garden-salad";
    const choice = saladChoice(input.groupSize, itemId);
    const salad = makeLine(itemId, choice.variantId, choice.quantity, choice.note);
    const lines = [salad];
    let subtotal = salad.lineTotalCents;
    if (input.saladProtein) {
      const extra = proteinLine(itemId, choice.variantId, input.saladProtein);
      if (!extra) {
        gaps.push(
          `The menu does not list ${input.saladProtein === "steak" ? "steak" : "grilled chicken"} as an add-on for ${getItem(itemId).name}.`,
        );
      } else if (budget == null || subtotal + extra.lineTotalCents <= budget) {
        lines.push(extra);
        subtotal += extra.lineTotalCents;
      } else {
        gaps.push(
          `${extra.name} is ${formatMoney(extra.lineTotalCents)} and was left off so the selection could stay within ${formatMoney(budget)}.`,
        );
      }
    }
    const within = budget == null ? null : subtotal <= budget;
    if (budget != null && subtotal > budget) {
      gaps.push(
        `${getItem(itemId).name} at the published size is ${formatMoney(subtotal)}, which is over ${formatMoney(budget)}.`,
      );
    }
    return finish(input, lines, within, gaps, assumptions);
  }

  return pizzaStylePlan(input, gaps, assumptions);
}

function sweetsPlan(input: PlannerInput, gaps: string[], assumptions: string[]): Plan {
  const wantCookies = input.includeCookies || !input.includeBrownies;
  const wantBrownies = input.includeBrownies;
  const candidates: Candidate[] = [];
  if (wantCookies) {
    const choice = pieceTray("cookie-tray", input.groupSize, "cookies");
    candidates.push({
      line: makeLine("cookie-tray", choice.variantId, choice.quantity, choice.note),
      required: true,
    });
  }
  if (wantBrownies) {
    const choice = pieceTray("brownie-tray", input.groupSize, "brownies");
    candidates.push({
      line: makeLine("brownie-tray", choice.variantId, choice.quantity, choice.note),
      required: !wantCookies,
    });
  }
  if (!input.includeCookies && !input.includeBrownies) {
    const brownie = getItem("brownie-tray");
    const half = getVariant(brownie, "half");
    const full = getVariant(brownie, "full");
    assumptions.push(
      `Brownie trays are printed at the same prices and piece counts: half tray ${formatMoney(half.priceCents)} for ${half.pieces} brownies, full tray ${formatMoney(full.priceCents)} for ${full.pieces} brownies.`,
    );
  }
  const nutella = getVariant(getItem("nutella-pizza"), "14");
  assumptions.push(
    `Nutella Pizza is a separate 14" pizza at ${formatMoney(nutella.priceCents)}. The menu does not say how many people it serves.`,
  );
  const fitted = fit(candidates, input.budgetCents);
  if (input.budgetCents != null) gaps.push(...droppedNotes(fitted.dropped, input.budgetCents));
  return finish(input, fitted.lines, fitted.withinBudget, gaps, assumptions);
}

function pizzaStylePlan(
  input: PlannerInput,
  gaps: string[],
  assumptions: string[],
): Plan {
  const pizzaId = input.focus === "vegetarian" ? "vegetarian" : "cheese";
  const pizza = makeLine(
    pizzaId,
    "16",
    3,
    input.focus === "vegetarian"
      ? "The menu names this pizza Vegetarian and lists mushrooms, onion, and green peppers. It does not say how many people a pizza serves. Quantity is the printed minimum of 3 pizzas."
      : "Quantity is the printed minimum of 3 pizzas. The menu does not say how many people a party pizza serves, and it does not say whether sizes or varieties can be mixed to reach 3.",
  );
  gaps.push(PIZZA_SERVING_GAP);

  const saladId = input.saladItemId ?? "garden-salad";
  const saladChoiceResult = saladChoice(input.groupSize, saladId);
  const salad = makeLine(
    saladId,
    saladChoiceResult.variantId,
    saladChoiceResult.quantity,
    saladChoiceResult.note,
  );

  if (input.focus === "vegetarian") {
    assumptions.push(
      "Garden salad lists romaine, iceberg, cherry tomatoes, cucumber, radish, and carrot. The menu does not label that salad vegetarian.",
    );
    assumptions.push(
      "Cheese pizza lists no meat toppings and is not labeled vegetarian. It was not included in this selection.",
    );
  }

  const candidates: Candidate[] = [];
  if (input.includeCookies) {
    const choice = pieceTray("cookie-tray", input.groupSize, "cookies");
    candidates.push({
      line: makeLine("cookie-tray", choice.variantId, choice.quantity, choice.note),
      required: true,
    });
  }
  if (input.includeBrownies) {
    const choice = pieceTray("brownie-tray", input.groupSize, "brownies");
    candidates.push({
      line: makeLine("brownie-tray", choice.variantId, choice.quantity, choice.note),
      required: !input.includeCookies,
    });
  }
  candidates.push({
    line: pizza,
    required: input.focus === "pizza" || input.focus === "vegetarian",
  });
  candidates.push({ line: salad, required: false });

  if (input.includeFries || (input.groupSize == null && input.budgetCents != null && input.focus === "general")) {
    candidates.push({
      line: makeLine(
        "hand-cut-fries",
        "half",
        1,
        "Half pan of hand-cut fries. The menu does not say how many people a pan serves.",
      ),
      required: false,
    });
  }

  const fitted = fit(candidates, input.budgetCents);
  if (input.budgetCents != null) gaps.push(...droppedNotes(fitted.dropped, input.budgetCents));

  const lines = [...fitted.lines];
  if (input.saladProtein && input.focus !== "vegetarian") {
    const saladLine = lines.find((line) => line.itemId === saladId && line.addonId == null);
    if (!saladLine) {
      gaps.push("The salad was not included, so the protein add-on was not added.");
    } else {
      const extra = proteinLine(saladId, saladLine.variantId, input.saladProtein);
      if (!extra) {
        gaps.push(
          `The menu does not list that add-on for ${getItem(saladId).name}. Steak is printed on the garden salad only.`,
        );
      } else {
        const subtotal = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
        if (input.budgetCents == null || subtotal + extra.lineTotalCents <= input.budgetCents) {
          lines.push(extra);
        } else {
          gaps.push(
            `${extra.name} (${formatMoney(extra.lineTotalCents)}) does not fit in the remaining budget.`,
          );
        }
      }
    }
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const within =
    input.budgetCents == null ? null : subtotal <= input.budgetCents;
  if (input.focus === "general" && !lines.some((line) => line.itemId === pizzaId)) {
    assumptions.push(
      `Three 16" ${getItem(pizzaId).name} pizzas are ${formatMoney(pizza.lineTotalCents)}, the printed party-pizza minimum. They are over this budget, so they are not in the selection.`,
    );
  }
  const entry = getEntry(pizzaId);
  if (entry.category.combinedMinimumDetail && lines.some((line) => line.itemId === pizzaId)) {
    assumptions.push(entry.category.combinedMinimumDetail);
  }
  return finish(input, lines, within, gaps, assumptions);
}
