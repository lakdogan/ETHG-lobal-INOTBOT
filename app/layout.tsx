import type { Metadata } from "next";
import { Manrope } from "next/font/google";

import { AppProviders } from "@/app/providers";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "HumanGate",
  description: "Wallet, World ID, and human-only purchase and claim demos.",
  icons: {
    icon: "/humangate-logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={manrope.variable}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
