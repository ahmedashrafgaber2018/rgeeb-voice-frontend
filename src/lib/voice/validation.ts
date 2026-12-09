import type { WidgetPosition } from "@/types/voice";

export const WIDGET_POSITIONS: WidgetPosition[] = ["bottom-left", "bottom-right"];

/**
 * Validates a domain for publishable key origin restrictions.
 * Rules:
 *  - Lowercase host
 *  - Optional leading `*.` for wildcards
 *  - No scheme (http://, https://), no path (/foo), no port (:8080)
 *  - IDN supported via URL parse of `https://${d.replace("*.","x.")}`
 */
export function validateDomain(domain: string): { valid: boolean; error?: string } {
  const d = domain.trim().toLowerCase();
  if (!d) {
    return { valid: false, error: "Domain cannot be empty" };
  }

  // Reject scheme, path, query, port
  if (
    d.includes("://") ||
    d.includes("/") ||
    d.includes(":") ||
    d.includes("?") ||
    d.includes("#")
  ) {
    return {
      valid: false,
      error: "Domain must not contain scheme (https://), port, or path",
    };
  }

  const testHost = d.startsWith("*.") ? "x." + d.slice(2) : d;

  try {
    const url = new URL(`https://${testHost}`);
    if (url.hostname !== testHost) {
      return { valid: false, error: "Invalid domain format" };
    }
    // Must contain at least one dot (e.g. example.com or localhost handled appropriately)
    if (!testHost.includes(".") && testHost !== "localhost") {
      return { valid: false, error: "Domain must have a valid extension" };
    }
  } catch {
    return { valid: false, error: "Invalid domain syntax" };
  }

  return { valid: true };
}

/**
 * Validates an array of domains:
 * Normalizes, strips duplicates, enforces max limit (20).
 */
export function normalizeDomains(domains: string[]): {
  domains: string[];
  errors: Record<string, string>;
} {
  const clean: string[] = [];
  const errors: Record<string, string> = {};
  const seen = new Set<string>();

  for (const raw of domains) {
    const d = raw.trim().toLowerCase();
    if (!d) continue;
    if (seen.has(d)) continue;
    seen.add(d);

    const check = validateDomain(d);
    if (!check.valid) {
      errors[raw] = check.error || "Invalid domain";
    } else {
      clean.push(d);
    }
  }

  return { domains: clean.slice(0, 20), errors };
}

/**
 * Validates a 6-digit hex color string (e.g. #FE9920).
 */
export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

/**
 * Validates tool name:
 * snake_case, 3–40 characters, starts with a lowercase letter, letters/numbers/underscores only.
 */
export function validateToolName(name: string): boolean {
  if (!name || name.length < 3 || name.length > 40) return false;
  return /^[a-z][a-z0-9_]*$/.test(name);
}

export interface ToolUrlValidationResult {
  valid: boolean;
  errorKey?:
    | "urlRequired"
    | "urlMustBeHttps"
    | "urlInvalid"
    | "urlNotAllowed"
    | "urlPlaceholderInHost"
    | "urlInvalidHost";
  defaultMessage?: string;
}

const DISALLOWED_TOOL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "example.edu",
  "localhost",
]);

const DISALLOWED_TOOL_TLDS = [".example", ".invalid", ".test", ".localhost", ".local"];

/**
 * Validates a tool endpoint URL:
 * - Must be non-empty and start with https://
 * - Host must not be empty or contain placeholders
 * - Rejects reserved / mock domains (example.com, localhost, .test, private IPs) to match backend SSRF protection
 * - Must have a valid domain structure with a valid TLD
 */
export function validateToolUrl(url: string): ToolUrlValidationResult {
  const trimmed = (url || "").trim();
  if (!trimmed) {
    return {
      valid: false,
      errorKey: "urlRequired",
      defaultMessage: "Endpoint URL is required.",
    };
  }

  // Must strictly start with https://
  if (!/^https:\/\//i.test(trimmed)) {
    return {
      valid: false,
      errorKey: "urlMustBeHttps",
      defaultMessage: "URL must use secure https protocol.",
    };
  }

  // Check if someone placed {param} in the domain authority section (before the path)
  const afterScheme = trimmed.slice(8);
  const slashIndex = afterScheme.indexOf("/");
  const hostPart = slashIndex === -1 ? afterScheme : afterScheme.slice(0, slashIndex);

  if (hostPart.includes("{") || hostPart.includes("}")) {
    return {
      valid: false,
      errorKey: "urlPlaceholderInHost",
      defaultMessage: "Placeholders like {param} cannot be placed in the domain name.",
    };
  }

  // Sanitize path placeholders for URL constructor parsing
  const sanitizedForParse = trimmed.replace(/\{[a-zA-Z0-9_]+\}/g, "param");

  let parsed: URL;
  try {
    parsed = new URL(sanitizedForParse);
  } catch {
    return {
      valid: false,
      errorKey: "urlInvalid",
      defaultMessage: "Invalid URL syntax.",
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      errorKey: "urlMustBeHttps",
      defaultMessage: "URL must use secure https:// protocol.",
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname) {
    return {
      valid: false,
      errorKey: "urlInvalidHost",
      defaultMessage: "URL domain is missing or invalid.",
    };
  }

  // Check disallowed exact hosts or subdomains (e.g. api.example.com, test.example.org)
  const isDisallowedHost =
    DISALLOWED_TOOL_DOMAINS.has(hostname) ||
    Array.from(DISALLOWED_TOOL_DOMAINS).some((d) => hostname === d || hostname.endsWith("." + d));

  const hasDisallowedTld = DISALLOWED_TOOL_TLDS.some((tld) => hostname.endsWith(tld));

  // Check loopback / private IP patterns
  const isLoopbackOrPrivate =
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    hostname === "::1" ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^169\.254\.\d{1,3}\.\d{1,3}$/.test(hostname);

  if (isDisallowedHost || hasDisallowedTld || isLoopbackOrPrivate) {
    return {
      valid: false,
      errorKey: "urlNotAllowed",
      defaultMessage:
        "This URL domain is reserved or not allowed (e.g. example.com, localhost). Please provide a live, reachable HTTPS endpoint.",
    };
  }

  // Must have at least one dot in hostname and a valid TLD of >= 2 characters
  if (!hostname.includes(".") || hostname.startsWith(".") || hostname.endsWith(".")) {
    return {
      valid: false,
      errorKey: "urlInvalidHost",
      defaultMessage: "Please enter a valid domain name with extension (e.g. api.yourdomain.com)",
    };
  }

  const parts = hostname.split(".");
  const tld = parts[parts.length - 1];
  if (tld.length < 2) {
    return {
      valid: false,
      errorKey: "urlInvalidHost",
      defaultMessage: "Invalid domain extension.",
    };
  }

  return { valid: true };
}

/**
 * Validates a tool URL: must start with https:// and pass domain checks.
 */
export function isValidToolUrl(url: string): boolean {
  return validateToolUrl(url).valid;
}

/**
 * Extracts `{paramName}` placeholders from a URL template.
 */
export function extractUrlPlaceholders(url: string): string[] {
  const matches = url.match(/\{([a-zA-Z0-9_]+)\}/g);
  if (!matches) return [];
  return matches.map((m) => m.slice(1, -1));
}
