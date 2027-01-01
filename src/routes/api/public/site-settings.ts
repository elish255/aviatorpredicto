import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/site-settings")({
  server: { handlers: { GET: async () => {
    const { readSiteSettings } = await import("@/lib/site-settings.server");
    try { return Response.json(await readSiteSettings(), { headers: { "Cache-Control": "no-store" } }); }
    catch { return Response.json({ error: "Mipangilio haipatikani." }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
  } } },
});
