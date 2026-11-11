import {
  composeAssistant,
  type ComposedReply,
} from "@/lib/compose";
import type { ChatTurn } from "@/lib/facts";
import { itemExists } from "@/lib/menu";
import { collectAllowedCents, replyPricesAreAllowed } from "@/lib/price-guard";
import type { Plan } from "@/lib/planner";

export type LiveCompletion = {
  content: string;
  suggestions: string[];
  highlightItemIds: string[];
};

const RULE_INTENTS = new Set([
  "jailbreak",
  "allergy",
  "vegan",
  "hours",
  "lead-time",
  "delivery",
  "discount",
  "minimums",
  "order",
  "off-topic",
]);

export type ChatResponseBody = {
  mode: "demo" | "live";
  message: {
    content: string;
    suggestions: string[];
    highlightItemIds: string[];
    plan: Plan | null;
  };
  remembered: ComposedReply["remembered"];
};

function payload(composed: ComposedReply, mode: "demo" | "live"): ChatResponseBody {
  return {
    mode,
    message: {
      content: composed.content,
      suggestions: composed.suggestions,
      highlightItemIds: composed.highlightItemIds,
      plan: composed.plan,
    },
    remembered: composed.remembered,
  };
}

export async function handleChat(input: {
  messages: ChatTurn[];
  live: boolean;
  complete?: (composed: ComposedReply) => Promise<LiveCompletion>;
}): Promise<{ status: number; body: ChatResponseBody | { error: string } }> {
  const composed = composeAssistant(input.messages);
  if (!input.live || !input.complete || RULE_INTENTS.has(composed.intent)) {
    return {
      status: 200,
      body: payload(composed, input.live ? "live" : "demo"),
    };
  }

  try {
    const live = await input.complete(composed);
    const allowed = collectAllowedCents(composed.remembered, composed.plan);
    const safeText = replyPricesAreAllowed(live.content, allowed)
      ? live.content.trim()
      : composed.content;
    const suggestions = (live.suggestions ?? [])
      .map((item) => item.trim())
      .filter((item) => item.length > 0 && item.length <= 120)
      .slice(0, 4);
    const highlightItemIds = [
      ...new Set(
        [...composed.highlightItemIds, ...live.highlightItemIds].filter((id) =>
          itemExists(id),
        ),
      ),
    ].slice(0, 8);
    return {
      status: 200,
      body: {
        mode: "live",
        message: {
          content: safeText || composed.content,
          suggestions: suggestions.length > 0 ? suggestions : composed.suggestions,
          highlightItemIds,
          plan: composed.plan,
        },
        remembered: composed.remembered,
      },
    };
  } catch {
    return {
      status: 502,
      body: { error: "The assistant didn’t respond. Please try again." },
    };
  }
}
