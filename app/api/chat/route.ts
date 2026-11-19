import { parseMessages, runChat } from "@/chatbot/chat";
import { clientIp, rateLimit } from "@/chatbot/rate-limit";
import { connection } from "next/server";

export async function POST(request: Request) {
  await connection();
  const limit = rateLimit(clientIp(request));
  if (!limit.ok) {
    return Response.json({ error: limit.message }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That message could not be read." }, { status: 400 });
  }

  const preview = parseMessages(body);
  if (typeof preview === "string") {
    return Response.json({ error: preview }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };
      try {
        await runChat(body, request.signal, send);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
