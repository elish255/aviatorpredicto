import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { gameActionSchema } from "./server-game";

export const getServerGame = createServerFn({ method: "POST" })
  .validator((input) => z.object({ accessToken: z.string().min(20).optional() }).parse(input))
  .handler(async ({ data }) => {
    const { readGameState } = await import("./server-game.server");
    return readGameState(data.accessToken);
  });

export const actOnServerGame = createServerFn({ method: "POST" })
  .validator((input) => gameActionSchema.extend({ accessToken: z.string().min(20) }).parse(input))
  .handler(async ({ data }) => {
    const { runGameAction } = await import("./server-game.server");
    return runGameAction(data.accessToken, data);
  });
