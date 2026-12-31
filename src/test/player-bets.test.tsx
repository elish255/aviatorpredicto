import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("@/lib/public-bets.functions", () => ({ getPublicBets: read }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
import { PlayerBets } from "@/components/game/PlayerBets";
afterEach(cleanup); beforeEach(() => vi.resetAllMocks());
function show(top = false) { render(<QueryClientProvider client={new QueryClient()}><PlayerBets roundId={3} top={top} /></QueryClientProvider>); }
it("shows only actual returned players and their confirmed cashouts", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [{ label: "Player a1234567", amount: 500, status: "cashed_out", payout: 1000, multiplier: 2 }] });
  show(); expect(await screen.findByText("Player a1234567")).toBeInTheDocument(); expect(screen.getByText("2.00x")).toBeInTheDocument();
});
it("shows an empty state instead of simulated players", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [] }); show();
  expect(await screen.findByText("Hakuna dau kwenye round hii bado.")).toBeInTheDocument(); expect(screen.queryByRole("table")).not.toBeInTheDocument();
});
it("does not show another round's cached players", async () => {
  read.mockResolvedValue({ roundId: 2, bets: [{ label: "Player old", amount: 500, status: "placed", payout: 0, multiplier: null }] }); show();
  await screen.findByText("Hakuna dau kwenye round hii bado."); expect(screen.queryByText("Player old")).not.toBeInTheDocument();
});
it("Top includes only confirmed cashouts and never labels pending stakes as winners", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [{ label: "Player pending", amount: 500, status: "placed", payout: 0, multiplier: null }] }); show(true);
  expect(await screen.findByText(/Hakuna cashout zilizothibitishwa/)).toBeInTheDocument(); expect(screen.queryByText("Player pending")).not.toBeInTheDocument();
});
