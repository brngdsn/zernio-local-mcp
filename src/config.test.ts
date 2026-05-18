import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const goodKey = "sk_" + "a".repeat(64);

describe("loadConfig", () => {
  it("loads defaults when ZERNIO_API_KEY is valid", () => {
    const cfg = loadConfig({ ZERNIO_API_KEY: goodKey } as NodeJS.ProcessEnv);
    expect(cfg.apiKey).toBe(goodKey);
    expect(cfg.baseUrl).toBe("https://zernio.com/api/v1");
  });

  it("throws when ZERNIO_API_KEY is missing", () => {
    expect(() => loadConfig({} as NodeJS.ProcessEnv)).toThrow(/ZERNIO_API_KEY is required/);
  });

  it("throws when ZERNIO_API_KEY has bad format", () => {
    expect(() => loadConfig({ ZERNIO_API_KEY: "abc" } as NodeJS.ProcessEnv)).toThrow(
      /format is invalid/
    );
  });

  it("rejects non-HTTPS baseUrl", () => {
    expect(() =>
      loadConfig({
        ZERNIO_API_KEY: goodKey,
        ZERNIO_BASE_URL: "http://example.com",
      } as NodeJS.ProcessEnv)
    ).toThrow(/HTTPS/);
  });

  it("strips trailing slash from baseUrl", () => {
    const cfg = loadConfig({
      ZERNIO_API_KEY: goodKey,
      ZERNIO_BASE_URL: "https://staging.zernio.com/api/v1/",
    } as NodeJS.ProcessEnv);
    expect(cfg.baseUrl).toBe("https://staging.zernio.com/api/v1");
  });
});
