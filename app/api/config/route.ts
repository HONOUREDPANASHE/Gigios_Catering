import { config, groqConfigured } from "@/chatbot/config";
import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({
    audience: config.audience,
    voiceToggle: config.voiceToggle,
    groqConfigured: groqConfigured(),
  });
}
