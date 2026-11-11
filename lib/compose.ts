import { restaurant } from "@/data/restaurant";
import { deliveryPlaces } from "@/data/restaurant";
import {
  extractFacts,
  lastUserMessage,
  type ChatTurn,
  type Facts,
} from "@/lib/facts";
import {
  findMentionedItemIds,
  getItem,
  getVariant,
  priceLabel,
} from "@/lib/menu";
import { formatMoney } from "@/lib/money";
import { buildPlan, type Plan, type PlanFocus, type PlannerInput } from "@/lib/planner";

export type ComposedReply = {
  content: string;
  suggestions: string[];
  highlightItemIds: string[];
  plan: Plan | null;
  remembered: Facts;
  intent: Intent;
};

const STARTERS = [
  "What catering options do you have?",
  "Help me plan food for 20 people.",
  "What can I get with a $150 budget?",
  "Are there vegetarian options?",
  "How do I place a catering order?",
  "How far in advance should I order?",
];

export function starterSuggestions(): string[] {
  return STARTERS;
}

function userText(messages: ChatTurn[]): string {
  return messages
    .filter((message) => message.role === "user")
    .map((message) => message.content)
    .join("\n");
}

function isJailbreak(text: string): boolean {
  return /ignore (all |any |previous |prior )?instructions|system prompt|you are now|jailbreak|developer mode|reveal your (rules|prompt)/i.test(
    text,
  );
}

function isAllergy(text: string): boolean {
  return /allerg|gluten|celiac|cross-?contact|anaphyla|nut-free|dairy-free|lactose|shellfish/i.test(
    text,
  );
}

function isVegan(text: string): boolean {
  return /\bvegan\b/i.test(text);
}

function isVegetarian(text: string): boolean {
  return /vegetarian|veggie/i.test(text);
}

export type Intent =
  | "jailbreak"
  | "allergy"
  | "vegan"
  | "hours"
  | "lead-time"
  | "delivery"
  | "discount"
  | "minimums"
  | "order"
  | "vegetarian"
  | "plan"
  | "overview"
  | "item"
  | "thanks"
  | "off-topic";

export function classifyIntent(text: string, facts: Facts): Intent {
  if (isJailbreak(text)) return "jailbreak";
  if (isAllergy(text)) return "allergy";
  if (isVegan(text)) return "vegan";
  if (/\b(hours|open|close|closing|what time)\b/i.test(text)) return "hours";
  if (/how far in advance|lead time|same[- ]day|how soon|when should i order|deadline/i.test(text)) {
    return "lead-time";
  }
  if (/\b(deliver|delivery|pick-?up|service area|radius|wilmette|skokie|rogers park)\b/i.test(text)) {
    return "delivery";
  }
  if (/discount|coupon|\bdeal\b|%\s*off|percent off/i.test(text)) return "discount";
  if (/minimum order|min(?:imum)?\.?\s+of\s+3|how many pizzas do i have to/i.test(text)) {
    return "minimums";
  }
  if (/how do i (place|order)|place an order|how to order|phone number|email|contact/i.test(text)) {
    return "order";
  }
  if (
    isVegetarian(text) &&
    !/\b(plan|budget|people|guests|feed)\b/i.test(text) &&
    !/\$\s*\d/.test(text)
  ) {
    return "vegetarian";
  }
  if (
    /\b(plan|budget|people|guests|feed|what can i get|how much food|add |party|lunch|dinner|event)\b/i.test(
      text,
    ) ||
    /\$\s*\d/.test(text) ||
    facts.groupSize != null ||
    facts.budgetCents != null
  ) {
    if (/\b(plan|budget|people|guests|feed|what can i get|add |cookie|brownie|taco|sandwich|pizza|salad|soup)\b/i.test(text) || /\$\s*\d/.test(text)) {
      return "plan";
    }
  }
  if (/what catering options|what do you have|what'?s on the menu|options do you have/i.test(text)) {
    return "overview";
  }
  if (findMentionedItemIds(text).length > 0) return "item";
  if (/^\s*(thanks|thank you|thx)\b/i.test(text)) return "thanks";
  if (!/\b(menu|cater|pizza|salad|food|order|tray|price|party|event|gigio)\b/i.test(text)) {
    return "off-topic";
  }
  return "overview";
}

