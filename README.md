# Gigio’s Catering

A catering page for Gigio’s Pizza in Evanston. Customers can browse the catering menu, ask a catering assistant for help planning a group order, and copy an inquiry summary to send to the restaurant.

This page does not place orders, reserve a date, or take payment.

## Run it

```bash
npm install
npm run dev
```

The dev server listens on port 3847. `npm run build` then `npm start` runs the production server on the same port. `npm test` checks menu prices, plan math, and the assistant’s refusal rules.

## Configure the assistant

The menu, the prices on planning cards, and demo replies all come from `data/menu.ts`. A live model is optional.

Copy `.env.example` to `.env.local` and set:

- `OPENAI_API_KEY` — when this is missing, the app stays in **demo mode**. Demo replies are assembled on the server from the menu. They are not a live model, and the page says so.
- `OPENAI_BASE_URL` — optional. Defaults to `https://api.openai.com/v1`. Use another OpenAI-compatible chat completions URL if you need to.
- `OPENAI_MODEL` — optional. Defaults to `gpt-4o-mini`.

Restart the server after changing the variables. The key is read only on the server.

In live mode, group plans and subtotals are still calculated in application code. The model writes the wording. Replies that mention a price not on the menu are replaced. Questions about allergies, hours, lead time, delivery fees, discounts, and how to order are answered from the printed menu even when the live model is configured.

## Update the menu

Edit `data/menu.ts`. Prices are integer cents (`1999` is $19.99). Both the page and the assistant import this file. The file checks ids and prices when it loads.

The original PDF is served at `/gigios-catering-menu.pdf` (`public/gigios-catering-menu.pdf`). Replace that file if the restaurant issues a new menu, then update `data/menu.ts` to match.

## Verified restaurant information

`data/restaurant.ts` holds only what is printed on the supplied catering menu: address, phone, catering email, same-day note, and delivery area. The assistant will not invent hours, fees, discounts, or allergen advice.

To add a fact, put it in `data/restaurant.ts` and mention it in the assistant copy in `lib/compose.ts` and the system prompt in `lib/live.ts`. Do not add a policy that has not been confirmed.

`data/review-flags.ts` lists readings that should be checked with the restaurant before they are treated as settled. They are context for the live model, not extra policies.

## Limits

- No ordering, payment, or date reservation.
- No business hours. They are not on the catering menu.
- Delivery is described only as printed: Evanston, Wilmette, Skokie, and Rogers Park, with unspecified extra fees outside that area.
- Party pizzas, sandwich trays, and the taco bar do not print a guest count. The planner says so instead of inventing one.
- Salad serving ranges and soup gallons are used when a group size is known. Piece counts are used for cookies, brownies, and the sides that print them.
- “Each extra topping +3 / +3.50” is stored only on Cheese, as $3.00 for 16" and $3.50 for 18". The menu does not list topping choices.
- The public restaurant menu on gigiospizzaevanston.com uses different prices. This app follows the catering menu.
