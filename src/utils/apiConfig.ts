/**
 * Centralised API configuration.
 *
 * The frontend and backend are deployed independently, so the API origin is
 * taken from `VITE_API_BASE_URL` and never inferred from the page origin.
 *
 * This module resolves that value once, validates it, and reports a precise
 * problem so the UI can render a professional configuration message instead of
 * failing with an opaque network error.
 */

export type ApiConfigProblemKind = "missing" | "invalid-url" | "unreachable-localhost";

export interface ApiConfigProblem {
  kind: ApiConfigProblemKind;
  title: string;
  message: string;
}

export interface ApiConfig {
  /** Absolute (or same-origin) base URL used by the HTTP client (normalized to end in `/v1`). */
  baseUrl: string;
  /** True when the API is expected to be reachable from this browser. */
  isUsable: boolean;
  /** Set when the configuration cannot work in the current environment. */
  problem: ApiConfigProblem | null;
  /** True when the app is served from a remote host (e.g. a hosted preview). */
  isRemoteHost: boolean;
  /** Non-fatal normalization warnings (e.g. trailing slash, missing `/v1`, duplicate `/v1/v1`). */
  warnings: string[];
}

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "::1"]);

export function isLocalHostname(hostname: string): boolean {
  return LOCAL_HOSTNAMES.has(hostname.toLowerCase());
}

/** True when the document is being served from something other than the local machine. */
export function detectRemoteHost(): boolean {
  if (typeof window === "undefined" || !window.location) return false;
  return !isLocalHostname(window.location.hostname);
}

function parseAbsolute(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function normalizeBaseUrl(
  rawUrl: string,
  parsed: URL | null,
): { baseUrl: string; warnings: string[] } {
  const warnings: string[] = [];
  let url = rawUrl;

  if (/\/+$/.test(url)) {
    url = url.replace(/\/+$/, "");
    const msg =
      'VITE_API_BASE_URL ended with a trailing slash ("/"); normalized by stripping trailing slashes.';
    warnings.push(msg);
    console.warn(`[apiConfig] ${msg}`);
  }

  if (/(\/v1){2,}$/i.test(url)) {
    url = url.replace(/(\/v1)+$/i, "/v1");
    const msg =
      'VITE_API_BASE_URL contained duplicate "/v1" segments (".../v1/v1"); normalized to end with "/v1".';
    warnings.push(msg);
    console.warn(`[apiConfig] ${msg}`);
  } else if (!/\/v1$/i.test(url)) {
    const isBareOrigin = parsed !== null && (parsed.pathname === "/" || parsed.pathname === "");
    if (url === "" || isBareOrigin) {
      url = `${url}/api/v1`;
      const msg =
        'VITE_API_BASE_URL lacked "/api/v1"; normalized to append "/api/v1". Expected format: https://<host>/api/v1.';
      warnings.push(msg);
      console.warn(`[apiConfig] ${msg}`);
    } else {
      url = `${url}/v1`;
      const msg =
        'VITE_API_BASE_URL lacked the "/v1" path suffix; normalized to append "/v1". Expected format: https://<host>/api/v1.';
      warnings.push(msg);
      console.warn(`[apiConfig] ${msg}`);
    }
  }

  return { baseUrl: url, warnings };
}

/**
 * Resolves the API configuration from the configured environment string.
 *
 * In development, unconfigured instances default to the local backend (`http://localhost:8080/api/v1`).
 * In production or remote deployments, unconfigured instances fail fast
 * and prevent unintentional traffic to production.
 */
export function resolveApiConfig(
  rawValue: string | undefined,
  isRemoteHost: boolean,
  isDev: boolean = Boolean(import.meta.env?.DEV),
): ApiConfig {
  const configured = rawValue?.trim();

  if (!configured) {
    // In development, default to local backend; in production, fail fast if unconfigured
    if (isDev) {
      return {
        baseUrl: "http://localhost:8080/api/v1",
        isUsable: true,
        isRemoteHost: false,
        problem: null,
        warnings: [],
      };
    }
    return {
      baseUrl: "",
      isUsable: false,
      isRemoteHost,
      problem: {
        kind: "missing",
        title: "API URL is not configured",
        message: "VITE_API_BASE_URL is not configured.",
      },
      warnings: [],
    };
  }

  // Relative values are only valid when a same-origin reverse proxy serves the API.
  if (configured.startsWith("/")) {
    const { baseUrl, warnings } = normalizeBaseUrl(configured, null);
    return {
      baseUrl,
      isUsable: true,
      isRemoteHost,
      problem: null,
      warnings,
    };
  }

  const parsed = parseAbsolute(configured);
  if (!parsed || !/^https?:$/.test(parsed.protocol)) {
    return {
      baseUrl: "",
      isUsable: false,
      isRemoteHost,
      problem: {
        kind: "invalid-url",
        title: "API URL is invalid",
        message:
          `VITE_API_BASE_URL ("${configured}") is not a valid http(s) URL. ` +
          "Use an absolute URL such as https://your-api.onrender.com/api/v1.",
      },
      warnings: [],
    };
  }

  const { baseUrl, warnings } = normalizeBaseUrl(configured, parsed);

  // A remotely served frontend can never reach a backend on the viewer's machine.
  if (isRemoteHost && isLocalHostname(parsed.hostname)) {
    return {
      baseUrl,
      isUsable: false,
      isRemoteHost,
      problem: {
        kind: "unreachable-localhost",
        title: "This preview cannot reach your local backend",
        message:
          "The Velorix Sentinel frontend is running remotely, but the API is configured at " +
          `${parsed.origin}, which only exists on your own machine. Set VITE_API_BASE_URL to your ` +
          "deployed API endpoint and redeploy the frontend.",
      },
      warnings,
    };
  }

  return { baseUrl, isUsable: true, isRemoteHost, problem: null, warnings };
}

/** Derives the API root (without `/v1`) for non-versioned endpoints such as `/api/oauth2/authorization/*`. */
export function getApiRootUrl(baseUrl: string = API_BASE_URL): string {
  return baseUrl.replace(/\/v1\/?$/i, "").replace(/\/+$/, "");
}

export const apiConfig: ApiConfig = resolveApiConfig(
  import.meta.env.VITE_API_BASE_URL as string | undefined,
  detectRemoteHost(),
);

export const API_BASE_URL = apiConfig.baseUrl;
/** Generous: the hosted API may be cold-starting on its first request. */
export const API_TIMEOUT_MS = 30_000;
