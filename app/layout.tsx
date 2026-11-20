import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, DM_Sans, Fredoka } from "next/font/google";
import "./globals.css";

const placa = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-placa",
});

const troia = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-troia",
});

const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
});

const wordmark = Fredoka({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-wordmark",
});

export const metadata: Metadata = {
  title: "Gigio’s Catering | Evanston",
  description:
    "Browse Gigio’s Pizza catering menu in Evanston and plan a group order with the catering assistant. This page prepares a summary you can send to the restaurant.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e8292c",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${placa.variable} ${troia.variable} ${display.variable} ${wordmark.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-ink">
        <a
          href="#catering-menu"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to the catering menu
        </a>
        {children}
      </body>
    </html>
  );
}
