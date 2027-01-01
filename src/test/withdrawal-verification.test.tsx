import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DashboardData } from "@/lib/account.types";

const { dashboard, payment, withdrawal, check, navigate } = vi.hoisted(() => ({ dashboard: vi.fn(), payment: vi.fn(), withdrawal: vi.fn(), check: vi.fn(), navigate: vi.fn() }));
vi.mock("@/lib/account.functions", () => ({ getDashboard: dashboard, initiatePayment: payment, requestWithdrawal: withdrawal }));
vi.mock("@/lib/payment-status.functions", () => ({ checkPendingPayments: check }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/components/account/AuthGate", () => ({ AuthGate: ({ children }: { children: (token: string) => ReactNode }) => children("test-session-placeholder") }));
vi.mock("@/components/account/UserShell", () => ({ UserShell: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...await original<typeof import("@tanstack/react-router")>(),
  useNavigate: () => navigate,
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
import { Route as WithdrawRoute } from "@/routes/withdraw";
import { Route as VerificationRoute } from "@/routes/verification";

const account: DashboardData = {
  profile: { id: "test-user", fullName: "Doe John", phone: "255712345678", balance: 450000, activationStatus: "active", verifiedAt: null, createdAt: "2027-01-01" },
  verificationFee: 12000, payments: [], withdrawals: [],
};
function show(route: typeof WithdrawRoute | typeof VerificationRoute) {
  const Page = route.options.component;
  if (!Page) throw new Error("Page missing");
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Page /></QueryClientProvider>);
}
beforeEach(() => {
  vi.resetAllMocks();
  dashboard.mockResolvedValue(account);
  check.mockResolvedValue({ ok: true });
  navigate.mockResolvedValue(undefined);
  payment.mockResolvedValue({ ok: true, message: "Push imetumwa." });
  withdrawal.mockResolvedValue({ ok: true, message: "Withdrawal imewasilishwa kwa admin." });
});
afterEach(cleanup);

describe("Verification belongs to withdrawal", () => {
  it("opens the verification page only after an eligible withdrawal request", async () => {
    show(WithdrawRoute);
    await screen.findByDisplayValue(account.profile.phone);
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Lipa verification fee" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Kiasi cha kutoa (TZS)"), { target: { value: "300000" } });
    fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/verification" }));
    expect(withdrawal).not.toHaveBeenCalled();
  });
  it("does not request verification below the withdrawal minimum", async () => {
    show(WithdrawRoute);
    await screen.findByDisplayValue(account.profile.phone);
    fireEvent.change(screen.getByLabelText("Kiasi cha kutoa (TZS)"), { target: { value: "299999" } });
    fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    expect(await screen.findByText(/Kiasi cha withdrawal lazima/)).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });
  it("submits an already verified user's withdrawal without charging again", async () => {
    dashboard.mockResolvedValue({ ...account, profile: { ...account.profile, verifiedAt: "2027-01-01" } });
    show(WithdrawRoute);
    await screen.findByDisplayValue(account.profile.phone);
    fireEvent.change(screen.getByLabelText("Kiasi cha kutoa (TZS)"), { target: { value: "300000" } });
    fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    await waitFor(() => expect(withdrawal).toHaveBeenCalledWith({ data: { accessToken: "test-session-placeholder", amount: 300000, phone: account.profile.phone } }, expect.anything()));
    expect(navigate).not.toHaveBeenCalled();
    expect(payment).not.toHaveBeenCalled();
  });
  it("starts a verification payment on the dedicated page", async () => {
    show(VerificationRoute);
    await screen.findByDisplayValue(account.profile.phone);
    fireEvent.click(screen.getByRole("button", { name: "Lipa verification fee" }));
    await waitFor(() => expect(payment).toHaveBeenCalledWith({ data: { accessToken: "test-session-placeholder", kind: "verification", phone: account.profile.phone } }, expect.anything()));
  });
  it("blocks another payment while verification is pending", async () => {
    dashboard.mockResolvedValue({ ...account, payments: [{ id: "payment", kind: "verification", amount: 12000, phone: account.profile.phone, reference: "INV-TEST", status: "pending", providerReference: null, createdAt: "2027-01-01" }] });
    show(VerificationRoute);
    expect(await screen.findByRole("button", { name: "Inasubiri malipo..." })).toBeDisabled();
    expect(payment).not.toHaveBeenCalled();
  });
  it("returns to withdrawal after verification without offering another fee", async () => {
    dashboard.mockResolvedValue({ ...account, profile: { ...account.profile, verifiedAt: "2027-01-01" } });
    show(VerificationRoute);
    expect(await screen.findByRole("link", { name: "Endelea na withdrawal" })).toHaveAttribute("href", "/withdraw");
    expect(screen.queryByRole("button", { name: "Lipa verification fee" })).not.toBeInTheDocument();
  });
});