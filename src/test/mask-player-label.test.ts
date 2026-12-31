import { expect, it } from "vitest";
import { maskPlayerLabel } from "@/lib/mask-player-label";
it("shows the requested three-letter, four-star, two-character mask", () => {
  expect(maskPlayerLabel("elisha33")).toBe("eli****33");
  expect(maskPlayerLabel("Thunder998")).toBe("thu****98");
  expect(maskPlayerLabel("Player a1234567")).toBe("a12****67");
});
it("handles short and empty labels without displaying an unmasked name", () => {
  expect(maskPlayerLabel("")).toBe("*********");
  expect(maskPlayerLabel("A")).toBe("a*******A");
});
