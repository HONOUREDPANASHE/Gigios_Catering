import assert from "node:assert/strict";
import test from "node:test";
import { parseMessages } from "@/chatbot/chat";
import { systemPrompts } from "@/chatbot/prompt";

test("chat requests must alternate and end with the user", () => {
  assert.equal(typeof parseMessages({ messages: [] }), "string");
  assert.equal(
    typeof parseMessages({
      messages: [
        { role: "assistant", content: "Hi" },
        { role: "user", content: "Hello" },
      ],
    }),
    "string",
  );
  const turns = parseMessages({
    messages: [
      { role: "user", content: "Pizza for 30 people at a work lunch" },
      { role: "assistant", content: "A few 18 inch pies would be a start." },
      { role: "user", content: "Tell me about Cheese on the catering menu." },
    ],
  });
  assert.ok(Array.isArray(turns));
  if (!Array.isArray(turns)) return;
  assert.equal(turns.length, 3);
  assert.equal(turns[2]?.content.includes("Cheese"), true);
});

test("the customer prompt uses the transcribed menu prices", () => {
  assert.match(systemPrompts.customer, /talking directly to a customer/i);
  assert.match(systemPrompts.customer, /19\.99/);
  assert.match(systemPrompts.customer, /847\.328\.0990/);
  assert.match(systemPrompts.staff, /talking to Gigio's staff/i);
});