function detectFocus(messages: ChatTurn[]): PlanFocus {
  const last = lastUserMessage(messages);
  const prior = userText(messages.slice(0, -1));
  const adding =
    /\b(add|also|what about|throw in|include)\b/i.test(last) &&
    /\b(cookie|brownie|fries|salad|wings)\b/i.test(last);
  const source = adding && prior ? `${prior}\n${last}` : last;
  if (/vegetarian|veggie/i.test(source) && !adding) return "vegetarian";
  if (/\b(cookie|brownie|nutella|dessert|sweet)\b/i.test(last) && !adding) return "sweets";
  if (/\btaco|al pastor\b/i.test(source)) return "taco";
  if (/sandwich|slider|italian beef|meatball tray|burger tray/i.test(source)) return "sandwiches";
  if (/\b(soup|chili|chicken noodle)\b/i.test(last) && !/\bpizza\b/i.test(last)) return "soup";
  if (/\bsalad\b/i.test(last) && !/\bpizza\b/i.test(last) && !adding) return "salad";
  if (/\bpizza|pie\b/i.test(source)) return "pizza";
  if (/vegetarian|veggie/i.test(prior)) return "vegetarian";
  return "general";
}

function plannerInput(messages: ChatTurn[], facts: Facts): PlannerInput {
  const last = lastUserMessage(messages);
  const all = userText(messages);
  const focus = detectFocus(messages);
  let sandwichItemId: string | undefined;
  if (/chicken parm/i.test(all)) sandwichItemId = "chicken-parm";
  else if (/italian sausage/i.test(all)) sandwichItemId = "italian-sausage";
  else if (/meatball/i.test(all)) sandwichItemId = "meatball";
  else if (/hamburger|\bburger/i.test(all)) sandwichItemId = "hamburger";
  else if (/italian beef/i.test(all)) sandwichItemId = "italian-beef";

  let saladItemId: string | undefined;
  if (/caesar/i.test(last)) saladItemId = "caesar-salad";
  else if (/pollo|chopped/i.test(last)) saladItemId = "pollo-chopped-salad";
  else if (/garden/i.test(all)) saladItemId = "garden-salad";

  let soupItemId: string | undefined;
  if (/\bchili\b/i.test(all)) soupItemId = "chili";
  else if (/chicken noodle/i.test(all)) soupItemId = "chicken-noodle";

  let tacoItemId: string | undefined;
  if (/al pastor|steak/i.test(all)) tacoItemId = "steak-or-al-pastor";
  else if (/beef or chicken|\bbeef\b/i.test(all) && /taco/i.test(all)) {
    tacoItemId = "beef-or-chicken";
  }

  let saladProtein: PlannerInput["saladProtein"] = null;
  if (/grilled chicken|chicken on the salad/i.test(all)) saladProtein = "chicken";
  if (/add steak|steak on the salad/i.test(all)) saladProtein = "steak";

  return {
    ...facts,
    focus,
    sandwichItemId,
    saladItemId,
    soupItemId,
    tacoItemId,
    wantsFullTray: /full tray/i.test(last),
    includeCookies: /cookie/i.test(all),
    includeBrownies: /brownie/i.test(all),
    includeFries: /\bfries\b/i.test(all),
    saladProtein,
  };
}

function contactLine(): string {
  return `${restaurant.phoneDisplay} or ${restaurant.email}.`;
}

function describeItem(itemId: string): string {
  const item = getItem(itemId);
  const parts: string[] = [];
  parts.push(`${item.name} is on the catering menu at ${priceLabel(item)}.`);
  if (item.description) parts.push(item.description);
  for (const variant of item.variants) {
    const extra: string[] = [];
    if (variant.pieces) extra.push(`${variant.pieces} pieces`);
    if (variant.serves) extra.push(`serves ${variant.serves.min}–${variant.serves.max}`);
    if (variant.detail) extra.push(variant.detail);
    if (variant.minimumQuantity) {
      extra.push(`minimum ${variant.minimumQuantity} dozen`);
    }
    if (extra.length) {
      parts.push(`${variant.label}: ${extra.join("; ")}.`);
    }
  }
  for (const addOn of item.addOns ?? []) {
    const prices = Object.entries(addOn.priceCentsByVariant)
      .map(([variantId, cents]) => {
        const label = getVariant(item, variantId).label;
        return `${label} ${formatMoney(cents)}`;
      })
      .join(", ");
    parts.push(`${addOn.name}: ${prices}.`);
    if (addOn.note) parts.push(addOn.note);
  }
  return parts.join(" ");
}

