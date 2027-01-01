import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("@/lib/public-bets.functions", () => ({ getPublicBets: read }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
import { PlayerBets } from "@/components/game/PlayerBets";
import { FOLDER_EPOCH_MS } from "@/lib/folder-prediction";
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
beforeEach(() => { vi.resetAllMocks(); vi.spyOn(Date, "now").mockReturnValue(FOLDER_EPOCH_MS + 11761); });
function show(top = false, offline = false) { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PlayerBets {...(offline ? {} : { roundId: 3 })} top={top} /></QueryClientProvider>); }
it("marks confirmed players with a shield, separately from folder examples", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [{ label: "Player a1234567", amount: 500, status: "cashed_out", payout: 1000, multiplier: 2 }] });
  show(); expect(await screen.findByText("a12****67")).toBeInTheDocument(); expect(screen.getByLabelText("Verified database bet")).toBeInTheDocument();
  expect(screen.getByLabelText("Idadi ya mfano")).toHaveTextContent("1,930");
  expect(screen.getByRole("table").querySelectorAll("tbody tr")).toHaveLength(27);
});
it("renders folder count and Previous hand without a server", () => {
  show(false, true); expect(read).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Idadi ya mfano")).toHaveTextContent("1,929");
  fireEvent.click(screen.getByRole("button", { name: "Previous hand" }));
  expect(screen.getByText("PREVIOUS HAND")).toBeInTheDocument();
  expect(screen.getByLabelText("Idadi ya mfano")).toHaveTextContent("1,074");
  fireEvent.click(screen.getByRole("button", { name: "Current hand" }));
  expect(screen.getByLabelText("Idadi ya mfano")).toHaveTextContent("1,929");
});
it("does not show another round's cached players", async () => {
  read.mockResolvedValue({ roundId: 2, bets: [{ label: "Player old", amount: 500, status: "placed", payout: 0, multiplier: null }] }); show();
  await screen.findByText("Hakuna dau za Live kwenye round hii bado."); expect(screen.queryByText("old****ld")).not.toBeInTheDocument();
});
it("Top never promotes preview cashouts or pending live stakes to verified winners", async () => {
  read.mockResolvedValue({ roundId: 3, bets: [{ label: "Player pending", amount: 500, status: "placed", payout: 0, multiplier: null }] }); show(true);
  expect(await screen.findByText("Hakuna cashout kwenye dau halisi bado.")).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.getByText("Verified DB Only")).toBeInTheDocument();
});
it("retains preview rows while a failed real-player request is explained", async () => {
  read.mockRejectedValue(new Error("offline")); show();
  expect(await screen.findByText("Dau halisi hazipatikani kwa sasa; mifano inaendelea.")).toBeInTheDocument();
  expect(screen.getByRole("table").querySelectorAll("tbody tr")).toHaveLength(26);
});
