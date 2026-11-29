import assert from "node:assert/strict";
import test from "node:test";
import { menuCategories } from "@/data/menu";
import { extractFacts } from "@/lib/facts";
import {
  buildCateringEmail,
  cateringMailto,
  deliveryFieldErrors,
  inquirySubtotalCents,
  minimumWarnings,
  type InquiryLine,
} from "@/lib/inquiry";
import { cheeseToppingUnitCents } from "@/lib/menu";
import { buildPlan } from "@/lib/planner";

test("menu prices match the catering PDF", () => {
  const price = (itemId: string, variantId: string) => {
    for (const category of menuCategories) {
      const item = category.items.find((row) => row.id === itemId);
      const variant = item?.variants.find((row) => row.id === variantId);
      if (variant) return variant.priceCents;
    }
    throw new Error(`missing ${itemId} ${variantId}`);
  };

  assert.equal(price("cheese", "16"), 1999);
  assert.equal(price("cheese", "18"), 2399);
  assert.equal(price("gigios-special", "16"), 2999);
  assert.equal(price("gigios-special", "18"), 3299);
  assert.equal(price("vegetarian", "16"), 2699);
  assert.equal(price("vegetarian", "18"), 3199);
  assert.equal(price("meat-lovers", "16"), 3299);
  assert.equal(price("meat-lovers", "18"), 3499);
  assert.equal(price("italian-beef", "dozen"), 4800);
  assert.equal(price("chicken-parm", "dozen"), 5400);
  assert.equal(price("italian-sausage", "dozen"), 3800);
  assert.equal(price("hamburger", "dozen"), 4800);
  assert.equal(price("meatball", "dozen"), 4800);
  assert.equal(price("hand-cut-fries", "half"), 3500);
  assert.equal(price("hand-cut-fries", "full"), 6500);
  assert.equal(price("onion-rings", "half"), 4200);
  assert.equal(price("onion-rings", "full"), 7800);
  assert.equal(price("mozzarella-sticks", "half"), 5500);
  assert.equal(price("mozzarella-sticks", "full"), 10000);
  assert.equal(price("chicken-tenders", "half"), 6000);
  assert.equal(price("chicken-tenders", "full"), 11000);
  assert.equal(price("chicken-wings", "half"), 7000);
  assert.equal(price("chicken-wings", "full"), 13000);
  assert.equal(price("beef-or-chicken", "half"), 6000);
  assert.equal(price("beef-or-chicken", "full"), 11000);
  assert.equal(price("steak-or-al-pastor", "half"), 7000);
  assert.equal(price("steak-or-al-pastor", "full"), 13000);
  assert.equal(price("chicken-noodle", "gallon"), 5000);
  assert.equal(price("chili", "gallon"), 4500);
  assert.equal(price("nutella-pizza", "14"), 1900);
  assert.equal(price("brownie-tray", "half"), 3000);
  assert.equal(price("brownie-tray", "full"), 6000);
  assert.equal(price("cookie-tray", "half"), 3000);
  assert.equal(price("cookie-tray", "full"), 6000);
  assert.equal(price("garden-salad", "half"), 4500);
  assert.equal(price("garden-salad", "full"), 8500);
  assert.equal(price("caesar-salad", "half"), 4800);
  assert.equal(price("caesar-salad", "full"), 9000);
  assert.equal(price("pollo-chopped-salad", "half"), 7500);
  assert.equal(price("pollo-chopped-salad", "full"), 14000);
  assert.equal(price("disposable-flatware", "person"), 100);
  assert.equal(price("soda-2-liter", "each"), 400);
  assert.equal(price("soda-6-pack", "each"), 1000);
  assert.equal(price("ice", "each"), 300);

  const garden = menuCategories
    .flatMap((category) => category.items)
    .find((item) => item.id === "garden-salad");
  assert.equal(garden?.addOns?.find((addOn) => addOn.id === "grilled-chicken")?.priceCentsByVariant.half, 2500);
  assert.equal(garden?.addOns?.find((addOn) => addOn.id === "grilled-chicken")?.priceCentsByVariant.full, 4500);
  assert.equal(garden?.addOns?.find((addOn) => addOn.id === "steak")?.priceCentsByVariant.half, 3000);
  assert.equal(garden?.addOns?.find((addOn) => addOn.id === "steak")?.priceCentsByVariant.full, 5500);
});

