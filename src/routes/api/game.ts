import { createFileRoute } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";
import { GAME_COOKIE } from "@/lib/game-access.server";
import { serveGameDocument } from "@/lib/game-document.server";

export const Route = createFileRoute("/api/game")({
  server: { handlers: { GET: () => serveGameDocument(getCookie(GAME_COOKIE)) } },
});