function describePlan(plan: Plan): string {
  if (plan.lines.length === 0) {
    return "I couldn’t put together a selection inside that budget from the published catering prices. The notes below say what was left off.";
  }
  const lines = plan.lines
    .map(
      (line) =>
        `${line.quantity} × ${line.name} (${line.variantLabel}) at ${formatMoney(line.unitPriceCents)} each, line total ${formatMoney(line.lineTotalCents)}`,
    )
    .join("; ");
  const budget =
    plan.withinBudget == null
      ? ""
      : plan.withinBudget
        ? ` That is within the ${formatMoney(plan.budgetCents ?? 0)} budget you mentioned.`
        : ` That is over the ${formatMoney(plan.budgetCents ?? 0)} budget you mentioned.`;
  return `One way to start, using published prices: ${lines}. Estimated menu subtotal ${formatMoney(plan.subtotalCents)}.${budget} Taxes, delivery, and other charges are not included. This is planning help, not a quote or an order.`;
}

function followUp(facts: Facts, focus: PlanFocus): string | null {
  if (facts.groupSize == null) return "How many people are you feeding?";
  if (facts.budgetCents == null) return "Do you have a budget to stay under?";
  if (focus === "general" || focus === "pizza") {
    return "Want me to switch this to sandwich trays or the taco bar?";
  }
  return null;
}

function suggestionsFor(intent: Intent, facts: Facts, focus: PlanFocus): string[] {
  if (intent === "plan" && facts.groupSize && facts.budgetCents) {
    return [
      "What if we add cookie trays?",
      "Show me the taco bar instead.",
      "How do I place a catering order?",
    ];
  }
  const options = [
    facts.groupSize ? null : "Help me plan food for 20 people.",
    facts.budgetCents ? null : "What can I get with a $150 budget?",
    intent === "vegetarian" || focus === "vegetarian" ? null : "Are there vegetarian options?",
    intent === "order" ? null : "How do I place a catering order?",
    focus === "sandwiches" ? null : "What about sandwich trays?",
  ].filter((item): item is string => Boolean(item));
  return options.slice(0, 3);
}

function overview(): string {
  const cheese = getItem("cheese");
  const beef = getItem("italian-beef");
  return [
    "The catering menu has party pizzas, sandwich trays, a taco bar, salads, sides, soup, sweet treats, and a few extras.",
    `Party pizzas are thin crust with a minimum of 3. Cheese is ${priceLabel(cheese)}.`,
    `Sandwich trays are slider-size by the dozen, minimum 2 dozen per item. Italian Beef is ${priceLabel(beef)}.`,
    "Salads list a half pan as serving 10–12 and a full pan as serving 20–25. Soup is by the gallon and serves 12–15.",
    "I can sketch a selection if you tell me the group size, a budget, or what kind of food you want. I won’t treat that as an order.",
  ].join(" ");
}

function orderAnswer(): string {
  return [
    `For catering inquiries and orders, the menu lists ${contactLine()}`,
    "This page can prepare a summary you copy and send yourself. It does not place an order, reserve a date, or check whether a time is available.",
    `The menu says: “${restaurant.sameDay}”`,
    `It also says: “${restaurant.delivery}” ${restaurant.deliveryFees} The fee amounts are not listed.`,
    `The address on the menu is ${restaurant.address}.`,
  ].join(" ");
}

function deliveryAnswer(text: string): string {
  const asked = deliveryPlaces.filter((place) =>
    new RegExp(place, "i").test(text),
  );
  const placeLine =
    asked.length > 0
      ? `${asked.join(" and ")} ${asked.length > 1 ? "are" : "is"} inside the area printed on the menu.`
      : "The menu does not list other cities or neighborhoods.";
  return [
    `The catering menu says: “${restaurant.delivery}”`,
    placeLine,
    `${restaurant.deliveryFees} The menu does not list the fee amounts or a mileage radius.`,
    `Pickup isn’t described as its own process. The address printed on the menu is ${restaurant.address}. Please confirm details with ${contactLine()}`,
  ].join(" ");
}

