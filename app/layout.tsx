import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body className="min-h-screen overflow-hidden bg-[#1a1008]">
        {children}
      </body>
    </html>
  );
}
