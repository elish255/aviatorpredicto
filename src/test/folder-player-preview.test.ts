import { expect, it } from "vitest";
import { folderPlayerPreview } from "@/lib/folder-player-preview";
it.each([
  [1, 1074, "z***e", 46048.63], [2, 1929, "s***6", 52408.72],
  [3, 962, "t***y", 75226.5], [728, 1194, "m***8", 79577.25],
])("matches the original ZIP generator for round %i", (id, count, label, amount) => {
  if (typeof id !== "number" || typeof count !== "number" || typeof label !== "string" || typeof amount !== "number") throw new Error("Invalid fixture");
  const preview = folderPlayerPreview({ id, phase: "CRASHED", multiplier: 2, countdown: 0 }, 2);
  expect(preview.totalBetCount).toBe(count); expect(preview.rows).toHaveLength(26);
  expect(preview.rows[0]).toMatchObject({ label, amount, source: "Demo" });
});
it("keeps display examples out of real accounts and pays only targets strictly below the preview crash", () => {
  const rows = folderPlayerPreview({ id: 1, phase: "CRASHED", multiplier: 2, countdown: 0 }, 2).rows;
  expect(rows.find((row) => row.label === "z***e")).toMatchObject({ status: "lost", payout: 0 });
  expect(rows.every((row) => row.source === "Demo" && !("userId" in row) && !("balance" in row))).toBe(true);
});
