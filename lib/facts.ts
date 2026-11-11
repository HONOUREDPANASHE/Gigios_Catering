export type ChatTurn = { role: "user" | "assistant"; content: string };

export type Facts = {
  groupSize: number | null;
  budgetCents: number | null;
};

function matchGroup(text: string): number | null {
  const patterns = [
    /\b(\d{1,3})\s*(people|guests|persons|person|ppl|heads)\b/i,
    /\b(?:party|group)\s+of\s+(\d{1,3})\b/i,
    /\b(?:feed|feeds|feeding)\s+(\d{1,3})\b/i,
  ];
  let found: number | null = null;
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (!match) continue;
    const value = Number(match[1]);
    if (value >= 1 && value <= 500) found = value;
  }
  return found;
}

function matchBudget(text: string): number | null {
  const patterns = [
    /\$\s*(\d{1,5}(?:\.\d{1,2})?)/,
    /\b(\d{1,5}(?:\.\d{1,2})?)\s*dollars?\b/i,
    /\bbudget(?:\s+of|\s+is|\s+around)?\s+\$?\s*(\d{1,5}(?:\.\d{1,2})?)\b/i,
  ];
  let found: number | null = null;
  for (const pattern of patterns) {
    const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
    const global = new RegExp(pattern.source, flags);
    for (const match of text.matchAll(global)) {
      const raw = match[1];
      if (!raw) continue;
      const [dollars, fraction = ""] = raw.split(".");
      const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
      if (cents >= 100 && cents <= 1_000_000) found = cents;
    }
  }
  return found;
}

export function extractFacts(messages: ChatTurn[]): Facts {
  let groupSize: number | null = null;
  let budgetCents: number | null = null;
  for (const message of messages) {
    if (message.role !== "user") continue;
    const group = matchGroup(message.content);
    if (group) groupSize = group;
    if (/\bno budget\b/i.test(message.content)) budgetCents = null;
    const budget = matchBudget(message.content);
    if (budget != null) budgetCents = budget;
  }
  return { groupSize, budgetCents };
}

export function lastUserMessage(messages: ChatTurn[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role === "user") return message.content;
  }
  return "";
}
