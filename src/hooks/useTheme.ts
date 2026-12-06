import { useCallback, useContext, useEffect, useState } from "react";

import {
  ThemeContext,
  applyThemeToDocument,
  persistTheme,
  readStoredTheme,
  resolveInitialTheme,
  type Theme,
  type ThemeContextValue,
} from "@/context/theme-context";

/**
 * Access the active UI theme and toggle helpers. When used outside `ThemeProvider`
 * (e.g. isolated component unit tests), syncs directly with `document.documentElement`
 * and `localStorage`.
 */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  const [fallbackTheme, setFallbackTheme] = useState<Theme>(() => {
    const stored = readStoredTheme();
    if (stored) return stored;
    if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) {
      return "dark";
    }
    return resolveInitialTheme();
  });

  useEffect(() => {
    if (ctx || typeof document === "undefined") return;

    const root = document.documentElement;
    if (typeof MutationObserver !== "undefined") {
      const observer = new MutationObserver(() => {
        setFallbackTheme(root.classList.contains("dark") ? "dark" : "light");
      });
      observer.observe(root, { attributes: true, attributeFilter: ["class"] });
      return () => observer.disconnect();
    }
  }, [ctx]);

  const setFallback = useCallback((next: Theme) => {
    setFallbackTheme(next);
    applyThemeToDocument(next);
    persistTheme(next);
  }, []);

  const toggleFallback = useCallback(() => {
    setFallbackTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      applyThemeToDocument(next);
      persistTheme(next);
      return next;
    });
  }, []);

  if (ctx) return ctx;

  return {
    theme: fallbackTheme,
    resolvedTheme: fallbackTheme,
    setTheme: setFallback,
    toggleTheme: toggleFallback,
  };
}
