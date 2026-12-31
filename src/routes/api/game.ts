import { createFileRoute } from "@tanstack/react-router";

// Legacy bookmarks must not load the old browser-wallet betting engine.
export const Route = createFileRoute("/api/game")({
  server: { handlers: { GET: ({ request }) => {
    const view = new URL(request.url).searchParams.get("view");
    const location = view === "bets" ? "/#my-bets" : view === "support" ? "/#game-help" : "/";
    return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store" } });
  } } },
});
