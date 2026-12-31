import { Navigate } from "@tanstack/react-router";

// The homepage now restores the same account session and database wallet itself.
export function GamePage() {
  return <Navigate to="/" replace />;
}
