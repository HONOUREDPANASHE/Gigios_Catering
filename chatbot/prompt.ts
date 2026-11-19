import { type Audience, audiences, config } from "@/chatbot/config";
import { menu, readContent } from "@/chatbot/content";

const { catering_phone: phone, catering_email: email } = menu.business;

function orderingInstructions(): string {
  const channels = [`call ${phone}`, `email ${email}`];
  if (config.orderUrl) channels.unshift(`order online at ${config.orderUrl}`);
  return channels.join(", or ");
}

// Contact details live in menu.json only; the content files use these placeholders.
const placeholders: Record<string, string> = {
  "{{PHONE}}": phone,
  "{{EMAIL}}": email,
  "{{ORDERING}}": orderingInstructions(),
};
function fill(text: string): string {
  return Object.entries(placeholders).reduce((t, [key, value]) => t.replaceAll(key, value), text);
}

const promptMenu = JSON.stringify(menu, null, 1);
// Shared facts and style for every audience; only the audience's voice file differs.
const guidance = fill(readContent("guidance.md"));
const commonVoice = fill(readContent("voice-common.md"));

// Built once at startup so each prefix is byte-stable and cacheable.
function buildPrompt(audience: Audience): string {
  const voice = `${commonVoice}\n\n${fill(readContent(`voice-${audience}.md`))}`;
  return `You are the catering assistant for Gigio's Pizzeria (Evanston, IL, since 1968). You help plan group catering orders: what to order, how much, and what it costs.

Ground rules:
- Use only the menu and guidance below. Recommend only items on the menu, at the listed sizes and prices, and respect the minimums.
- Work out quantities from the headcount with the serving sizes in the guidance, and give ranges.
- Do your arithmetic carefully: each line's price times quantity, then the total.

Who you are talking to and how to answer are set in <voice>. Follow it exactly.

<voice>
${voice}
</voice>

<menu>
${promptMenu}
</menu>

<guidance>
${guidance}
</guidance>`;
}

// Both are built so the temporary voice toggle can switch per request; normally only config.audience is used.
export const systemPrompts = Object.fromEntries(audiences.map((a) => [a, buildPrompt(a)])) as Record<Audience, string>;
