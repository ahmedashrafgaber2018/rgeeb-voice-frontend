import { getDirection, isRtlLanguage } from "@ahmedashrafgaber2018/ui";
import i18n from "i18next";

export type AppLanguage = "ar" | "en";

export function currentLocale(): AppLanguage {
  const lang = i18n.language || (typeof document !== "undefined" ? document.documentElement.lang : "ar");
  return lang?.toLowerCase().startsWith("en") ? "en" : "ar";
}

export function getLocaleCode(lang?: string): string {
  const resolved = lang ?? currentLocale();
  return resolved.toLowerCase().startsWith("ar") ? "ar-SA" : "en-US";
}

export function isAr(langOrI18n?: string | { language?: string }): boolean {
  const raw =
    typeof langOrI18n === "string"
      ? langOrI18n
      : langOrI18n && typeof langOrI18n === "object"
        ? langOrI18n.language
        : undefined;
  const resolved = raw ?? currentLocale();
  return resolved.toLowerCase().startsWith("ar");
}

export { getDirection, isRtlLanguage };
export default i18n;
