import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { BottomNavigation } from "@/components/navigation/BottomNavigation";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="font-display text-8xl font-bold text-primary">404</p>
        <h1 className="mt-4 text-xl font-bold">Ukurasa haujapatikana</h1>
        <p className="mt-2 text-sm text-muted-foreground">Kiungo ulichofungua hakipo au kimehamishwa.</p>
        <Link to="/" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
          Rudi AVIATOR CASH
        </Link>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-bold">Ukurasa haujafunguka</h1>
        <p className="mt-2 text-sm text-muted-foreground">Kuna hitilafu ya muda. Jaribu kufungua tena.</p>
        <button
          onClick={() => { void router.invalidate(); reset(); }}
          className="mt-6 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
        >
          Jaribu tena
        </button>
      </div>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AVIATOR CASH" },
      { name: "description", content: "AVIATOR CASH — mchezo, wallet na malipo ya mobile money." },
      { property: "og:title", content: "AVIATOR CASH" },
      { property: "og:description", content: "Cheza, weka pesa na simamia wallet yako." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="sw" className="dark">
      <head><HeadContent /></head>
      <body><div className="pb-[calc(3.5rem+env(safe-area-inset-bottom))]">{children}</div><BottomNavigation /><Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><Outlet /></QueryClientProvider>;
}
