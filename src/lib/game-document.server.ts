import gameDocument from "@/components/game/game.html?raw";
import { checkGameAccess } from "./game-access.server";

const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store",
  "X-Frame-Options": "SAMEORIGIN",
  "Content-Security-Policy": "frame-ancestors 'self'",
  "Vary": "Cookie",
};

function denied(status: number, href: string, message: string): Response {
  return new Response(`<!doctype html><html lang="sw"><meta charset="utf-8"><title>AVIATOR CASH</title><body><p>${message}</p><a href="${href}" target="_top">Endelea hapa</a></body></html>`, { status, headers });
}

export async function serveGameDocument(accessToken: string | undefined): Promise<Response> {
  if (!accessToken) return new Response(null, { status: 303, headers: { ...headers, Location: "/" } });
  try {
    const access = await checkGameAccess(accessToken);
    if (access === "deposit-required") return denied(403, "/deposit", "Weka angalau TZS 15,000 na subiri malipo yathibitishwe.");
    if (access === "suspended") return denied(403, "/dashboard", "Akaunti imesitishwa. Wasiliana na admin.");
    return new Response(gameDocument, { headers });
  } catch {
    return denied(401, "/", "Imeshindikana kuthibitisha akaunti. Ingia tena au jaribu baadaye.");
  }
}
