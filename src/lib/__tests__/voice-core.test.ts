import { describe, expect, it } from "vitest";
import { ApiError, activeLang } from "@/lib/api";
import { parseShowcase, safeImageUrl, safeWebUrl } from "@/lib/voice/shopShowcase";

describe("Voice API & Shop Advisor core helpers", () => {
  it("constructs ApiError with status, data, and retryAfterSec", () => {
    const err = new ApiError(429, "Too Many Attempts.", { data: { wait: 15 } }, 15);
    expect(err.status).toBe(429);
    expect(err.message).toBe("Too Many Attempts.");
    expect(err.data).toEqual({ wait: 15 });
    expect(err.retryAfterSec).toBe(15);
  });

  it("returns exact ar or en from activeLang()", () => {
    document.documentElement.lang = "ar-SA";
    expect(activeLang()).toBe("ar");
    document.documentElement.lang = "en-US";
    expect(activeLang()).toBe("en");
  });

  it("rejects javascript: and non-https image URLs in shopShowcase", () => {
    expect(safeWebUrl("javascript:alert(1)")).toBeNull();
    expect(safeWebUrl("https://shop.example.com/item#1")).toBe("https://shop.example.com/item#1");
    expect(safeImageUrl("http://shop.example.com/a.jpg")).toBeNull();
    expect(safeImageUrl("https://shop.example.com/a.jpg")).toBe("https://shop.example.com/a.jpg");
  });

  it("parses valid showcase products and drops malformed rows", () => {
    const res = parseShowcase({
      currency: "KWD",
      products: [
        {
          title: "Arabic Coffee",
          url: "https://shop.example.com/coffee",
          image_url: "https://shop.example.com/coffee.png",
          category: "Drinks",
          price_from: "1.250",
        },
        {
          title: "Bad Link",
          url: "javascript:void(0)",
          price_from: "2.000",
        },
      ],
    });
    expect(res.currency).toBe("KWD");
    expect(res.products).toHaveLength(1);
    expect(res.products[0].price_from).toBe("1.250");
  });
});
