import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { RegisterPage } from "@/routes/register";
import { ROUTES } from "@/utils/constants";

const mockNavigate = vi.fn();
const mockRegister = vi.fn();
const mockLogin = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: { component: React.ComponentType }) => config.component,
  Link: ({ children, to, ...props }: { children: React.ReactNode; to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    register: mockRegister,
    login: mockLogin,
  }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("RegisterPage verification requirement handling", () => {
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
    mockNavigate.mockReset();
    mockRegister.mockReset();
    mockLogin.mockReset();
  });

  async function fillAndSubmitRegistration(email = "tester@example.com") {
    render(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: "Jane" } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: "Doe" } });
    fireEvent.change(screen.getByLabelText(/work email/i), { target: { value: email } });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Str0ng!Passw0rd" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "Str0ng!Passw0rd" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
  }

  it("navigates to /verify-email when email verification is required (default null response)", async () => {
    mockRegister.mockResolvedValue(null);

    await fillAndSubmitRegistration("verify-default@example.com");

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({
        to: ROUTES.verifyEmail,
        search: { email: "verify-default@example.com" },
        replace: true,
      });
    });
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("signs in immediately and navigates to /dashboard when emailVerificationRequired is false", async () => {
    mockRegister.mockResolvedValue({ emailVerificationRequired: false });
    mockLogin.mockResolvedValue({ email: "public@example.com", verified: false });

    await fillAndSubmitRegistration("public@example.com");

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "public@example.com",
        password: "Str0ng!Passw0rd",
        rememberMe: false,
      });
      expect(mockNavigate).toHaveBeenCalledWith({
        to: ROUTES.dashboard,
        replace: true,
      });
    });
  });

  it("falls back to /login instead of /verify-email if immediate login fails when emailVerificationRequired is false", async () => {
    mockRegister.mockResolvedValue({ emailVerificationRequired: false });
    mockLogin.mockRejectedValue(new Error("Invalid email or password"));

    await fillAndSubmitRegistration("fallback@example.com");

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({
        to: ROUTES.login,
        replace: true,
      });
    });
  });
});
