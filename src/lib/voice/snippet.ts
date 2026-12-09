import type { WidgetSnippetOptions, WidgetPosition, VoiceLanguage } from "@/types/voice";

export const WIDGET_POSITIONS: WidgetPosition[] = ["bottom-left", "bottom-right"];

export function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function extractKeyFromSnippet(snippet: string): string | null {
  const match = snippet.match(/data-key="([^"]+)"/);
  return match ? match[1] : null;
}

export function buildSnippet(options: WidgetSnippetOptions): string {
  const { scriptUrl, key, agentId, lang, theme, position, title, greeting } = options;

  const parts: string[] = [
    `<script src="${escapeHtmlAttr(scriptUrl)}"`,
    `data-key="${escapeHtmlAttr(key)}"`,
  ];

  if (agentId) {
    parts.push(`data-agent="${escapeHtmlAttr(agentId)}"`);
  }

  parts.push(`data-lang="${escapeHtmlAttr(lang)}"`);
  parts.push(`data-theme="${escapeHtmlAttr(theme)}"`);
  parts.push(`data-position="${escapeHtmlAttr(position)}"`);

  if (title && title.trim()) {
    parts.push(`data-title="${escapeHtmlAttr(title.trim())}"`);
  }

  if (greeting && greeting.trim()) {
    parts.push(`data-greeting="${escapeHtmlAttr(greeting.trim())}"`);
  }

  parts.push("async></script>");

  return parts.join(" ");
}

export function buildFrameworkSnippet(
  framework: "html" | "wordpress" | "shopify" | "salla" | "nextjs",
  snippet: string,
): string {
  switch (framework) {
    case "nextjs":
      return `// app/layout.tsx or pages/_app.tsx
import Script from "next/script";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        {children}
        ${snippet.replace("<script ", "<Script ").replace("></script>", ' strategy="lazyOnload" />')}
      </body>
    </html>
  );
}`;
    case "wordpress":
      return `<!-- Add to Appearance > Theme File Editor > footer.php before </body> -->
${snippet}`;
    case "shopify":
      return `<!-- Add to Online Store > Themes > Edit code > layout/theme.liquid before </body> -->
${snippet}`;
    case "salla":
      return `<!-- Add in Salla Dashboard > App Store / Custom Code > Body Scripts -->
${snippet}`;
    case "html":
    default:
      return `<!-- Paste right before the closing </body> tag of your website -->
${snippet}`;
  }
}
