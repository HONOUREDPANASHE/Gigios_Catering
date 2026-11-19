import Groq, { APIError } from "groq-sdk";
import { type Audience, audiences, config, groqConfigured } from "@/chatbot/config";
import { menu } from "@/chatbot/content";
import { systemPrompts } from "@/chatbot/prompt";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

// The deployment's audience, unless the temporary voice toggle is on and the widget asked for one.
function pickAudience(body: unknown): Audience {
  const requested = (body as { audience?: unknown })?.audience;
  if (config.voiceToggle && audiences.includes(requested as Audience)) return requested as Audience;
  return config.audience;
}

// No SDK retries: an overloaded model can take many seconds just to return its 503, so
// moving straight to the next model is faster than retrying the same one.
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY ?? "", maxRetries: 0 });

class StartTimeout extends Error {}

function isTransient(err: unknown): boolean {
  return err instanceof StartTimeout || (err instanceof APIError && err.status !== undefined && (err.status === 429 || err.status >= 500));
}

// Models that just failed are tried last for a while, so every message during an
// outage doesn't wait on the same overloaded model first.
const cooldownUntil = new Map<string, number>();

function modelOrder(): string[] {
  const all = [config.model, ...config.fallbackModels];
  const now = Date.now();
  const cooling = (m: string) => (cooldownUntil.get(m) ?? 0) > now;
  return [...all.filter((m) => !cooling(m)), ...all.filter(cooling)];
}

const { catering_phone: phone, catering_email: email } = menu.business;

// Shown when the reply came back empty, or when the request fails.
// Staff are told who to ask; customers are pointed to Gigio's.
const messages = {
  staff: {
    cantAnswer: "I can't answer that one. Check with the kitchen or the manager on duty.",
    busy: "The assistant is busy right now. Try again in a minute.",
    error: "Something went wrong on our end. Try again in a minute.",
  },
  customer: {
    cantAnswer: `Sorry, I can't help with that one. Please call Gigio's at ${phone} or email ${email}.`,
    busy: `The assistant is busy right now. Please try again in a minute, or call Gigio's at ${phone}.`,
    error: `Something went wrong on our end. You can always reach Gigio's at ${phone}.`,
  },
} satisfies Record<Audience, Record<string, string>>;

export const missingKeyMessage = `The assistant is unavailable right now. Please try again in a minute, or call Gigio's at ${phone}.`;

// The widget keeps the conversation and sends it each turn, so the server stays stateless.
export function parseMessages(body: unknown): ChatTurn[] | string {
  const turns = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(turns) || turns.length === 0) return "messages must be a non-empty array";
  if (turns.length > config.maxMessages) return "conversation is too long; please start a new chat";
  for (const [i, m] of turns.entries()) {
    if (typeof m?.content !== "string" || !m.content.trim()) return "each message needs text content";
    if (m.content.length > config.maxMessageChars) return "message is too long";
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (m.role !== expected) return "messages must alternate user/assistant, starting with user";
  }
  if (turns.length % 2 === 0) return "last message must be from the user";
  return turns.map((m) => ({ role: m.role, content: m.content }));
}

// Tries each model in turn until one starts streaming.
async function openStream(turns: ChatTurn[], systemPrompt: string, clientAbort: AbortSignal) {
  let lastError: unknown;
  for (const model of modelOrder()) {
    // The timer only covers waiting for the response to start; once the model begins
    // streaming, a long answer is allowed to take as long as it needs.
    const startAbort = new AbortController();
    const timer = setTimeout(() => startAbort.abort(), config.startTimeoutMs);
    const started = Date.now();
    try {
      // Only the gpt-oss models accept reasoning settings; Llama rejects them.
      const reasoning = model.startsWith("openai/gpt-oss")
        ? { reasoning_effort: config.reasoningEffort, include_reasoning: false }
        : {};
      const stream = await groq.chat.completions.create(
        {
          model,
          messages: [{ role: "system", content: systemPrompt }, ...turns],
          max_completion_tokens: config.maxTokens,
          stream: true,
          ...reasoning,
        },
        { signal: AbortSignal.any([clientAbort, startAbort.signal]) },
      );
      cooldownUntil.delete(model);
      console.log(`${model} responded in ${Date.now() - started}ms`);
      return stream;
    } catch (rawErr) {
      const err = startAbort.signal.aborted && !clientAbort.aborted ? new StartTimeout() : rawErr;
      // A 404 means Groq doesn't know this model name (retired, typo, or blocked for the
      // account), so skip it rather than failing the whole chat.
      const unknownModel = err instanceof APIError && err.status === 404;
      if (clientAbort.aborted || !(isTransient(err) || unknownModel)) throw err;
      const reason =
        err instanceof StartTimeout
          ? `no response after ${config.startTimeoutMs}ms`
          : `${(err as APIError).status} ${JSON.stringify((err as APIError).error)}`;
      console.warn(`${model} unavailable (${reason}), trying next model`);
      cooldownUntil.set(model, Date.now() + config.cooldownMs);
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

// Same chat behavior as the Express handler: validate, stream SSE events, fall back across models.
export async function runChat(
  body: unknown,
  clientAbort: AbortSignal,
  send: (event: ChatEvent) => void,
): Promise<{ status: number; error?: string } | { status: 200 }> {
  const turns = parseMessages(body);
  if (typeof turns === "string") return { status: 400, error: turns };
  const audience = pickAudience(body);

  if (!groqConfigured()) {
    console.error("chat unavailable: GROQ_API_KEY is not set");
    send({ type: "error", message: missingKeyMessage });
    send({ type: "done" });
    return { status: 200 };
  }

  try {
    const stream = await openStream(turns, systemPrompts[audience], clientAbort);
    let sentText = false;
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) {
        send({ type: "text", text });
        sentText = true;
      }
    }
    if (!sentText) send({ type: "text", text: messages[audience].cantAnswer });
    send({ type: "done" });
    return { status: 200 };
  } catch (err) {
    if (clientAbort.aborted) return { status: 200 };
    console.error("chat error:", err instanceof APIError ? `${err.status} ${JSON.stringify(err.error)}` : err);
    send({ type: "error", message: isTransient(err) ? messages[audience].busy : messages[audience].error });
    send({ type: "done" });
    return { status: 200 };
  }
}
