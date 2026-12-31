import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("@/lib/public-bets.functions", () => ({ getPublicBets: read }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
import { maskPlayerLabel } from "@/lib/mask-player-label";
import { demoBets } from "@/lib/demo-bets";
import { PlayerBets } from "@/components/game/PlayerBets";
afterEach(cleanup); beforeEach(() => vi.resetAllMocks());
function show(top = false) { render(<QueryClientProvider client={new QueryClient()}><PlayerBets roundId={3} top={top} /></QueryClientProvider>); }
it("shows live players together with explicitly labeled demo examples", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [{ label: "Player a1234567", amount: 500, status: "cashed_out", payout: 1000, multiplier: 2 }] });
  show(); expect(await screen.findByText("a12****67")).toBeInTheDocument(); expect(screen.getByText("2.00x")).toBeInTheDocument();
});
it("shows demo examples distinctly when no live player has wagered", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [] }); show();
  expect(await screen.findByText("Hakuna dau za Live kwenye round hii bado.")).toBeInTheDocument(); expect(screen.getByRole("table")).toBeInTheDocument(); expect(screen.getByText(maskPlayerLabel(demoBets({ id: 3, phase: "COUNTDOWN", multiplier: 1, countdown: 5 })[0]!.label))).toBeInTheDocument();
});
it("does not show another round's cached players", async () => {
  read.mockResolvedValue({ roundId: 2, bets: [{ label: "Player old", amount: 500, status: "placed", payout: 0, multiplier: null }] }); show();
  await screen.findByText("Hakuna dau za Live kwenye round hii bado."); expect(screen.queryByText("Player old")).not.toBeInTheDocument();
});
it("Top includes only confirmed cashouts and never labels pending stakes as winners", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [{ label: "Player pending", amount: 500, status: "placed", payout: 0, multiplier: null }] }); show(true);
  expect(await screen.findByText(/Hakuna cashout kwenye/)).toBeInTheDocument(); expect(screen.queryByText("Player pending")).not.toBeInTheDocument();
});

it("keeps Live and Demo totals distinct and labels every row", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [{ label: "Player live", amount: 500, status: "placed", payout: 0, multiplier: null }] }); show();
  await screen.findByText("liv****ve");
  expect(screen.getByText("Live: 1 dau · TZS 500.00")).toBeInTheDocument();
  expect(screen.getByText(/Demo: 12 mifano/)).toBeInTheDocument();
  expect(screen.getAllByText("Demo", { exact: true })).toHaveLength(12);
  expect(screen.getByText("Live", { exact: true })).toBeInTheDocument();
});
