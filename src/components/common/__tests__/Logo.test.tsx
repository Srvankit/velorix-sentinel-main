import { describe, expect, it, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Compass } from "lucide-react";
import React from "react";
import { Logo } from "../Logo";
import { PageLoader } from "../Spinner";
import { ErrorBoundary } from "../ErrorBoundary";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { AuthLayout } from "@/layouts/AuthLayout";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { AuthStatus } from "@/components/auth/AuthStatus";
import { Route as RootRoute } from "@/routes/__root";
import { Route as OAuthCallbackRoute } from "@/routes/oauth.callback";
import { Route as LoginRoute } from "@/routes/login";
import { Route as RegisterRoute } from "@/routes/register";
import { Route as ForgotPasswordRoute } from "@/routes/forgot-password";
import { Route as ResetPasswordRoute } from "@/routes/reset-password";
import { Route as VerifyEmailRoute } from "@/routes/verify-email";
import { Route as PrivacyRoute } from "@/routes/privacy";
import { Route as TermsRoute } from "@/routes/terms";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    activeProps: _activeProps,
    activeOptions: _activeOptions,
    ...props
  }: {
    children: React.ReactNode;
    to: string;
    activeProps?: unknown;
    activeOptions?: unknown;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  Outlet: () => null,
  HeadContent: () => null,
  Scripts: () => null,
  useNavigate: () => vi.fn(),
  useRouter: () => ({ invalidate: vi.fn() }),
  useLocation: () => ({ pathname: "/dashboard" }),
  createFileRoute: () => (config: { component?: React.ComponentType; [k: string]: unknown }) =>
    Object.assign(config.component ?? (() => null), {
      ...config,
      useSearch: () => ({}),
      useParams: () => ({}),
      useRouteContext: () => ({}),
    }),
  createRootRouteWithContext: () => (config: Record<string, unknown>) => ({
    ...config,
    useRouteContext: () => ({}),
  }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: {
      fullName: "Jane Doe",
      email: "jane@example.com",
      role: "USER",
    },
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    hasRole: () => true,
    completeOAuthLogin: vi.fn(),
    clearSession: vi.fn(),
  }),
}));

vi.mock("@/hooks/useDashboard", () => ({
  useDashboardSummary: () => ({
    data: { runningAnalyses: 0 },
    isLoading: false,
  }),
}));

