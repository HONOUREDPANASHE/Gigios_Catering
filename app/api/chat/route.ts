import { parseMessages, runChat } from "@/chatbot/chat";
import { config } from "@/chatbot/config";
import { clientIp, rateLimit } from "@/chatbot/rate-limit";
import { connection } from "next/server";

function hostOf(value: string): string | null {
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

// Only this site's own pages may spend the Groq key. A browser always sends Origin on this POST.
export function chatOriginAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const originHost = hostOf(origin);
  if (!originHost) return false;
  const requestHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (requestHost && originHost === requestHost.split(",")[0]?.trim()) return true;
  return config.allowedOrigins.some((allowed) => hostOf(allowed) === originHost || allowed === originHost);
}

export async function POST(request: Request) {
  await connection();
  if (!chatOriginAllowed(request)) {
    return Response.json({ error: "Open the catering page to use the assistant." }, { status: 403 });
  }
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
