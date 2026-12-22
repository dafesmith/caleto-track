import { GeistMono } from "geist/font/mono";
import { Funnel_Display, Manrope } from "next/font/google";

// Caleto Track fonts (same as caleto.com): Manrope for text,
// Funnel Display for headings. Fetched from Google Fonts at build time.
export const display = Funnel_Display({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

export const body = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const geistMono = GeistMono;
