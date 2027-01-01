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
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => mocks.navigate,
}));
import { ServerGame } from "@/components/game/ServerGame";

let backend: GameState;
beforeEach(() => {
  vi.resetAllMocks();
  mocks.navigate.mockResolvedValue(undefined);
  mocks.auth.mockReturnValue({ session: { access_token: "test-token-placeholder" }, loading: false });
  backend = {
    enabled: true,
    account: { id: "player", fullName: "Test Player", balance: 15_000, active: true, canBet: true },
    round: { id: 1, phase: "COUNTDOWN", multiplier: 1, countdown: 4 },
    bets: [], history: [],
  };
  mocks.read.mockImplementation(async () => structuredClone(backend));
  mocks.settings.mockResolvedValue(null);
});
afterEach(cleanup);

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ServerGame /></QueryClientProvider>);
  return client;
}
async function firstPanel() {
  return screen.findByRole("form", { name: "Dau 1" });
}

describe("Server-backed game screen", () => {
  it("retains the game controls without showing a predicted result or changing the wallet locally", async () => {
    setup();
    const panel = await firstPanel();
    fireEvent.click(within(panel).getByRole("button", { name: "5,000" }));
    expect(within(panel).getByLabelText("Kiasi (TZS) 1")).toHaveValue(5_000);
    fireEvent.click(within(panel).getByLabelText("Decrease bet 1"));
    expect(within(panel).getByLabelText("Kiasi (TZS) 1")).toHaveValue(4_500);
    fireEvent.click(within(panel).getByRole("button", { name: "Auto" }));
    expect(within(panel).getByLabelText("Auto Cash Out")).toHaveAttribute("max", "19.99");
    fireEvent.click(screen.getByLabelText("Minimize second bet panel"));
    expect(screen.getByText("Bet Panel 2")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Expand second bet panel"));
    expect(screen.getByLabelText("Kiasi (TZS) 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByText(/Matokeo ya round ijayo hayaonyeshwi/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Round history"));
    expect(screen.getByRole("heading", { name: "Round History" })).toBeInTheDocument();
    expect(mocks.act).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
  });

  it("shows the wallet balance only after the server confirms a stake", async () => {
    mocks.act.mockImplementation(async ({ data }) => {
      backend = {
        ...backend,
        account: { ...backend.account!, balance: 14_500 },
        bets: [{ id: data.betId, round_id: 1, slot: 1, amount: 500, auto_cashout: 0, status: "placed", payout: 0, cashout_multiplier: null, created_at: "2026-12-31T12:00:00Z" }],
      };
      return structuredClone(backend);
    });
    setup();
    const panel = await firstPanel();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
    fireEvent.click(within(panel).getByRole("button", { name: /BET/ }));
    await waitFor(() => expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("14,500.00"));
    expect(mocks.act).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: "bet", amount: 500, roundId: 1, slot: 1, accessToken: "test-token-placeholder" }) }), expect.anything());
    const request = mocks.act.mock.calls[0]?.[0].data;
    expect(request).not.toHaveProperty("balance");
    expect(request).not.toHaveProperty("payout");
  });

  it("explains when the server settles an attempted cashout as lost after the round ends", async () => {
    const betId = "20000000-0000-4000-8000-000000000001";
    backend.round = { id: 1, phase: "FLYING", multiplier: 1.8, countdown: 0 };
    backend.bets = [{ id: betId, round_id: 1, slot: 1, amount: 500, auto_cashout: 0, status: "placed", payout: 0, cashout_multiplier: null, created_at: "2026-12-31T12:00:00Z" }];
    mocks.act.mockImplementation(async () => {
      backend.round = { ...backend.round, phase: "CRASHED" };
      backend.bets = [{ ...backend.bets[0]!, status: "lost" }];
      return structuredClone(backend);
    });
    setup();
    const panel = await firstPanel();
    const cashout = within(panel).getByRole("button", { name: /CASH OUT/ });
    expect(cashout).toBeEnabled();
    expect(cashout).toHaveAttribute("type", "button");
    fireEvent.click(cashout);
    expect(await screen.findByText("Ombi la cashout lilifika baada ya round kuisha. Server haikuweza kuthibitisha ushindi; dau limepotea.")).toBeInTheDocument();
    expect(mocks.act).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: "cashout", betId }) }), expect.anything());
  });

  it("routes guests to registration instead of showing a fabricated balance", async () => {
    mocks.auth.mockReturnValue({ session: null, loading: false });
    backend.account = null;
    setup();
    const panel = await firstPanel();
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("Salio: —");
    fireEvent.click(within(panel).getByRole("button", { name: /BET/ }));
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/register" });
    expect(mocks.act).not.toHaveBeenCalled();
  });

  it("keeps server-side account eligibility and the wagering pause in force", async () => {
    backend.account!.canBet = false;
    setup();
    fireEvent.click(within(await firstPanel()).getByRole("button", { name: /BET/ }));
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/deposit" });
    expect(mocks.act).not.toHaveBeenCalled();
  });

  it("reuses the same idempotency ID when a request outcome is uncertain", async () => {
    mocks.act.mockRejectedValue(new Error("Network unavailable"));
    setup();
    fireEvent.click(within(await firstPanel()).getByRole("button", { name: /BET/ }));
    const retry = await screen.findByRole("button", { name: "Kagua/rudia ombi lilelile" });
    const first = mocks.act.mock.calls[0]?.[0].data.betId;
    expect(screen.getByLabelText("Salio la wallet")).toHaveTextContent("15,000.00");
    fireEvent.click(retry);
    await waitFor(() => expect(mocks.act).toHaveBeenCalledTimes(2));
    expect(mocks.act.mock.calls[1]?.[0].data.betId).toBe(first);
  });

  it("fails closed when the server state is unavailable", async () => {
    const client = setup();
    await firstPanel();
    mocks.read.mockRejectedValue(new Error("Server offline"));
    await client.invalidateQueries({ queryKey: ["server-game"] });
    expect(await screen.findByText("Mchezo haupatikani kwa sasa. Jaribu tena.")).toBeInTheDocument();
  });
});
