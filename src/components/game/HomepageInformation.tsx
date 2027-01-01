import { Link } from "@tanstack/react-router";

export function HomepageInformation() {
  return <div className="space-y-3">
    <section className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-extrabold">How Aviator Works on AVIATOR CASH</h2><Link to="/register" className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white">Fungua Akaunti</Link></div>
      <p className="text-sm leading-relaxed text-muted-foreground">The Aviator game is a fast-paced multiplier crash experience. Every round follows a countdown, takeoff, rising multiplier curve, and crash point recorded in the round history.</p>
      <div className="grid gap-3 md:grid-cols-3">{[
        ["1. Place a Bet", "Jisajili na ufanye deposit ya angalau TZS 15,000 iliyothibitishwa kwanza. Weka dau moja au mawili wakati wa countdown; minimum stake ni TZS 500."],
        ["2. Watch the Multiplier", "Ndege inapopaa kutoka 1.00x, kiasi cha cash out kinaongezeka. Auto Cash Out inaweza kuwekwa kutoka 1.10x hadi 19.99x."],
        ["3. Cash Out Before Crash", "Bonyeza Cash Out kabla ndege haija-crash. Ushindi uliothibitishwa huingia kwenye wallet; ndege iki-crash kabla ya cash out, dau linapotea."],
      ].map(([title, text]) => <article key={title} className="rounded-xl border border-border bg-background/50 p-4"><h3 className="mb-2 text-sm font-bold">{title}</h3><p className="text-xs leading-relaxed text-muted-foreground">{text}</p></article>)}</div>
      <div className="rounded-xl border border-border p-4"><h3 className="mb-2 text-sm font-bold">Withdrawal & Verification</h3><p className="text-xs leading-relaxed text-muted-foreground">Minimum withdrawal ni TZS 300,000. Ukiomba withdrawal bila kuwa verified, utafungua Verification page na kulipia fee iliyowekwa na admin. Malipo yakithibitishwa, unaweza kuendelea kuwasilisha withdrawal.</p></div>
      <div className="flex gap-4 text-xs font-bold"><Link to="/deposit" className="text-success">Deposit</Link><Link to="/withdraw" className="text-primary">Withdraw</Link><Link to="/dashboard">Dashboard</Link></div>
    </section>
    <section className="panel space-y-3 p-5"><h2 className="text-lg font-bold">Responsible Gaming & 18+ Policy</h2><p className="text-sm text-warning">Strictly 18 Years and Older · Hakuna ushindi unaohakikishwa.</p><p className="text-xs leading-relaxed text-muted-foreground">Past multipliers never guarantee future outcomes. Prediction hutumia sequence ya folder, si matokeo ya uhakika ya mchezo huu wa server.</p><ul className="list-inside list-disc space-y-1 text-xs text-muted-foreground"><li>Set clear time and spending limits before playing.</li><li>Never chase losses or borrow money to place bets.</li><li>Take regular breaks and treat gaming strictly as entertainment.</li><li>Seek professional support if gaming affects your well-being.</li></ul></section>
    <section className="panel space-y-2 p-5"><h2 className="text-lg font-bold">Terms & Conditions</h2><p className="text-xs leading-relaxed text-muted-foreground">You must be at least 18 years old and legally permitted to participate. Account registration and a confirmed deposit are required before betting. Deposits and verification payments must be confirmed by SplashPay or an authorized admin. There are no guaranteed winnings.</p></section>
    <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">AVIATOR CASH · 18+ Play Responsibly</footer>
  </div>;
}