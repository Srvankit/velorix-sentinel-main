import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";

describe("Frontend Netlify Security Headers & CSP (Task 5.4, H8)", () => {
  const rootDir = path.resolve(__dirname, "../..");
  const headersPath = path.join(rootDir, "public", "_headers");
  const tomlPath = path.join(rootDir, "netlify.toml");

  const headersContent = fs.readFileSync(headersPath, "utf-8");
  const tomlContent = fs.readFileSync(tomlPath, "utf-8");

  describe("File Existence & Structure", () => {
    test("public/_headers exists", () => {
      expect(fs.existsSync(headersPath)).toBe(true);
    });

    test("netlify.toml exists", () => {
      expect(fs.existsSync(tomlPath)).toBe(true);
    });

    test("public/_headers applies to all paths (/*)", () => {
      expect(headersContent.startsWith("/*")).toBe(true);
    });

    test("netlify.toml contains [[headers]] block for all paths (/*)", () => {
      expect(tomlContent).toContain("[[headers]]");
      expect(tomlContent).toContain('for = "/*"');
      expect(tomlContent).toContain("[headers.values]");
    });
  });

  describe("Modern Security Headers Coverage (SecurityHeaders.com A+ Rating)", () => {
    const requiredHeaders = [
      "X-Frame-Options",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Strict-Transport-Security",
      "Content-Security-Policy",
    ];

    test("public/_headers contains all 6 required security headers", () => {
      for (const header of requiredHeaders) {
        expect(headersContent).toContain(header);
      }
    });

    test("netlify.toml mirrors all 6 required security headers", () => {
      for (const header of requiredHeaders) {
        expect(tomlContent).toContain(header);
      }
    });
  });

  describe("Clickjacking & Frame Embedding Protections", () => {
    test("X-Frame-Options is set to DENY in both files", () => {
      expect(headersContent).toContain("X-Frame-Options: DENY");
      expect(tomlContent).toContain('X-Frame-Options = "DENY"');
    });

    test("CSP contains frame-ancestors 'none'", () => {
      expect(headersContent).toContain("frame-ancestors 'none'");
      expect(tomlContent).toContain("frame-ancestors 'none'");
    });
  });

  describe("MIME Sniffing & Referrer Protection", () => {
    test("X-Content-Type-Options is set to nosniff", () => {
      expect(headersContent).toContain("X-Content-Type-Options: nosniff");
      expect(tomlContent).toContain('X-Content-Type-Options = "nosniff"');
    });

    test("Referrer-Policy is strict-origin-when-cross-origin", () => {
      expect(headersContent).toContain("Referrer-Policy: strict-origin-when-cross-origin");
      expect(tomlContent).toContain('Referrer-Policy = "strict-origin-when-cross-origin"');
    });
  });

  describe("HSTS (HTTP Strict Transport Security)", () => {
    test("HSTS specifies max-age of at least 1 year (31536000), includeSubDomains, and preload", () => {
      const expectedHsts =
        "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload";
      expect(headersContent).toContain(expectedHsts);
      expect(tomlContent).toContain(
        'Strict-Transport-Security = "max-age=31536000; includeSubDomains; preload"',
      );
    });
  });

  describe("Permissions-Policy Restrictions", () => {
    test("disables high-risk device APIs (camera, microphone, geolocation)", () => {
      const expectedPolicy = "Permissions-Policy: camera=(), microphone=(), geolocation=()";
      expect(headersContent).toContain(expectedPolicy);
      expect(tomlContent).toContain(
        'Permissions-Policy = "camera=(), microphone=(), geolocation=()"',
      );
    });
  });

  describe("Content Security Policy (CSP) Directives", () => {
    test("restricts default-src to 'self'", () => {
      expect(headersContent).toContain("default-src 'self'");
      expect(tomlContent).toContain("default-src 'self'");
    });

    test("allows script-src 'self' and 'unsafe-inline' for modern bundle bootstrap", () => {
      expect(headersContent).toContain("script-src 'self' 'unsafe-inline'");
      expect(tomlContent).toContain("script-src 'self' 'unsafe-inline'");
    });

    test("allows Google Fonts in style-src and font-src", () => {
      expect(headersContent).toContain(
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      );
      expect(tomlContent).toContain(
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      );
      expect(headersContent).toContain("font-src 'self' https://fonts.gstatic.com");
      expect(tomlContent).toContain("font-src 'self' https://fonts.gstatic.com");
    });

    test("allows images from self, data: URIs, and https:", () => {
      expect(headersContent).toContain("img-src 'self' data: https:");
      expect(tomlContent).toContain("img-src 'self' data: https:");
    });

    test("allowlists backend on Render and Supabase in connect-src", () => {
      expect(headersContent).toContain(
        "connect-src 'self' https://velorix-sentinel-backend.onrender.com https://*.supabase.co",
      );
      expect(tomlContent).toContain(
        "connect-src 'self' https://velorix-sentinel-backend.onrender.com https://*.supabase.co",
      );
    });

    test("prohibits unsafe-eval and wildcard hostnames in CSP", () => {
      expect(headersContent).not.toContain("'unsafe-eval'");
      expect(tomlContent).not.toContain("'unsafe-eval'");
      expect(headersContent).not.toContain("https://*.onrender.com");
      expect(tomlContent).not.toContain("https://*.onrender.com");
    });
  });

  describe("Staging Environment CSP Separation & Generator (Task 8.1)", () => {
    test("netlify.toml defines context.staging headers with staging backend origin", () => {
      expect(tomlContent).toContain("[context.staging]");
      expect(tomlContent).toContain("[context.staging.headers]");
      expect(tomlContent).toContain(
        "connect-src 'self' https://velorix-sentinel-backend-staging.onrender.com https://*.supabase.co",
      );
    });

    test("staging context in netlify.toml does NOT contain production backend host", () => {
      const stagingBlockMatch = tomlContent.match(
        /\[context\.staging\.headers\][\s\S]*?Content-Security-Policy\s*=\s*"([^"]+)"/,
      );
      expect(stagingBlockMatch).not.toBeNull();
      const stagingCsp = stagingBlockMatch![1];
      expect(stagingCsp).toContain("https://velorix-sentinel-backend-staging.onrender.com");
      expect(stagingCsp).not.toContain("https://velorix-sentinel-backend.onrender.com");
      expect(stagingCsp).not.toContain("https://*.onrender.com");
    });

    test("generate-headers derives staging origin from VITE_API_BASE_URL", async () => {
      const {
        buildContentSecurityPolicy,
        resolveBackendOrigin,
        STAGING_BACKEND_ORIGIN,
        PRODUCTION_BACKEND_ORIGIN,
      } = await import("../../scripts/generate-headers.js");

      // Staging URL input with /api/v1 base path
      const stagingOrigin = resolveBackendOrigin(
        "https://velorix-sentinel-backend-staging.onrender.com/api/v1",
      );
      expect(stagingOrigin).toBe(STAGING_BACKEND_ORIGIN);

      const stagingCsp = buildContentSecurityPolicy(
        "https://velorix-sentinel-backend-staging.onrender.com/api/v1",
      );
      expect(stagingCsp).toContain(
        `connect-src 'self' ${STAGING_BACKEND_ORIGIN} https://*.supabase.co;`,
      );
      expect(stagingCsp).not.toContain(PRODUCTION_BACKEND_ORIGIN);
      expect(stagingCsp).not.toContain("https://*.onrender.com");

      // Default fallback
      const defaultOrigin = resolveBackendOrigin("");
      expect(defaultOrigin).toBe(PRODUCTION_BACKEND_ORIGIN);
      const defaultCsp = buildContentSecurityPolicy("");
      expect(defaultCsp).toContain(
        `connect-src 'self' ${PRODUCTION_BACKEND_ORIGIN} https://*.supabase.co;`,
      );
    });

    test("generated headers and netlify.toml consistently define long-lived cache headers for /brand/* and web icons", async () => {
      const { buildHeadersFileContent, PRODUCTION_BACKEND_ORIGIN } =
        await import("../../scripts/generate-headers.js");
      const generated = buildHeadersFileContent(PRODUCTION_BACKEND_ORIGIN);

      const cachedPaths = [
        "/brand/*",
        "/favicon.ico",
        "/favicon.svg",
        "/favicon-16x16.png",
        "/favicon-32x32.png",
        "/apple-touch-icon.png",
        "/icon-192.png",
        "/icon-512.png",
        "/og-image.png",
        "/site.webmanifest",
      ];

      for (const assetPath of cachedPaths) {
        expect(generated).toContain(`${assetPath}\n`);
        expect(headersContent).toContain(`${assetPath}`);
        expect(tomlContent).toContain(`for = "${assetPath}"`);
      }

      expect(generated).toContain("Cache-Control: public, max-age=31536000, immutable");
      expect(headersContent).toContain("Cache-Control: public, max-age=31536000, immutable");
      expect(tomlContent).toContain('Cache-Control = "public, max-age=31536000, immutable"');
    });
  });
});
