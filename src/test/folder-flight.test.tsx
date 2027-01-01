import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { folderRound, folderPrediction, FOLDER_EPOCH_MS } from "@/lib/folder-prediction";
import { FolderFlight } from "@/components/game/FolderFlight";

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("follows the folder countdown, flight, crash and next round without a server", () => {
  expect(folderRound(FOLDER_EPOCH_MS)).toEqual({ id: 1, phase: "COUNTDOWN", countdown: 5, multiplier: 1 });
  expect(folderRound(FOLDER_EPOCH_MS + 6000).multiplier).toBeCloseTo(Math.exp(0.175));
  expect(folderRound(FOLDER_EPOCH_MS + 8961)).toEqual({ id: 1, phase: "CRASHED", countdown: 0, multiplier: 2 });
  expect(folderRound(FOLDER_EPOCH_MS + 11761)).toEqual({ id: 2, phase: "COUNTDOWN", countdown: 5, multiplier: 1 });
  expect(folderPrediction(FOLDER_EPOCH_MS + 6000)).toEqual({ roundNumber: 2, crashPoint: 1.2 });
});

it("keeps drawing beyond network gaps and cleans up its frame", () => {
  let now = FOLDER_EPOCH_MS + 6000;
  let callback: FrameRequestCallback | undefined;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", vi.fn((fn: FrameRequestCallback) => { callback = fn; return 1; }));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const { unmount } = render(<FolderFlight />);
  const before = screen.getByTestId("flight-position").getAttribute("transform");
  now += 2000;
  act(() => callback?.(2000));
  expect(screen.getByTestId("flight-position").getAttribute("transform")).not.toBe(before);
  expect(screen.getByRole("button", { name: "PREDICTION" })).toBeEnabled();
  unmount();
  expect(cancelAnimationFrame).toHaveBeenCalled();
});