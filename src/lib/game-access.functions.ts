import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, setCookie } from "@tanstack/react-start/server";
import { z } from "zod";
import { checkGameAccess, GAME_COOKIE } from "./game-access.server";

export const prepareGame = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ accessToken: z.string().min(20) }).parse(input))
  .handler(async ({ data }) => {
    const access = await checkGameAccess(data.accessToken);
    // Short-lived, server-only bridge for the game document request; no token in a URL.
    if (access === "ready") {
      setCookie(GAME_COOKIE, data.accessToken, {
        httpOnly: true, secure: process.env["NODE_ENV"] === "production",
        sameSite: "strict", path: "/api/game", maxAge: 60,
      });
    } else {
      deleteCookie(GAME_COOKIE, { path: "/api/game" });
    }
    return access;
  });
