/** Safely opens an https payment or external billing link in a new tab. */
export function openPaymentLink(url?: string | null, _opts?: unknown): boolean {
  if (!url || typeof window === "undefined") return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    window.open(parsed.toString(), "_blank", "noopener,noreferrer");
    return true;
  } catch {
    return false;
  }
}
