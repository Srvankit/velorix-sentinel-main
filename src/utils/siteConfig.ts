/**
 * Canonical public site URL resolution for metadata (Open Graph, Twitter Cards, canonicals).
 *
 * Uses build-time `VITE_SITE_URL` when configured as an absolute http(s) URL, falling
 * back safely to the production Netlify origin so `og:image` is always an absolute HTTPS URL.
 */

export const DEFAULT_SITE_URL = "https://velorixsentinel.netlify.app";

export function resolveSiteUrl(rawSiteUrl: string | undefined): string {
  const configured = rawSiteUrl?.trim();
  if (!configured) {
    return DEFAULT_SITE_URL;
  }

  try {
    const parsed = new URL(configured);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
  } catch {
    // Fall back safely when invalid
  }

  return DEFAULT_SITE_URL;
}

export function buildOgImageUrl(rawSiteUrl?: string): string {
  const siteUrl = resolveSiteUrl(
    rawSiteUrl ?? (import.meta.env.VITE_SITE_URL as string | undefined),
  );
  return `${siteUrl}/og-image.png`;
}
