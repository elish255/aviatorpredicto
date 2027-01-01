import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Navigate: ({ to }: { to: string }) => <p>Redirect: {to}</p>,
}));
import { GamePage } from "@/components/game/GamePage";

afterEach(cleanup);

describe("Play game entry", () => {
  it("routes the old play URL to the server-backed game without an extra client-side gate", () => {
    render(<GamePage />);
    expect(screen.getByText("Redirect: /")).toBeInTheDocument();
  });
});
