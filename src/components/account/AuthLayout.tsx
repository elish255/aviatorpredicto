import { Link } from "@tanstack/react-router";
import { Plane } from "lucide-react";
import type { ReactNode } from "react";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary"><Plane className="size-5" /></span>
          <span className="font-display text-2xl font-extrabold tracking-wide">AVIATOR <span className="text-primary">CASH</span></span>
        </Link>
        <section className="panel p-5 sm:p-7">
          <h1 className="font-display text-3xl font-extrabold">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </section>
        <p className="mt-6 text-center text-xs text-muted-foreground">18+ · Cheza kwa uwajibikaji</p>
      </div>
    </main>
  );
}
