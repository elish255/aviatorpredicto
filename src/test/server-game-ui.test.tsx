import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameState } from "@/lib/server-game";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), read: vi.fn(), act: vi.fn(), settings: vi.fn(), navigate: vi.fn() }));
vi.mock("@/lib/public-bets.functions", () => ({ getPublicBets: async () => ({ roundId: 1, bets: [] }) }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: mocks.auth }));
vi.mock("@/lib/server-game.functions", () => ({ getServerGame: mocks.read, actOnServerGame: mocks.act }));
vi.mock("@/lib/site-settings.functions", () => ({ getSiteSettings: mocks.settings }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a>, useNavigate: () => mocks.navigate }));
import { ServerGame } from "@/components/game/ServerGame";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings";
let backend: GameState;
beforeEach(() => {
  vi.resetAllMocks(); mocks.navigate.mockResolvedValue(undefined);
  mocks.auth.mockReturnValue({ session: { access_token: "test-token-placeholder" }, loading: false });
  backend = { enabled: true, account: { id: "player", fullName: "Test Player", balance: 15000, active: true, canBet: true }, round: { id: 1, phase: "COUNTDOWN", multiplier: 1, countdown: 4 }, bets: [], history: [] };
  mocks.read.mockImplementation(async () => structuredClone(backend)); mocks.settings.mockResolvedValue(null);
});
afterEach(cleanup);
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ServerGame /></QueryClientProvider>); return client;
}
async function firstPanel() {
  const panel = await screen.findByRole("form", { name: "Dau 1" });
  await waitFor(() => expect(within(panel).getByRole("button", { name: /BET/ })).toBeEnabled());
  return panel;
}

