import { describe, expect, it } from "vitest";
import { env } from "./env";

describe("env", () => {
  it("defaults to the Voice Agent backend domain without trailing slashes", () => {
    expect(env.apiUrl).toBe("https://voice-api.rgeeb.com");
    expect(env.apiUrl.endsWith("/")).toBe(false);
  });
});
