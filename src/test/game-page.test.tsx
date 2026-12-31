import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { auth, prepare } = vi.hoisted(() => ({ auth: vi.fn(), prepare: vi.fn() }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: auth }));
vi.mock("@/lib/game-access.functions", () => ({ prepareGame: prepare }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  Navigate: ({ to, href }: { to?: string; href?: string }) => <p>Redirect: {to ?? href}</p>,
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
import { GamePage } from "@/components/game/GamePage";

beforeEach(() => {
  vi.resetAllMocks();
  auth.mockReturnValue({ session: null, loading: false, isConfigured: true });
});
afterEach(cleanup);
function renderGame() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><GamePage /></QueryClientProvider>);
  return client;
}
function signIn() {
  auth.mockReturnValue({ session: { access_token: "test-session-placeholder" }, loading: false, isConfigured: true });
}

describe("Play account gate", () => {
  it("redirects guests to registration without mounting the game", () => {
    renderGame();
    expect(screen.getByText("Redirect: /register")).toBeInTheDocument();
    expect(screen.queryByText("Redirect: /api/game")).not.toBeInTheDocument();
    expect(prepare).not.toHaveBeenCalled();
  });
  it("does not redirect or mount a game while restoring the session", () => {
    auth.mockReturnValue({ session: null, loading: true, isConfigured: true });
    renderGame();
    expect(screen.queryByText("Redirect: /register")).not.toBeInTheDocument();
    expect(screen.queryByText("Redirect: /api/game")).not.toBeInTheDocument();
  });
  it("redirects signed-in players without a confirmed deposit to Payment", async () => {
    signIn(); prepare.mockResolvedValue("deposit-required"); renderGame();
    expect(await screen.findByText("Redirect: /deposit")).toBeInTheDocument();
    expect(screen.queryByText("Redirect: /api/game")).not.toBeInTheDocument();
  });
  it("opens the protected document only after confirmation", async () => {
    signIn(); prepare.mockResolvedValue("ready"); renderGame();
    expect(await screen.findByText("Redirect: /api/game")).toBeInTheDocument();
  });
  it("fails closed on an invalid session", async () => {
    signIn(); prepare.mockRejectedValue(new Error("Session expired")); renderGame();
    expect(await screen.findByText("Jaribu tena")).toBeInTheDocument();
    expect(screen.queryByText("Redirect: /api/game")).not.toBeInTheDocument();
  });
});