describe("One-wallet game interface", () => {
  it("uses the admin WhatsApp channel and updates it without changing the wallet", async () => {
    mocks.settings.mockResolvedValue({ ...DEFAULT_SITE_SETTINGS, whatsappChannel: "https://whatsapp.com/channel/ABC123" });
    const client = setup(); await firstPanel();
    const link = await screen.findByRole("link", { name: "Customer Care on WhatsApp" });
    expect(link).toHaveAttribute("href", "https://whatsapp.com/channel/ABC123");
    expect(link).toHaveAttribute("target", "_blank");
    mocks.settings.mockResolvedValue({ ...DEFAULT_SITE_SETTINGS, whatsappChannel: "https://whatsapp.com/channel/DEF456" });
    await client.invalidateQueries({ queryKey: ["site-settings"] });
    await waitFor(() => expect(link).toHaveAttribute("href", "https://whatsapp.com/channel/DEF456"));
    expect(mocks.act).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
  });
  it("hides WhatsApp when the admin has not supplied a channel", async () => {
    mocks.settings.mockResolvedValue(DEFAULT_SITE_SETTINGS);
    setup(); await firstPanel();
    expect(screen.queryByRole("link", { name: "Customer Care on WhatsApp" })).not.toBeInTheDocument();
  });
  it("uses the folder prediction without sending a game action", async () => {
    backend.history = [{ id: 0, multiplier: 1.2 }, { id: -1, multiplier: 2 }, { id: -2, multiplier: 100 }];
    setup(); await firstPanel();
    const button = screen.getByRole("button", { name: "PREDICTION" });
    fireEvent.click(button);
    expect(button.textContent).toMatch(/^\d+\.\d{2}x$/);
    expect(button).not.toHaveTextContent("MAKADIRIO");
    expect(screen.getByText(/Prediction hutumia sequence ya folder ulilotuma/)).toBeInTheDocument();
    expect(mocks.act).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
  });
  it("restores classic controls without predicting future results or changing the wallet", async () => {
    setup(); const panel = await firstPanel();
    fireEvent.click(within(panel).getByRole("button", { name: "5,000" }));
    expect(within(panel).getByLabelText("Kiasi (TZS) 1")).toHaveValue(5000);
    fireEvent.click(within(panel).getByLabelText("Decrease bet 1"));
    expect(within(panel).getByLabelText("Kiasi (TZS) 1")).toHaveValue(4500);
    fireEvent.click(within(panel).getByRole("button", { name: "Auto" }));
    expect(within(panel).getByLabelText("Auto Cash Out")).toHaveAttribute("max", "19.99");
    fireEvent.click(screen.getByLabelText("Minimize second bet panel"));
    expect(screen.getByText("Bet Panel 2")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Expand second bet panel"));
    expect(screen.getByLabelText("Kiasi (TZS) 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByRole("button", { name: /Predicted multiplier/ }).textContent).toMatch(/^\d+\.\d{2}x$/);
    fireEvent.click(screen.getByLabelText("Round history"));
    expect(screen.getByRole("heading", { name: "Round History" })).toBeInTheDocument();
    expect(mocks.act).not.toHaveBeenCalled();
    expect(screen.queryByText(/Dau, salio na cashout huthibitishwa/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
  });
  it("uses the real 15,000 balance, then the server-confirmed 14,500 after a bet", async () => {
    mocks.act.mockImplementation(async ({ data }) => {
      backend = { ...backend, account: { ...backend.account!, balance: 14500 }, bets: [{ id: data.betId, round_id: 1, slot: 1, amount: 500, auto_cashout: 0, status: "placed", payout: 0, cashout_multiplier: null, created_at: "2026-12-31T12:00:00Z" }] };
      return structuredClone(backend);
    });
    setup(); const panel = await firstPanel();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
    fireEvent.click(within(panel).getByRole("button", { name: /BET/ }));
    await waitFor(() => expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("14,500.00"));
    expect(mocks.act).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: "bet", amount: 500, roundId: 1, slot: 1 }) }), expect.anything());
    // No optimistic/local balance controls are sent to the server.
    const request = mocks.act.mock.calls[0]?.[0].data;
    expect(request).not.toHaveProperty("balance"); expect(request).not.toHaveProperty("payout");
  });
  it("shows guests no invented bonus balance and routes BET to registration", async () => {
    mocks.auth.mockReturnValue({ session: null, loading: false }); backend.account = null;
    setup(); const panel = await firstPanel();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("Salio: —");
    fireEvent.click(within(panel).getByRole("button", { name: /BET/ }));
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/register" }); expect(mocks.act).not.toHaveBeenCalled();
  });
  it("keeps paid-account requirements and the explicit wagering pause", async () => {
    backend.account!.canBet = false; setup();
    fireEvent.click(within(await firstPanel()).getByRole("button", { name: /BET/ }));
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/deposit" }); expect(mocks.act).not.toHaveBeenCalled();
    cleanup(); backend.enabled = false; setup();
    fireEvent.click(within(await firstPanel()).getByRole("button", { name: /BET/ }));
    expect(await screen.findByText("Dau zimesitishwa kwa sasa.")).toBeInTheDocument(); expect(mocks.act).not.toHaveBeenCalled();
  });
  it("preserves the request ID on uncertain-network retries and does not fake a debit", async () => {
    mocks.act.mockRejectedValue(new Error("Network unavailable")); setup();
    fireEvent.click(within(await firstPanel()).getByRole("button", { name: /BET/ }));
    const retry = await screen.findByRole("button", { name: "Kagua/rudia request ileile" });
    await waitFor(() => expect(retry).toBeEnabled());
    const first = mocks.act.mock.calls[0]?.[0].data.betId;
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
    fireEvent.click(retry); await waitFor(() => expect(mocks.act).toHaveBeenCalledTimes(2));
    expect(mocks.act.mock.calls[1]?.[0].data.betId).toBe(first);
  });
  it("disables real betting offline while the independent folder remains available", async () => {
    const client = setup(); const panel = await firstPanel();
    mocks.read.mockRejectedValue(new Error("Server offline"));
    await client.invalidateQueries({ queryKey: ["server-game"] });
    expect(await screen.findByText("Server offline")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: /BET/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "PREDICTION" })).toBeEnabled();
    expect(screen.getByRole("region", { name: "Ndege ya folder" })).toBeInTheDocument();
  });
  it("shows the folder and Prediction when wallet state never loads", async () => {
    mocks.read.mockRejectedValue(new Error("Server offline"));
    setup();
    expect(await screen.findByText("Server offline")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "PREDICTION" });
    fireEvent.click(button);
    expect(button.textContent).toMatch(/^\d+\.\d{2}x$/);
    expect(within(screen.getByRole("form", { name: "Dau 1" })).getByRole("button", { name: /BET/ })).toBeDisabled();
    expect(screen.getByRole("tab", { name: "All Bets" })).toBeEnabled();
    fireEvent.click(screen.getByRole("tab", { name: "My Bets" }));
    expect(screen.getByText("Jisajili", { selector: "#my-bets a" })).toBeInTheDocument();
    expect(mocks.act).not.toHaveBeenCalled();
  });
});
