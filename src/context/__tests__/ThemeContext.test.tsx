import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/layouts/DashboardLayout";
import { ThemeProvider } from "../ThemeContext";
import {
  THEME_COLOR_DARK,
  THEME_COLOR_LIGHT,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
} from "../theme-context";
import { useTheme } from "@/hooks/useTheme";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { children: React.ReactNode; to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    logout: vi.fn(),
    hasRole: () => true,
  }),
}));

vi.mock("@/hooks/useDashboard", () => ({
  useDashboardSummary: () => ({
    data: { runningAnalyses: 0 },
    isLoading: false,
  }),
}));

function ThemeProbe() {
  const { resolvedTheme, toggleTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="active-theme">{resolvedTheme}</span>
      <Logo variant="lockup" size="sm" />
      <button
        type="button"
        aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        aria-pressed={resolvedTheme === "dark"}
        onClick={toggleTheme}
      >
        Toggle
      </button>
      <button type="button" onClick={() => setTheme("light")}>
        Force Light
      </button>
      <button type="button" onClick={() => setTheme("dark")}>
        Force Dark
      </button>
    </div>
  );
}

function mockMatchMedia(prefersDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("dark") ? prefersDark : !prefersDark,
      media: query,
      onchange: null,
      addEventListener: (_event: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.add(cb);
      },
      removeEventListener: (_event: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.delete(cb);
      },
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  return {
    emitChange(nextDark: boolean) {
      listeners.forEach((cb) => cb({ matches: nextDark } as MediaQueryListEvent));
    },
  };
}

describe("ThemeProvider, ThemeToggle, and <Logo /> polarity", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it("defaults to dark theme when OS prefers-color-scheme: dark matches", () => {
    mockMatchMedia(true);

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("active-theme")).toHaveTextContent("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(screen.getByRole("img", { name: "Velorix Sentinel" })).toHaveAttribute(
      "src",
      "/brand/vs-icon.svg",
    );
  });

  it("defaults to light theme when OS prefers-color-scheme: light is active", () => {
    mockMatchMedia(false);

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("active-theme")).toHaveTextContent("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(screen.getByRole("img", { name: "Velorix Sentinel" })).toHaveAttribute(
      "src",
      "/brand/vs-icon-dark-on-light.png",
    );
  });

  it("applies and persists theme to localStorage and html.dark when toggled", () => {
    mockMatchMedia(true);

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    const toggleBtn = screen.getByRole("button", { name: "Switch to light theme" });
    fireEvent.click(toggleBtn);

    expect(screen.getByTestId("active-theme")).toHaveTextContent("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(screen.getByRole("img", { name: "Velorix Sentinel" })).toHaveAttribute(
      "src",
      "/brand/vs-icon-dark-on-light.png",
    );

    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));

    expect(screen.getByTestId("active-theme")).toHaveTextContent("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(screen.getByRole("img", { name: "Velorix Sentinel" })).toHaveAttribute(
      "src",
      "/brand/vs-icon.svg",
    );
  });

  it("restores stored theme over system preference", () => {
    mockMatchMedia(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("active-theme")).toHaveTextContent("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("executes THEME_INIT_SCRIPT synchronously before paint for both stored light and system light", () => {
    const meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    meta.setAttribute("content", THEME_COLOR_DARK);
    document.head.appendChild(meta);

    try {
      mockMatchMedia(false);
      new Function(THEME_INIT_SCRIPT)();
      expect(document.documentElement.classList.contains("dark")).toBe(false);
      expect(document.documentElement.style.colorScheme).toBe("light");
      expect(meta.getAttribute("content")).toBe(THEME_COLOR_LIGHT);

      window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
      new Function(THEME_INIT_SCRIPT)();
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(document.documentElement.style.colorScheme).toBe("dark");
      expect(meta.getAttribute("content")).toBe(THEME_COLOR_DARK);
    } finally {
      meta.remove();
    }
  });

  it("header ThemeToggle component switches class on html and persists preference", () => {
    mockMatchMedia(false);

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    const toDark = screen.getByRole("button", { name: "Switch to dark theme" });
    expect(toDark).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toDark);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    const toLight = screen.getByRole("button", { name: "Switch to light theme" });
    expect(toLight).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(toLight);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
});
