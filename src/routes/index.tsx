import { createFileRoute } from "@tanstack/react-router";

import { ServerGame } from "@/components/game/ServerGame";

export const Route = createFileRoute("/")({
  component: ServerGame,
  head: () => ({
    meta: [
      { title: "AVIATOR CASH" },
      { name: "description", content: "AVIATOR CASH — mchezo wa Aviator, akaunti na wallet." },
      { property: "og:title", content: "AVIATOR CASH" },
      { property: "og:description", content: "AVIATOR CASH — mchezo wa Aviator, akaunti na wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
