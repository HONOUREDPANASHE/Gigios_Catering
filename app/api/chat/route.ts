import type { ChatTurn } from "@/lib/facts";
import { handleChat } from "@/lib/handle-chat";
import { completeLive, liveConfigured } from "@/lib/live";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { connection } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      }),
    )
    .min(1)
    .max(24),
});

export async function GET() {
  await connection();
  return Response.json({ mode: liveConfigured() ? "live" : "demo" });
}

export async function POST(request: Request) {
  await connection();
  const limit = rateLimit(clientIp(request));
  if (!limit.ok) {
    return Response.json(
      { error: "Too many messages. Please wait a few minutes and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return Response.json({ error: "Could not read that message." }, { status: 400 });
  }
  if (raw.length > 80_000) {
    return Response.json({ error: "That message is too large." }, { status: 413 });
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return Response.json(
      { error: "That message could not be read." },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "Please send a message to the assistant." },
      { status: 400 },
    );
  }

  const messages: ChatTurn[] = parsed.data.messages
    .map((message) => ({ role: message.role, content: message.content.trim() }))
    .filter((message) => message.content.length > 0);

  if (
    messages.length === 0 ||
    messages.length > 24 ||
    messages.at(-1)?.role !== "user" ||
    messages.some((message) => message.content.length > 1500)
  ) {
    return Response.json(
      { error: "Please send a message to the assistant." },
      { status: 400 },
    );
  }

  const live = liveConfigured();
  const result = await handleChat({
    messages,
    live,
    complete: live
      ? (composed) => completeLive(messages, composed)
      : undefined,
  });

  if (result.status >= 500) {
    console.error("chat_request_failed");
  }

  return Response.json(result.body, { status: result.status });
}
