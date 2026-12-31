// Compatibility only: never serve browser-local wagers or balances.
export async function serveGameDocument(): Promise<Response> {
  return new Response(null, { status: 303, headers: { Location: "/", "Cache-Control": "no-store" } });
}
