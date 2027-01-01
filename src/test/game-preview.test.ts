import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const accessScript = readFileSync("public/legacy/game-access.js", "utf8");
const html = readFileSync("src/components/game/game.html", "utf8");
const bundlePath = html.match(/src="(\/legacy\/assets\/index-[^"]+\.js)"/)?.[1];
if (!bundlePath) throw new Error("Game bundle not found in document");
const bundle = readFileSync(`public${bundlePath}`, "utf8");
// Exercise the actual legacy bet handler, not an imitation of its guard.
const handlerStart = bundle.indexOf("async (be, Re, $) => {", bundle.indexOf("const At = le.useCallback"));
const handlerEnd = bundle.indexOf("}, [Ce.maxBet", handlerStart) + 1;
const handler = bundle.slice(handlerStart, handlerEnd);

function previewContext(mode: string | undefined) {
  const assign = vi.fn();
  const window = { location: { assign }, aviatorGamePreview: false, aviatorRequestBet: () => false };
  const document = { documentElement: { dataset: { gamePreview: mode } } };
  runInNewContext(accessScript, { window, document });
  return { window, assign };
}

describe("Public game preview betting guard", () => {
  it.each(["true", undefined])("routes a spectator to the account gate (%s)", (mode) => {
    const { window, assign } = previewContext(mode);
    expect(window.aviatorGamePreview).toBe(true);
    expect(window.aviatorRequestBet()).toBe(false);
    expect(assign).toHaveBeenCalledWith("/play");
  });
  it("allows the server-approved document to reach the existing betting rules", () => {
    const { window, assign } = previewContext("false");
    expect(window.aviatorGamePreview).toBe(false);
    expect(window.aviatorRequestBet()).toBe(true);
    expect(assign).not.toHaveBeenCalled();
  });
  it("exits the real bet handler before reading or mutating a guest wallet", async () => {
    const { window, assign } = previewContext("true");
    const readWallet = vi.fn(() => { throw new Error("Guest wallet must not be used"); });
    const ae = { get current() { return readWallet(); } };
    await runInNewContext(`(${handler})(1, 500, 0)`, { window, ae });
    expect(readWallet).not.toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith("/play");
  });
  it("fails closed if the access script is missing", async () => {
    const readWallet = vi.fn(() => { throw new Error("Wallet must not be used"); });
    await runInNewContext(`(${handler})(1, 500, 0)`, { window: {}, ae: { get current() { return readWallet(); } } });
    expect(readWallet).not.toHaveBeenCalled();
  });
});
