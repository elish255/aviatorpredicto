// Presentation mask only; Live labels are already anonymous at the SQL boundary.
export function maskPlayerLabel(label: string): string {
  const clean = label.replace(/^Player\s+/i, "").replace(/[^a-z0-9]/gi, "");
  return `${clean.slice(0, 3).toLowerCase().padEnd(3, "*")}****${clean.slice(-2).padStart(2, "*")}`;
}
