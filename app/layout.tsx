import type { Metadata } from "next";
import { Caveat, VT323 } from "next/font/google";
import "./globals.css";

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-caveat",
  display: "swap",
});

const vt323 = VT323({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-vt323",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FaxRoll — Fax it. Learn it.",
  description:
    "Paste a URL or upload a PDF and receive a 1-page AI cheat sheet delivered as an animated thermal fax.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${caveat.variable} ${vt323.variable}`}>
      <body className="min-h-screen overflow-x-hidden bg-[#3b2515] text-zinc-900">
        {children}
      </body>
    </html>
  );
}
