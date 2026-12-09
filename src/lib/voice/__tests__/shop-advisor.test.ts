import { describe, expect, it } from "vitest";
import {
  currencyDecimals,
  duplicateOptionIndexes,
  duplicateSkuIndexes,
  isValidImageUrl,
  isValidProductUrl,
  normalizeShopPrice,
  suggestShopSlug,
  toAsciiDigits,
  validateShopPrice,
  validateShopSlug,
} from "@/lib/voice/shopAdvisor";
import {
  SHOWCASE_ALL,
  filterShowcase,
  shopWindowVisible,
  showcaseCategories,
  storeLink,
  type ShowcaseProduct,
} from "@/lib/voice/shopShowcase";

describe("Shop Advisor slug & currency helpers", () => {
  it("validates slugs (required, length, format, reserved, valid)", () => {
    expect(validateShopSlug("")).toBe("required");
    expect(validateShopSlug("ab")).toBe("length");
    expect(validateShopSlug("My_Store!")).toBe("format");
    expect(validateShopSlug("admin")).toBe("reserved");
    expect(validateShopSlug("pricing")).toBe("reserved");
    expect(validateShopSlug("mezaj-cafe")).toBeNull();
  });

  it("suggests clean ASCII slugs from names", () => {
    expect(suggestShopSlug("Mezaj Café Riyadh!")).toBe("mezaj-cafe-riyadh");
    expect(suggestShopSlug("مقهى مزاج")).toBe("");
  });

  it("returns exact currency decimal places (3 for KWD/BHD/OMR, 0 for JPY, 2 default)", () => {
    expect(currencyDecimals("KWD")).toBe(3);
    expect(currencyDecimals("bhd")).toBe(3);
    expect(currencyDecimals("OMR")).toBe(3);
    expect(currencyDecimals("JPY")).toBe(0);
    expect(currencyDecimals("SAR")).toBe(2);
    expect(currencyDecimals("USD")).toBe(2);
  });
});

describe("Shop Advisor price, option & URL validation", () => {
  it("converts Arabic-Indic and Persian digits to ASCII", () => {
    expect(toAsciiDigits("١٥٫٥٠")).toBe("15.50");
    expect(toAsciiDigits("۱۲۳")).toBe("123");
  });

  it("validates string prices without losing decimals", () => {
    expect(validateShopPrice("", 2)).toBe("required");
    expect(validateShopPrice("abc", 2)).toBe("invalid");
    expect(validateShopPrice("0", 2)).toBe("positive");
    expect(validateShopPrice("1.234", 2)).toBe("decimals");
    expect(validateShopPrice("1.234", 3)).toBeNull();
    expect(validateShopPrice("500", 0)).toBeNull();
    expect(validateShopPrice("500.5", 0)).toBe("decimals");
    expect(validateShopPrice("1000000000", 2)).toBe("max");
  });

  it("normalizes prices as strings preserving precision", () => {
    expect(normalizeShopPrice("0015.50")).toBe("15.5");
    expect(normalizeShopPrice("١.٢٥٠")).toBe("1.25");
  });

  it("detects duplicate option names (case & whitespace insensitive) and SKUs (case-sensitive)", () => {
    expect(duplicateOptionIndexes(["Large", " small ", "large"])).toEqual([2]);
    expect(duplicateOptionIndexes(["Small", "Medium", "Large"])).toEqual([]);
    expect(duplicateSkuIndexes(["SKU-1", "", "SKU-1"])).toEqual([2]);
    expect(duplicateSkuIndexes(["SKU-1", "", "sku-1"])).toEqual([]);
  });

  it("validates product and https-only image URLs", () => {
    expect(isValidProductUrl("https://store.com/menu#item-25")).toBe(true);
    expect(isValidProductUrl("http://store.com/p/1")).toBe(true);
    expect(isValidProductUrl("javascript:alert(1)")).toBe(false);
    expect(isValidImageUrl("https://cdn.store.com/img.png")).toBe(true);
    expect(isValidImageUrl("http://cdn.store.com/img.png")).toBe(false);
  });
});

describe("Shop Advisor showcase helpers", () => {
  const products: ShowcaseProduct[] = [
    {
      title: "Latte",
      url: "https://mezaj.sa/menu#latte",
      image_url: "https://mezaj.sa/latte.jpg",
      category: "Coffee",
      price_from: "18.00",
    },
    {
      title: "Matcha",
      url: "https://mezaj.sa/menu#matcha",
      image_url: null,
      category: "Tea",
      price_from: "22.00",
    },
  ];

  it("extracts distinct categories and filters products", () => {
    expect(showcaseCategories(products)).toEqual(["Coffee", "Tea"]);
    expect(filterShowcase(products, SHOWCASE_ALL)).toHaveLength(2);
    expect(filterShowcase(products, "Tea").map((p) => p.title)).toEqual(["Matcha"]);
  });

  it("hides shop window once assistant shows live cards", () => {
    expect(shopWindowVisible("ready", 2, 0)).toBe(true);
    expect(shopWindowVisible("in_call", 2, 0)).toBe(true);
    expect(shopWindowVisible("in_call", 2, 1)).toBe(false);
    expect(shopWindowVisible("loading", 2, 0)).toBe(false);
  });

  it("derives store homepage link from product URLs", () => {
    const link = storeLink(products);
    expect(link?.host).toBe("mezaj.sa");
    expect(link?.href).toBe("https://mezaj.sa");
  });
});
