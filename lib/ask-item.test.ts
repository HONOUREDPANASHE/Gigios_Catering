import assert from "node:assert/strict";
import test from "node:test";
import { menuCategories } from "@/data/menu";
import { askAboutItemMessage } from "@/lib/ask-item";

test("ask about an item includes the menu name, price, and selected quantity", () => {
  const item = menuCategories.flatMap((category) => category.items).find((row) => row.id === "cheese");
  if (!item) throw new Error("missing cheese");
  const message = askAboutItemMessage(item, [
    { itemId: "cheese", variantId: "16", addonId: null, quantity: 3 },
  ]);
  assert.match(message, /Cheese/);
  assert.match(message, /\$19\.99/);
  assert.match(message, /\$23\.99/);
  assert.match(message, /Already selected on this page: 3 × Cheese \(16"\)/);
});
