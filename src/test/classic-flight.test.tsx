import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ClassicFlight } from "@/components/game/ClassicFlight";
afterEach(cleanup);
it("renders countdown from the server snapshot", () => {
  render(<ClassicFlight round={{ id: 7, phase: "COUNTDOWN", multiplier: 1, countdown: 3 }} />);
  expect(screen.getByText("WAITING FOR NEXT ROUND")).toBeInTheDocument();
  expect(screen.getByText("3s")).toBeInTheDocument();
});
it("renders the supplied multiplier and crash status without generating outcomes", () => {
  const { rerender } = render(<ClassicFlight round={{ id: 7, phase: "FLYING", multiplier: 2.47, countdown: 0 }} />);
  expect(screen.getByText("2.47x")).toBeInTheDocument();
  expect(screen.queryByText("FLEW AWAY!")).not.toBeInTheDocument();
  rerender(<ClassicFlight round={{ id: 7, phase: "CRASHED", multiplier: 2.47, countdown: 0 }} />);
  expect(screen.getByText("FLEW AWAY!")).toBeInTheDocument();
  expect(screen.getByText("2.47x")).toBeInTheDocument();
});