test("plans 20 people and a $150 budget from published salad and pizza prices", () => {
  const plan = buildPlan({
    focus: "general",
    groupSize: 20,
    budgetCents: 15000,
  });
  assert.equal(plan.subtotalCents, 14497);
  assert.equal(plan.withinBudget, true);
  assert.deepEqual(
    plan.lines.map((line) => [line.itemId, line.quantity, line.lineTotalCents]),
    [
      ["cheese", 3, 5997],
      ["garden-salad", 1, 8500],
    ],
  );
  assert.match(plan.lines[0]!.note, /does not say how many people/i);
  assert.match(plan.lines[1]!.note, /20–25/);
});

test("$150 with no headcount stays under budget and does not invent a guest count", () => {
  const plan = buildPlan({
    focus: "general",
    groupSize: null,
    budgetCents: 15000,
  });
  assert.equal(plan.subtotalCents, 13997);
  assert.equal(plan.withinBudget, true);
  assert.ok(plan.lines.some((line) => line.itemId === "hand-cut-fries"));
  assert.match(plan.lines.find((line) => line.itemId === "garden-salad")!.note, /No group size/i);
});

test("a $40 budget does not pretend the pizza minimum fits", () => {
  const plan = buildPlan({
    focus: "general",
    groupSize: null,
    budgetCents: 4000,
  });
  assert.deepEqual(
    plan.lines.map((line) => line.itemId),
    ["hand-cut-fries"],
  );
  assert.equal(plan.subtotalCents, 3500);
  assert.equal(plan.withinBudget, true);
  assert.match(plan.assumptions.join(" "), /\$59\.97/);
  assert.match(plan.lines[0]!.note, /does not say how many people/i);
});

test("cookies for 20 people stay inside a $150 budget by leaving off the full salad", () => {
  const plan = buildPlan({
    focus: "general",
    groupSize: 20,
    budgetCents: 15000,
    includeCookies: true,
  });
  assert.equal(plan.subtotalCents, 11997);
  assert.equal(plan.withinBudget, true);
  assert.ok(plan.lines.some((line) => line.itemId === "cookie-tray" && line.quantity === 1));
  assert.equal(plan.lines.find((line) => line.itemId === "cookie-tray")?.variantId, "full");
  assert.equal(plan.lines.some((line) => line.itemId === "garden-salad"), false);
});

test("vegetarian plan uses the named vegetarian pizza and does not add meat", () => {
  const plan = buildPlan({
    focus: "vegetarian",
    groupSize: 12,
    budgetCents: 20000,
  });
  assert.equal(plan.subtotalCents, 12597);
  assert.ok(plan.lines.every((line) => line.itemId !== "meat-lovers" && line.itemId !== "cheese"));
  assert.equal(plan.lines.find((line) => line.itemId === "vegetarian")?.quantity, 3);
});

test("conversation remembers the latest group size and budget", () => {
  const facts = extractFacts([
    { role: "user", content: "We're 20 people with a $150 budget." },
    { role: "assistant", content: "Okay." },
    { role: "user", content: "Actually, make it 30 people and a budget of $200." },
  ]);
  assert.equal(facts.groupSize, 30);
  assert.equal(facts.budgetCents, 20000);
});

test("phone numbers and pizza counts are not treated as a budget or headcount", () => {
  const facts = extractFacts([
    { role: "user", content: "Call 847.328.0990 about 3 pizzas." },
  ]);
  assert.equal(facts.groupSize, null);
  assert.equal(facts.budgetCents, null);
});

