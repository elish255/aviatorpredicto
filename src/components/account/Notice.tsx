import { AlertCircle, CheckCircle2 } from "lucide-react";

export function Notice({ message, tone = "error" }: { message: string; tone?: "error" | "success" | "info" }) {
  const className = tone === "success" ? "bg-success/10 text-success" : tone === "info" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive";
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return <p role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl p-3 text-sm ${className}`}><Icon className="mt-0.5 size-4 shrink-0" />{message}</p>;
}
