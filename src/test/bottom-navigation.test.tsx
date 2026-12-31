import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BottomNavigation } from "@/components/navigation/BottomNavigation";

afterEach(cleanup);
describe("Persistent bottom navigation", () => {
  it("keeps the five destinations available independently of account data", () => {
    render(<BottomNavigation />);
    const nav = screen.getByRole("navigation", { name: "Navigation ya chini" });
    for (const { name, href } of [{ name: "Home", href: "/dashboard" }, { name: "Deposit", href: "/deposit" }, { name: "Aviator", href: "/" }, { name: "My Bets", href: "/api/game?view=bets" }]) {
      expect(within(nav).getByRole("link", { name })).toHaveAttribute("href", href);
    }
    expect(within(nav).getByText("More").closest("summary")).toBeInTheDocument();
    expect(nav).toHaveClass("fixed", "bottom-0");
  });
  it("provides withdrawal, account and help destinations in More", () => {
    render(<BottomNavigation />);
    const details = screen.getByText("More").closest("details");
    if (!details) throw new Error("More menu missing");
    details.open = true;
    expect(screen.getByRole("link", { name: "Withdraw" })).toHaveAttribute("href", "/withdraw");
    expect(screen.getByRole("link", { name: "Ingia" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Jisajili" })).toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "Msaada" })).toHaveAttribute("href", "/api/game?view=support");
  });
});
