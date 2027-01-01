export function EmptyState({ children }: { children: string }) {
  return <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">{children}</div>;
}
