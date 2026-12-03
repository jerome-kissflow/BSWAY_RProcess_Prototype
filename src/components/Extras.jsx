import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, CornerDownLeft, BriefcaseBusiness, LayoutDashboard, ShieldCheck, Workflow, ListChecks, Users, CheckCircle2, Ban, ShieldAlert, Gavel, X, ArrowRight, ArrowLeft, PlayCircle, Sparkles, Calculator, DraftingCompass, Truck, CreditCard, Scale } from "lucide-react";
import { useStore, stageOf } from "../store";
import { fmtMoney, ROLES } from "../data";
import { Badge, Button, cx } from "./ui";

// ---------------------------------------------------------------- Ctrl/⌘ + K search
const PAGES = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Opportunities", to: "/opportunities", icon: BriefcaseBusiness },
  { label: "Approvals", to: "/approvals", icon: ShieldCheck },
  { label: "R1 Tasks", to: "/tasks", icon: ListChecks },
  { label: "Process Map", to: "/process", icon: Workflow },
  { label: "AI agents – reports and actions", to: "/agents", icon: Sparkles },
  { label: "Configuration – rulebook, DOA, approvers", to: "/config", icon: Users },
  { label: "New R-Process (manual)", to: "/new", icon: BriefcaseBusiness },
];

export function CommandPalette({ open, setOpen }) {
  const { opps } = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef();
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((v) => !v); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  const results = useMemo(() => {
    const t = q.toLowerCase();
    const o = opps.filter((x) => !t || `${x.name} ${x.customer} ${x.id} ${x.oppNo} ${x.region}`.toLowerCase().includes(t)).slice(0, 7)
      .map((x) => ({ kind: "opp", label: x.name, sub: `${x.customer} · ${fmtMoney(x.value)} · ${x.id}`, to: `/opportunity/${x.id}`, badge: stageOf(x) }));
    const p = PAGES.filter((x) => !t || x.label.toLowerCase().includes(t)).map((x) => ({ kind: "page", label: x.label, sub: "Go to page", to: x.to, icon: x.icon }));
    return [...o, ...p];
  }, [q, opps]);
  if (!open) return null;
  const go = (r) => { setOpen(false); nav(r.to); };
  return (
    <div className="backdrop-in fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" onClick={() => setOpen(false)}>
      <div className="pop w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={18} className="text-muted" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Search opportunities, customers, pages…"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setI((v) => Math.min(results.length - 1, v + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
              if (e.key === "Enter" && results[i]) go(results[i]);
            }}
            className="h-14 flex-1 bg-transparent text-[15px] outline-none" />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] font-semibold text-muted">ESC</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2 scrollbar-thin">
          {results.length === 0 && <div className="py-10 text-center text-sm text-muted">No matches for “{q}”.</div>}
          {results.map((r, k) => {
            const Icon = r.icon || BriefcaseBusiness;
            return (
              <button key={r.kind + r.to} onMouseEnter={() => setI(k)} onClick={() => go(r)}
                className={cx("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition", k === i ? "bg-gold-soft" : "hover:bg-[#faf7f4]")}>
                <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-lg", r.kind === "opp" ? "bg-brand-soft text-brand" : "bg-[#f1eeea] text-muted")}><Icon size={16} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{r.label}</span><span className="block truncate text-xs text-muted">{r.sub}</span></span>
                {r.badge && <Badge tone={r.badge.tone}>{r.badge.label.split(" · ")[0]}</Badge>}
                {k === i && <CornerDownLeft size={14} className="text-muted" />}
              </button>
            );
          })}
        </div>
        <div className="flex gap-4 border-t border-line bg-[#faf7f4] px-4 py-2 text-[11px] text-muted"><span>↑↓ navigate</span><span>↵ open</span><span>⌘/Ctrl K toggle</span></div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Outcome screen after a decision
const OUT = {
  go: { icon: CheckCircle2, ring: "bg-ok", soft: "bg-ok-soft", text: "text-ok" },
  ad: { icon: ShieldAlert, ring: "bg-gold", soft: "bg-gold-soft", text: "text-[#9a6510]" },
  nogo: { icon: Ban, ring: "bg-bad", soft: "bg-bad-soft", text: "text-bad" },
  gate: { icon: Gavel, ring: "bg-brand", soft: "bg-brand-soft", text: "text-brand" },
};
const WS = [[Calculator, "Estimating", "estimating"], [DraftingCompass, "Engineering", "engineering"], [Truck, "Fleet", "fleet"], [CreditCard, "Credit", "credit"], [Scale, "Legal", "legal"]];

export function OutcomeModal() {
  const { outcome, actions } = useStore();
  if (!outcome) return null;
  const t = OUT[outcome.kind];
  const Icon = t.icon;
  return (
    <div className="backdrop-in fixed inset-0 z-50 grid place-items-center p-4" onClick={actions.clearOutcome}>
      <div className="pop w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className={cx("mx-auto grid h-20 w-20 place-items-center rounded-full", t.soft)}>
          <div className={cx("pop grid h-14 w-14 place-items-center rounded-full text-white", t.ring)} style={{ animationDelay: "120ms" }}><Icon size={28} /></div>
        </div>
        <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">{outcome.opp}</div>
        <h2 className={cx("mt-1 text-xl font-bold", t.text)}>{outcome.title}</h2>
        <p className="mt-2 text-sm text-muted">{outcome.sub}</p>
        {outcome.kind === "go" && outcome.streams && (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {WS.filter((w) => outcome.streams.includes(w[2])).map(([I, l], k) => (
              <div key={l} className="pop flex w-[92px] flex-col items-center gap-1 rounded-xl border border-line py-2.5" style={{ animationDelay: `${250 + k * 90}ms` }}>
                <I size={17} className="text-brand" /><span className="text-[11px] font-semibold text-ink">{l}</span>
              </div>
            ))}
          </div>
        )}
        <Button className="mt-6 w-full" onClick={() => { const to = outcome.next; actions.clearOutcome(); if (to) window.location.hash = "#" + to; }}>{outcome.next ? "Confirm R1 teams" : "Continue"}</Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Guided demo tour
export const TOUR = [
  { role: "exec", to: "/", title: "Leadership overview", text: "Portfolio view: pipeline by stage, R0 Go/No-Go trend with Area Director overrides, why opportunities stop, and upcoming bid deadlines." },
  { role: "sales", to: "/", title: "The Sales Rep's home", text: "Opportunity Owners see their own pipeline and any R0 Opportunity Evaluations waiting to be completed." },
  { role: "sales", to: "/opportunity/RP-1043/r0", title: "Complete R0 in about 2 minutes", text: "16 Yes/No questions, blank by default. Try answering “Are there significant execution risks?” with Yes: a comment becomes mandatory and the preview shows it will go to the Area Director. Then submit." },
  { role: "ad", to: "/approvals", title: "Area Director decides", text: "Flagged answers arrive here. Open one, approve or reject each line with a rationale. Any rejection closes it as No-Go; all approved launches R1." },
  { role: "commops", to: "/", title: "CommOps control room", text: "Every R1 opportunity and the status of its parallel streams, plus what needs attention now." },
  { role: "commops", to: "/config", title: "Rulebook & DOA – configuration, not code", text: "CommOps maintains the rules that decide which teams join a bid, the DOA matrix (value tiers plus escalating criteria) and the R0 approvers. A new rule is a new row." },
  { role: "sales", to: "/opportunity/RP-1053/r1", title: "Confirm the R1 teams", text: "On Go, the rulebook pre-selects the teams and shows which rule triggered each. Estimating and Credit are always on. Add a team with a reason or remove one with a justification, then launch them all in parallel." },
  { role: "team", to: "/opportunity/RP-1040/r1", title: "Each team's task", text: "Open a stream to see its own task form: Estimating validates the bid value, Credit records the Credit App decision, Legal works through the clause & terms checklist (bonding included), Fleet picks committed / transfer / re-rent / buy." },
  { role: "commops", to: "/opportunity/RP-1040/risks", title: "Risk register & responsibilities", text: "Risks by category with likelihood × consequence and an owner team, plus the division of responsibility between BrandSafway and the client." },
  { role: "commops", to: "/opportunity/RP-1040/sov", title: "Schedule of Values", text: "Built in the app: hours by month by labor class, priced from rate profiles (ST / OT / DT, per diem, travel), with fleet curves and the FP&A roll-up to services, rental and product sales." },
  { role: "commops", to: "/opportunity/RP-1040/financials", title: "Financials & cash flow", text: "Revenue and GP by category including Subcontract, KPIs against branch AOP, and the as-bid cash curve with retention release." },
  { role: "sales", to: "/opportunity/RP-1047/r2", title: "Bid out – R2 waits for Negotiation", text: "Submitting the bid doesn't start R2 – many bids never come back. R2 opens when Salesforce reaches Negotiation; Closed Won only once the contract is signed." },
  { role: "commops", to: "/opportunity/RP-1044/r2", title: "R2 · Approval to sign", text: "Legal records every term as bid vs as sold, plus bonding, COI and the scorecard. The P&L owner accepts the risk, the as-sold SoV is conformed to the contract value (lines not won are zeroed), then the same DOA as R1 approves signing." },
  { role: "commops", to: "/opportunity/RP-1045/r3", title: "R3 · Handover to operations", text: "CommOps orchestrates: Kissflow records the kickoff meeting and attendees, operations acknowledges and assigns the PM, and the J&E job set-up form is filled and exported. No job number, no R4." },
  { role: "commops", to: "/opportunity/RP-1048/r45", title: "R4 / R5 – MVP placeholders", text: "R4 is a board of plan tasks per team (project controls, safety, fleet, manpower, quality, engineering) with links. R5 records the client kickoff and alignment items." },
  { role: "commops", to: "/opportunity/RP-1046", title: "Salesforce data check", text: "Bad opportunity data is blocked before R0 starts – here the project start date is already in the past." },
  { role: "commops", to: "/opportunity/RP-1042/flow", title: "Where is it, and who's next?", text: "Every record has a live workflow view showing the current step and who acts next." },
];

export function TourPanel() {
  const { tour, actions } = useStore();
  const nav = useNavigate();
  useEffect(() => {
    if (tour === null) return;
    const s = TOUR[tour];
    actions.setRole(s.role);
    nav(s.to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [tour]);
  if (tour === null) return null;
  const s = TOUR[tour];
  const role = ROLES.find((r) => r.id === s.role);
  return (
    <div className="slideup fixed bottom-4 left-4 right-4 z-40 sm:left-auto sm:right-6 sm:w-[380px]">
      <div className="overflow-hidden rounded-2xl bg-ink text-white shadow-2xl">
        <div className="h-1 bg-white/10"><div className="h-full bg-gold transition-all duration-500" style={{ width: `${((tour + 1) / TOUR.length) * 100}%` }} /></div>
        <div className="p-5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-gold">
            <Sparkles size={13} /> Guided demo · {tour + 1} / {TOUR.length}
            <span className="flex-1" />
            <button onClick={() => actions.setTour(null)} className="text-white/60 hover:text-white" aria-label="Close tour"><X size={16} /></button>
          </div>
          <div key={tour} className="rise">
            <h3 className="mt-2 text-lg font-bold">{s.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-white/75">{s.text}</p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/80">Viewing as <b className="text-white">{role.label}</b> · {role.person}</div>
          </div>
          <div className="mt-4 flex gap-2">
            <button disabled={tour === 0} onClick={() => actions.setTour(tour - 1)} className="press flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-white/80 hover:bg-white/10 disabled:opacity-30"><ArrowLeft size={15} /> Back</button>
            <span className="flex-1" />
            {tour < TOUR.length - 1
              ? <button onClick={() => actions.setTour(tour + 1)} className="press flex h-9 items-center gap-1.5 rounded-lg bg-gold px-4 text-sm font-bold text-ink hover:brightness-95">Next <ArrowRight size={15} /></button>
              : <button onClick={() => actions.setTour(null)} className="press flex h-9 items-center gap-1.5 rounded-lg bg-gold px-4 text-sm font-bold text-ink">Finish <CheckCircle2 size={15} /></button>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Welcome() {
  const { actions } = useStore();
  const [show, setShow] = useState(() => { try { return !localStorage.getItem("bsw-rprocess-welcomed"); } catch { return true; } });
  if (!show) return null;
  const close = (startTour) => {
    try { localStorage.setItem("bsw-rprocess-welcomed", "1"); } catch {}
    setShow(false);
    if (startTour) actions.setTour(0);
  };
  return (
    <div className="backdrop-in fixed inset-0 z-50 grid place-items-center p-4">
      <div className="pop w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="relative bg-ink px-7 pb-7 pt-8 text-white">
          <div className="shimmer-gold absolute inset-x-0 top-0 h-1" />
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">BrandSafway · R-Process</div>
          <h2 className="mt-2 text-2xl font-bold leading-tight">From Salesforce opportunity to customer kickoff – governed, in one place.</h2>
          <p className="mt-2 text-sm text-white/70">A clickable prototype of the design agreed in calls 1–3. Demo data only.</p>
        </div>
        <div className="grid gap-3 p-7 sm:grid-cols-3">
          {[["R0 in 2 min", "16 Yes/No questions with real off-ramps"], ["Accountable", "Area Director signs every override"], ["Parallel R1", "The rulebook picks the teams; all start together"]].map(([a, b], k) => (
            <div key={a} className="rise rounded-xl bg-[#faf7f4] p-3" style={{ animationDelay: `${200 + k * 90}ms` }}><div className="text-sm font-bold text-brand">{a}</div><div className="mt-0.5 text-xs text-muted">{b}</div></div>
          ))}
        </div>
        <div className="flex flex-col gap-2 px-7 pb-7 sm:flex-row">
          <Button className="flex-1" onClick={() => close(true)}><PlayCircle size={17} /> Start the guided demo</Button>
          <Button variant="ghost" className="flex-1" onClick={() => close(false)}>Explore on my own</Button>
        </div>
      </div>
    </div>
  );
}
