function list(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function number(name: string, fallback: number): number {
  const n = Number(process.env[name] ?? fallback);
  if (!Number.isFinite(n)) throw new Error(`${name} must be a number, got "${process.env[name]}"`);
  return n;
}

// Who the bot talks to. Picks content/voice-<audience>.md.
export const audiences = ["staff", "customer"] as const;
export type Audience = (typeof audiences)[number];

function parseAudience(value: string | undefined): Audience {
  // This site is the public catering page, so the customer voice is the default.
  // Set AUDIENCE=staff to use the staff voice from the teammate's chatbot.
  const v = (value ?? "customer").trim().toLowerCase();
  const match = audiences.find((a) => a === v);
  if (!match) throw new Error(`AUDIENCE must be one of ${audiences.join(", ")}, got "${value}"`);
  return match;
}

const reasoningEfforts = ["low", "medium", "high"] as const;
type ReasoningEffort = (typeof reasoningEfforts)[number];

function parseReasoningEffort(value: string | undefined): ReasoningEffort {
  const v = (value ?? "low").trim().toLowerCase();
  const match = reasoningEfforts.find((level) => level === v);
  if (!match) throw new Error(`CHAT_REASONING must be one of ${reasoningEfforts.join(", ")}, got "${value}"`);
  return match;
}

export const config = {
  audience: parseAudience(process.env.AUDIENCE),
  // TEMPORARY (client testing): when "true", the widget shows a Staff/Customer switch and each request
  // can pick its voice. Anyone on the site can then see the staff voice. Turn off before real launch.
  voiceToggle: process.env.VOICE_TOGGLE === "true",
  port: number("PORT", 3000),
  model: process.env.CHAT_MODEL ?? "openai/gpt-oss-120b",
  // Tried in order when the main model is overloaded (503) or rate-limited (429).
  fallbackModels: list(process.env.CHAT_FALLBACK_MODELS ?? "llama-3.3-70b-versatile,openai/gpt-oss-20b"),
  // Reasoning effort for the gpt-oss models (Llama ignores it). Low keeps replies fast;
  // raise if quantity math gets sloppy.
  reasoningEffort: parseReasoningEffort(process.env.CHAT_REASONING),
  // How long to wait for a model to start responding before moving on to the next one.
  startTimeoutMs: number("CHAT_START_TIMEOUT_MS", 10000),
  // After a model fails, it goes to the back of the line for this long.
  cooldownMs: number("CHAT_COOLDOWN_MS", 120000),
  maxTokens: number("CHAT_MAX_TOKENS", 4000),
  // Sites allowed to embed the widget (cross-origin). Same-origin requests always work.
  allowedOrigins: list(process.env.ALLOWED_ORIGINS),
  // When Gigio's ordering site launches, set this and the chatbot will link to it.
  orderUrl: process.env.ORDER_URL ?? "",
  rateLimitPerMinute: number("RATE_LIMIT_PER_MINUTE", 20),
  // Fixed request limits, not configurable.
  maxMessages: 40,
  maxMessageChars: 2000,
};

export function groqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}
