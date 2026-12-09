#!/usr/bin/env node
// Prevents rendering raw secrets in JSX and forbids dangerouslySetInnerHTML outside root layout init scripts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SRC = resolve(ROOT, "src");

const ALLOWED_SECRET_FILE = "SecretField.tsx";
const ALLOWED_HTML_FILE = join("src", "app", "layout.tsx");
const SECRET_FIELDS = "(?:key|token|api_key|apiKey|secret|password|auth_password|business_number)";
const JSX_TEXT_SECRET = new RegExp(
  `>\\s*\\{\\s*(?:[\\w$]+\\??\\.)+${SECRET_FIELDS}\\b[^}]*\\}|\\{\\s*\`[^\`]*\\$\\{[^}]*\\.${SECRET_FIELDS}\\b[^}]*\\}[^\`]*\`\\s*\\}`,
  "g",
);
const NON_SECRET_OWNERS =
  /\b(?:connector|c|plan|p|option|opt|o|feature|f|tab|t|fw|framework|step|s|item|it|i|template|tpl|flag|nav|group|g|child|entry|e|row|r|col|column|k|reason|service|svc)\b\??\.key\b/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (name === "node_modules" || name.startsWith(".")) continue;
      walk(full, out);
    } else if (/\.(tsx|jsx)$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

const files = walk(SRC);
const violations = [];

for (const file of files) {
  const rel = relative(ROOT, file);
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, idx) => {
    if (line.includes("dangerouslySetInnerHTML") && rel !== ALLOWED_HTML_FILE) {
      violations.push(`${rel}:${idx + 1}: dangerouslySetInnerHTML`);
    }
    if (basename(file) === ALLOWED_SECRET_FILE) return;
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    let m;
    JSX_TEXT_SECRET.lastIndex = 0;
    while ((m = JSX_TEXT_SECRET.exec(line)) !== null) {
      const expr = m[0];
      if (/\.key\b/.test(expr) && NON_SECRET_OWNERS.test(expr)) continue;
      if (/key_prefix|\.prefix\b|masked|•/.test(expr)) continue;
      violations.push(`${rel}:${idx + 1}: ${expr.trim()}`);
    }
  });
}

if (violations.length > 0) {
  console.error(`secrets:check failed (${violations.length}):\n  ${violations.join("\n  ")}`);
  process.exit(1);
}
console.log(`secrets:check passed (${files.length} files).`);
