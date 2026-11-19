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

The page uses the teammate site’s cream background and her original chat widget size: 380px wide and up to 600px tall (`min(600px, 100vh - 40px)`), docked on the right so it does not cover the menu. On a phone it opens full screen from the “Plan your catering order” button and closes with the ✕. Suggested questions, the customer and staff voices, and the Groq streaming backend all come from `chatbot/`. The menu on the left is this site’s interactive menu. “Ask about this item” sends the item name, the prices from `data/menu.ts`, and any quantities already selected. The conversation is kept and sent with each new question.

Copy `.env.example` to `.env.local` and set:

- `GROQ_API_KEY` — required for live replies. Get a key at https://console.groq.com/keys. The key is read only on the server. Without it, the assistant does not invent answers; the page says the key is missing and a request returns that error.
- `AUDIENCE` — `customer` (default on this public page) or `staff`.
- `VOICE_TOGGLE` — set to `true` only to test both voices. Leave it `false` for a public launch.
- `ORDER_URL` — optional. When set, the assistant can point people to online ordering.
- `CHAT_MODEL`, `CHAT_FALLBACK_MODELS`, `CHAT_REASONING`, `CHAT_MAX_TOKENS`, `CHAT_START_TIMEOUT_MS`, `CHAT_COOLDOWN_MS`, `RATE_LIMIT_PER_MINUTE` — optional. Defaults match the teammate chatbot.

Restart the server after changing the variables.

Menu copy for the assistant lives in `chatbot/content/` (`menu.json`, `guidance.md`, and the voice files). The visible menu lives in `data/menu.ts`. Update both when the restaurant changes the menu. `{{PHONE}}`, `{{EMAIL}}`, and `{{ORDERING}}` in the content files are filled from `chatbot/content/menu.json` and `ORDER_URL`.

The original Express server ran on port 3000. Those routes now run inside this Next.js app (`POST /api/chat` streams the reply, `GET /api/config` reports the voice), so one `npm run dev` is enough and port 3000 is not used.

## Update the menu

Edit `data/menu.ts`. Prices are integer cents (`1999` is $19.99). Both the page and the assistant import this file. The file checks ids and prices when it loads.

The original PDF is served at `/gigios-catering-menu.pdf` (`public/gigios-catering-menu.pdf`). Replace that file if the restaurant issues a new menu, then update `data/menu.ts` to match.

## Verified restaurant information

`data/restaurant.ts` holds only what is printed on the supplied catering menu: address, phone, catering email, same-day note, and delivery area. The chat assistant answers from `chatbot/content/`, not from this file.

To add a fact the assistant may say, put it in `chatbot/content/guidance.md` or `chatbot/content/menu.json` only after it has been confirmed. Do not add a policy that has not been confirmed.

`data/review-flags.ts` lists readings that should be checked with the restaurant before they are treated as settled.

## Limits

- No ordering, payment, or date reservation.
- No business hours. They are not on the catering menu.
- Delivery is described only as printed: Evanston, Wilmette, Skokie, and Rogers Park, with unspecified extra fees outside that area.
- Party pizzas, sandwich trays, and the taco bar do not print a guest count in `data/menu.ts`. The assistant is instructed to use the serving notes in `chatbot/content/guidance.md` and not to invent a count.
- Salad serving ranges and soup gallons are used when a group size is known. Piece counts are used for cookies, brownies, and the sides that print them.
- “Each extra topping +3 / +3.50” is stored only on Cheese, as $3.00 for 16" and $3.50 for 18". The menu does not list topping choices.
- The public restaurant menu on gigiospizzaevanston.com uses different prices. This app follows the catering menu.
