import { CircleHelp, House, LayoutDashboard, List, LogIn, Menu, Plane, Plus, UserPlus, Wallet } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Home", Icon: House },
  { href: "/deposit", label: "Deposit", Icon: Plus },
  { href: "/", label: "Aviator", Icon: Plane },
  { href: "/api/game?view=bets", label: "My Bets", Icon: List },
];
const moreLinks = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/withdraw", label: "Withdraw", Icon: Wallet },
  { href: "/login", label: "Ingia", Icon: LogIn },
  { href: "/register", label: "Jisajili", Icon: UserPlus },
  { href: "/api/game?view=support", label: "Msaada", Icon: CircleHelp },
];

// Plain document links also reach the separate legacy game without client routing.
export function BottomNavigation() {
  return <nav aria-label="Navigation ya chini" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#181920] pb-[env(safe-area-inset-bottom)] text-slate-400">
    <div className="mx-auto grid h-14 max-w-5xl grid-cols-5">
      {links.map(({ href, label, Icon }) => <a key={label} href={href} className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold hover:text-primary focus-visible:text-primary"><Icon aria-hidden="true" className="size-4" /><span>{label}</span></a>)}
      <details className="group relative">
        <summary className="flex h-full cursor-pointer list-none flex-col items-center justify-center gap-0.5 text-[10px] font-semibold hover:text-primary [&::-webkit-details-marker]:hidden"><Menu aria-hidden="true" className="size-4" /><span>More</span></summary>
        <div className="absolute bottom-full right-0 mb-2 w-52 rounded-xl border border-white/10 bg-[#181920] p-2 shadow-xl">
          {moreLinks.map(({ href, label, Icon }) => <a key={label} href={href} className="flex items-center gap-3 rounded-lg p-3 text-sm hover:bg-white/5 hover:text-white"><Icon aria-hidden="true" className="size-4" />{label}</a>)}
        </div>
      </details>
    </div>
  </nav>;
}
