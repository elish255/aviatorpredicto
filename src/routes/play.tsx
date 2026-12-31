import { createFileRoute } from "@tanstack/react-router";
import { GamePage } from "@/components/game/GamePage";

// Account and deposit checks happen when a visitor chooses to play, not to watch.
export const Route = createFileRoute("/play")({ component: GamePage });
