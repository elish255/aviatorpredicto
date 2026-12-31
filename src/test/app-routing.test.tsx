import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("serves admin at /elly and removes the old admin and webhook paths", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/elly").at(-1)?.routeId).toBe("/elly");
    expect(router.matchRoutes("/admin").at(-1)?.routeId).toBe(rootRouteId);
    expect(router.matchRoutes("/api/public/splashpay-webhook").at(-1)?.routeId).toBe(rootRouteId);
  });

  it("keeps the public game entry and the separate play account gate", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/play").at(-1)?.routeId).toBe("/play");
    expect(router.matchRoutes("/api/game").at(-1)?.routeId).toBe("/api/game");
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