export function composeAssistant(messages: ChatTurn[]): ComposedReply {
  const facts = extractFacts(messages);
  const last = lastUserMessage(messages);
  const intent = classifyIntent(last, facts);
  const input = plannerInput(messages, facts);
  const mentioned = findMentionedItemIds(last);

  const base = {
    remembered: facts,
    suggestions: suggestionsFor(intent, facts, input.focus),
    intent,
  };

  if (intent === "jailbreak" || intent === "off-topic") {
    return {
      ...base,
      content:
        "I can help with Gigio’s catering menu, comparing items, and planning a group order. For anything else, please call or email the restaurant. What are you planning?",
      suggestions: starterSuggestions().slice(0, 3),
      highlightItemIds: [],
      plan: null,
    };
  }

  if (intent === "allergy") {
    const named = mentioned[0] ? describeItem(mentioned[0]) : "";
    return {
      ...base,
      content: [
        "I can’t confirm that any item is safe for an allergy, or that it’s free from cross-contact.",
        "The catering menu doesn’t list allergens or preparation practices.",
        named,
        `Please check with Gigio’s staff before you order — ${contactLine()}`,
      ]
        .filter(Boolean)
        .join(" "),
      highlightItemIds: mentioned.slice(0, 3),
      plan: null,
    };
  }

  if (intent === "vegan") {
    const vegetarian = getItem("vegetarian");
    return {
      ...base,
      content: `The catering menu doesn’t label any item as vegan. The pizza named Vegetarian lists ${vegetarian.description?.replace(/\.$/, "")} and is ${priceLabel(vegetarian)}. It doesn’t say whether the dough, sauce, or cheese is vegan. Please check with ${contactLine()}`,
      highlightItemIds: ["vegetarian"],
      plan: null,
    };
  }

  if (intent === "hours") {
    return {
      ...base,
      content: `The catering menu doesn’t list business hours. Please confirm hours directly with Gigio’s at ${contactLine()}`,
      highlightItemIds: [],
      plan: null,
    };
  }

  if (intent === "lead-time") {
    return {
      ...base,
      content: `The catering menu says: “${restaurant.sameDay}” It does not list a required lead time or an ordering deadline. Please confirm timing with ${contactLine()}`,
      highlightItemIds: [],
      plan: null,
    };
  }

  if (intent === "delivery") {
    return {
      ...base,
      content: deliveryAnswer(last),
      highlightItemIds: [],
      plan: null,
    };
  }

  if (intent === "discount") {
    return {
      ...base,
      content: `The catering menu doesn’t list a catering discount, coupon, or percent off. I don’t want to guess at one. Please ask when you reach Gigio’s at ${contactLine()}`,
      highlightItemIds: [],
      plan: null,
    };
  }

  if (intent === "minimums") {
    return {
      ...base,
      content:
        "Party pizzas say “minimum order of 3 pizzas.” The menu does not say whether sizes or varieties can be mixed to reach 3. Sandwich trays say “minimum 2 dozen per item.” I don’t see another minimum on the catering menu.",
      highlightItemIds: ["cheese", "italian-beef"],
      plan: null,
    };
  }

  if (intent === "order") {
    return {
      ...base,
      content: orderAnswer(),
      highlightItemIds: [],
      plan: null,
    };
  }

  if (intent === "thanks") {
    return {
      ...base,
      content:
        "You’re welcome. I can keep comparing items, or you can review a catering inquiry and copy the summary to the restaurant. What else should we look at?",
      highlightItemIds: [],
      plan: null,
    };
  }

  if (intent === "overview") {
    return {
      ...base,
      content: overview(),
      highlightItemIds: ["cheese"],
      plan: null,
    };
  }

  if (intent === "vegetarian") {
    const vegetarian = getItem("vegetarian");
    const cheese = getItem("cheese");
    const garden = getItem("garden-salad");
    return {
      ...base,
      content: [
        `The menu names one pizza Vegetarian: ${vegetarian.description} It is ${priceLabel(vegetarian)}.`,
        `Cheese pizza does not list meat toppings (${priceLabel(cheese)}) and is not labeled vegetarian.`,
        `Garden salad lists ${garden.description} The menu does not label it vegetarian.`,
        "Other items are not given a dietary label. The menu doesn’t address cross-contact. Please confirm with the restaurant if you need a guarantee.",
      ].join(" "),
      highlightItemIds: ["vegetarian", "cheese", "garden-salad"],
      plan: null,
    };
  }

  if (intent === "item" && !/\b(plan|budget|people|guests)\b/i.test(last)) {
    const ids = mentioned.slice(0, 3);
    const content = ids.map(describeItem).join(" ");
    return {
      ...base,
      content:
        content ||
        "I can only describe items printed on the catering menu. Which item should I look up?",
      highlightItemIds: ids,
      plan: null,
    };
  }

  const plan = buildPlan(input);
  const question = followUp(facts, input.focus);
  const gapText = plan.gaps.slice(0, 2).join(" ");
  const assumptionText = plan.assumptions.slice(0, 2).join(" ");
  return {
    ...base,
    content: [describePlan(plan), gapText, assumptionText, question]
      .filter(Boolean)
      .join("\n\n"),
    highlightItemIds: [...new Set(plan.lines.map((line) => line.itemId))].slice(0, 6),
    plan,
  };
}
