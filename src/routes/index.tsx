import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ href: "/legacy/index.html" });
  },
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