test("cheese topping prices stay on separate lines and match the email", () => {
  assert.equal(cheeseToppingUnitCents("16", []), 1999);
  assert.equal(cheeseToppingUnitCents("16", ["sausage", "sausage", ""]), 2299);
  assert.equal(cheeseToppingUnitCents("16", ["pepperoni", "mushrooms"]), 2599);
  assert.equal(cheeseToppingUnitCents("18", ["pepperoni", "mushrooms"]), 3099);
  const plain: InquiryLine = { itemId: "cheese", variantId: "16", addonId: null, quantity: 3 };
  const custom: InquiryLine = {
    itemId: "cheese",
    variantId: "16",
    addonId: null,
    toppingIds: ["mushrooms", "pepperoni"],
    quantity: 1,
  };
  const custom18: InquiryLine = { ...custom, variantId: "18", quantity: 2 };
  assert.equal(inquirySubtotalCents([plain]), 5997);
  assert.equal(inquirySubtotalCents([custom18]), 6198);
  const mixed = [plain, custom];
  assert.equal(mixed.reduce((sum, line) => sum + line.quantity, 0), 4);
  assert.equal(inquirySubtotalCents(mixed), 8596);
  const email = buildCateringEmail(mixed, {
    fullName: "Ada Lovelace",
    phone: "847-555-0100",
    location: "1001 Davis St #4 & suite B",
    date: "2026-12-04",
    time: "14:30",
    groupSize: "20",
    notes: "",
  });
  assert.equal(email.to, "GIGIOSCATERING@PESCARAHOSPITALITY.COM");
  assert.equal(email.subject, "Catering delivery order for Friday, December 4, 2026");
  assert.match(email.body, /3 × Cheese Pizza \(16″\) — \$19\.99 each — \$59\.97/);
  assert.match(email.body, /1 × Cheese Pizza \(16″, Mushrooms, Pepperoni\) — \$25\.99 each — \$25\.99/);
  assert.match(email.body, /Estimated menu subtotal: \$85\.96/);
  assert.match(email.body, /Delivery location: 1001 Davis St #4 & suite B/);
  assert.match(email.body, /Preferred delivery time: 2:30 PM \(Evanston time\)/);
  assert.match(email.body, /Group size: 20/);
  assert.doesNotMatch(email.body, /Notes for the restaurant/);
  assert.match(email.text, /^To: GIGIOSCATERING@PESCARAHOSPITALITY\.COM\nSubject: /);
  const href = cateringMailto(email);
  assert.match(href, /^mailto:GIGIOSCATERING@PESCARAHOSPITALITY\.COM\?/);
  const params = new URLSearchParams(href.slice(href.indexOf("?") + 1));
  assert.equal(params.get("subject"), email.subject);
  assert.equal(params.get("body"), email.body);
  assert.match(params.get("body") ?? "", /#4 & suite B/);
  const errors = deliveryFieldErrors(
    { fullName: " ", phone: "123", location: "", date: "2026-02-31", time: "25:99", groupSize: "", notes: "" },
    0,
  );
  assert.equal(errors.items, "Add at least one item from the menu.");
  assert.ok(errors.fullName && errors.phone && errors.location && errors.date && errors.time);
  assert.equal(
    Object.keys(
      deliveryFieldErrors(
        {
          fullName: "Ada",
          phone: "(847) 555-0100",
          location: "1001 Davis St",
          date: "2026-12-04",
          time: "14:30",
          groupSize: "",
          notes: "",
        },
        1,
      ),
    ).length,
    0,
  );
});

test("inquiry warns when the pizza minimum is not met", () => {
  const warnings = minimumWarnings([
    { itemId: "cheese", variantId: "16", addonId: null, quantity: 2 },
  ]);
  assert.match(warnings.join(" "), /minimum order of 3 pizzas/i);
});
