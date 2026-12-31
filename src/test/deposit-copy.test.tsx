import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { dashboard, payment, check } = vi.hoisted(() => ({ dashboard: vi.fn(), payment: vi.fn(), check: vi.fn() }));
vi.mock("@/lib/account.functions", () => ({ getDashboard: dashboard, initiatePayment: payment }));
vi.mock("@/lib/payment-status.functions", () => ({ checkPendingPayments: check }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/components/account/AuthGate", () => ({ AuthGate: ({ children }: { children: (token: string) => ReactNode }) => children("test-session-placeholder") }));
vi.mock("@/components/account/UserShell", () => ({ UserShell: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...await importOriginal<typeof import("@tanstack/react-router")>(),
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
import { Route } from "@/routes/deposit";

beforeEach(() => {
  vi.resetAllMocks();
  check.mockResolvedValue(undefined);
  dashboard.mockResolvedValue({ profile: { phone: "255712345678", balance: 0 } });
  payment.mockResolvedValue({ ok: true, message: "Push imetumwa. Thibitisha malipo kwenye simu yako.", reference: "INV-1234567890ABCDEF12" });
});
afterEach(cleanup);

describe("Deposit customer copy", () => {
  it("removes the explanatory paragraph and provider name, retaining payment controls", async () => {
    const Page = Route.options.component;
    if (!Page) throw new Error("Deposit component missing");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
    const button = await screen.findByRole("button", { name: "Lipa sasa" });
    await screen.findByDisplayValue("255712345678");
    expect(button).toBeEnabled();
    expect(container.textContent).not.toMatch(/splashpay|Salio litaongezwa baada ya|kila sekunde 15/i);
    expect(screen.getByLabelText("Kiasi (TZS)")).toHaveAttribute("min", "15000");
    expect(screen.getByRole("button", { name: "Kagua malipo sasa" })).toBeInTheDocument();
    fireEvent.click(button);
    expect(await screen.findByText(/Reference: INV-/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/splashpay/i);
  });
});