vi.mock("@/services/authService", () => ({
  authService: {
    exchangeOAuthCode: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
  toApiError: (e: unknown) => e,
}));

function CrashOnRender(): React.ReactNode {
  throw new Error("Rendered crash test");
}

describe("<Logo /> component", () => {
  it("renders lockup by default with dark-surface SVG icon and accessible label", () => {
    const { container } = render(<Logo />);
    const img = screen.getByRole("img", { name: "Velorix Sentinel" });
    expect(img).toHaveAttribute("src", "/brand/vs-icon.svg");
    expect(container.textContent).toContain("Velorix");
    expect(container.textContent).toContain("Sentinel");
  });

  it("renders icon-only variant without visible wordmark", () => {
    const { container } = render(<Logo variant="icon" size="sm" />);
    const img = screen.getByRole("img", { name: "Velorix Sentinel" });
    expect(img).toHaveAttribute("src", "/brand/vs-icon.svg");
    expect(container.textContent).toBe("");
  });

  it("supports backwards-compatible showWordmark={false} prop", () => {
    const { container } = render(<Logo showWordmark={false} />);
    expect(screen.getByRole("img", { name: "Velorix Sentinel" })).toBeInTheDocument();
    expect(container.textContent).toBe("");
  });

  it("switches to charcoal-on-light asset when tone='light'", () => {
    render(<Logo tone="light" />);
    const img = screen.getByRole("img", { name: "Velorix Sentinel" });
    expect(img).toHaveAttribute("src", "/brand/vs-icon-dark-on-light.png");
  });

  it("hides mark and wordmark from assistive technology when decorative=true", () => {
    const { container } = render(<Logo decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    const outer = container.firstElementChild;
    expect(outer).toHaveAttribute("aria-hidden", "true");
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("aria-hidden", "true");
  });

  it("applies expected size classes across xs, sm, md, lg, xl", () => {
    const expectedClasses = {
      xs: "size-6",
      sm: "size-8",
      md: "size-9",
      lg: "size-12",
      xl: "size-14",
    } as const;

    for (const [size, expectedClass] of Object.entries(expectedClasses)) {
      const { unmount } = render(<Logo size={size as keyof typeof expectedClasses} />);
      const img = screen.getByRole("img", { name: "Velorix Sentinel" });
      expect(img.className).toContain(expectedClass);
      unmount();
    }
  });
});

describe("Branded surfaces render cleanly with <Logo /> and zero console errors", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it("renders Navbar, Footer, AuthLayout, DashboardLayout, AuthStatus, and PageLoader", () => {
    const views = [
      <Navbar key="navbar" />,
      <Footer key="footer" />,
      <AuthLayout key="auth-layout" title="Sign in">
        <div>Form</div>
      </AuthLayout>,
      <DashboardLayout key="dashboard-layout">
        <div>Main</div>
      </DashboardLayout>,
      <AuthStatus key="auth-status" icon={Compass} title="Notice" description="Details" />,
      <PageLoader key="page-loader" />,
    ];

    for (const view of views) {
      const { container, unmount } = render(view);
      expect(container.querySelector('img[src="/brand/vs-icon.svg"]')).not.toBeNull();
      unmount();
    }

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("renders auth, legal, and OAuth routes cleanly", () => {
    const routeComponents = [
      LoginRoute,
      RegisterRoute,
      ForgotPasswordRoute,
      ResetPasswordRoute,
      VerifyEmailRoute,
      OAuthCallbackRoute,
      PrivacyRoute,
      TermsRoute,
    ] as unknown as React.ComponentType[];

    for (const Component of routeComponents) {
      const { container, unmount } = render(<Component />);
      expect(container.querySelector('img[src="/brand/vs-icon.svg"]')).not.toBeNull();
      unmount();
    }

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("renders ErrorBoundary fallback with brand logo", () => {
    const { container } = render(
      <ErrorBoundary>
        <CrashOnRender />
      </ErrorBoundary>,
    );
    expect(container.querySelector('img[src="/brand/vs-icon.svg"]')).not.toBeNull();
    expect(screen.getByText(/This panel could not be displayed/i)).toBeInTheDocument();
  });

  it("renders root NotFoundComponent and ErrorComponent with brand logo and full head metadata", () => {
    const rootCfg = RootRoute as unknown as {
      notFoundComponent: React.ComponentType;
      errorComponent: React.ComponentType<{ error: Error; reset: () => void }>;
      head: () => {
        meta: Array<Record<string, string>>;
        links: Array<Record<string, string>>;
      };
    };

    const NotFound = rootCfg.notFoundComponent;
    const { container: nfContainer, unmount: unmountNf } = render(<NotFound />);
    expect(nfContainer.querySelector('img[src="/brand/vs-icon.svg"]')).not.toBeNull();
    unmountNf();

    const ErrorComp = rootCfg.errorComponent;
    const { container: errContainer, unmount: unmountErr } = render(
      <ErrorComp error={new Error("Boom")} reset={vi.fn()} />,
    );
    expect(errContainer.querySelector('img[src="/brand/vs-icon.svg"]')).not.toBeNull();
    unmountErr();

    const head = rootCfg.head();
    const iconLinks = head.links.filter(
      (l) => l.rel === "icon" || l.rel === "shortcut icon" || l.rel === "apple-touch-icon",
    );
    expect(iconLinks).toEqual([
      { rel: "icon", href: "/favicon.svg?v=2", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico?v=2", sizes: "any" },
      { rel: "icon", href: "/favicon-32x32.png?v=2", type: "image/png", sizes: "32x32" },
      { rel: "icon", href: "/favicon-16x16.png?v=2", type: "image/png", sizes: "16x16" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=2", sizes: "180x180" },
    ]);
    expect(head.links.some((l) => l.rel === "manifest" && l.href === "/site.webmanifest?v=2")).toBe(
      true,
    );
    expect(
      head.meta.some(
        (m) => m.property === "og:image" && /^https:\/\/.+\/og-image\.png$/.test(m.content),
      ),
    ).toBe(true);
    expect(
      head.meta.some((m) => m.name === "twitter:card" && m.content === "summary_large_image"),
    ).toBe(true);
  });
});
