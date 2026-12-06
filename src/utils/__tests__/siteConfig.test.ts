import { describe, expect, it, afterEach } from "vitest";
import { DEFAULT_SITE_URL, resolveSiteUrl, buildOgImageUrl } from "../siteConfig";

describe("siteConfig URL resolution", () => {
  const originalSiteUrl = import.meta.env.VITE_SITE_URL;

  afterEach(() => {
    if (originalSiteUrl !== undefined) {
      import.meta.env.VITE_SITE_URL = originalSiteUrl;
    } else {
      delete import.meta.env.VITE_SITE_URL;
    }
  });

  it("falls back to DEFAULT_SITE_URL when unset, blank, or invalid", () => {
    expect(resolveSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("")).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("   ")).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("not-a-url")).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("ftp://files.example.com")).toBe(DEFAULT_SITE_URL);
  });

  it("normalizes configured http(s) URLs to origin without trailing slash or path", () => {
    expect(resolveSiteUrl("https://sentinel.example.com/")).toBe("https://sentinel.example.com");
    expect(resolveSiteUrl("https://staging.example.com/some/path?x=1")).toBe(
      "https://staging.example.com",
    );
  });

  it("builds an absolute og:image URL using VITE_SITE_URL or safe fallback", () => {
    delete import.meta.env.VITE_SITE_URL;
    expect(buildOgImageUrl()).toBe(`${DEFAULT_SITE_URL}/og-image.png`);

    import.meta.env.VITE_SITE_URL = "https://beta.velorixsentinel.example.com/";
    expect(buildOgImageUrl()).toBe("https://beta.velorixsentinel.example.com/og-image.png");
  });
});
