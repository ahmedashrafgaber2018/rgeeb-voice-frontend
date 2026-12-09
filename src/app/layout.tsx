import type { Metadata, Viewport } from "next";
import { getLanguageInitScript, getThemeInitScript } from "@ahmedashrafgaber2018/ui/server";
import { Cairo, Inter } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const cairo = Cairo({ subsets: ["arabic"], variable: "--font-cairo" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#263450" },
    { media: "(prefers-color-scheme: dark)", color: "#1c2d45" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "Rgeeb Voice — AI Voice Agent & Shop Advisor",
    template: "%s | Rgeeb Voice",
  },
  description: "AI voice agents that handle calls, bookings, and shop recommendations around the clock.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Rgeeb Voice",
  },
  icons: { icon: "/favicon.svg", apple: "/icons/apple-touch-icon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      data-product="voice"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${cairo.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: getThemeInitScript({ storageKey: "voice.theme", defaultTheme: "light" }) }} />
        <script dangerouslySetInnerHTML={{ __html: getLanguageInitScript({ storageKey: "voice.language", fallback: "en" }) }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
