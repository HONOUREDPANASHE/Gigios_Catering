import { readFileSync } from "node:fs";
import { join } from "node:path";

const contentDir = join(process.cwd(), "chatbot", "content");
export const readContent = (file: string) => readFileSync(join(contentDir, file), "utf8");

export type Menu = {
  business: { catering_phone: string; catering_email: string; [key: string]: unknown };
  categories: unknown[];
  [key: string]: unknown;
};

export const menu = JSON.parse(readContent("menu.json")) as Menu;
