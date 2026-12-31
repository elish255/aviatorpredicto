import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", () => ({ Navigate: ({ to }: { to: string }) => <p>Redirect: {to}</p> }));
import { GamePage } from "@/components/game/GamePage";
it("redirects old /play navigation to the session-aware server game", () => {
  render(<GamePage />); expect(screen.getByText("Redirect: /")).toBeInTheDocument();
});
