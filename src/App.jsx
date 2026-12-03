import { HashRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { LayoutDashboard, BriefcaseBusiness, ShieldCheck, ListChecks, Workflow, Users, RotateCcw, Menu, X, ChevronDown, CheckCircle2, AlertTriangle, XCircle, Search, PlayCircle, Settings2, Bot } from "lucide-react";
import { CommandPalette, OutcomeModal, TourPanel, Welcome } from "./components/Extras";
import { StoreProvider, useStore } from "./store";
import { ROLES } from "./data";
import { Avatar, cx } from "./components/ui";
import Dashboard from "./pages/Dashboard";
import Opportunities from "./pages/Opportunities";
import Opportunity from "./pages/Opportunity";
import Approvals from "./pages/Approvals";
import MyTasks from "./pages/MyTasks";
import ProcessMap from "./pages/ProcessMap";
import Config from "./pages/Config";
import NewBid from "./pages/NewBid";
import Agents from "./pages/Agents";
import { Assistant } from "./components/Assistant";

const NAV = {
  exec: ["dash", "opps", "approvals", "agents", "process"],
  commops: ["dash", "opps", "approvals", "tasks", "agents", "process", "matrix"],
  sales: ["dash", "opps", "agents", "process"],
  ad: ["dash", "approvals", "opps", "agents", "process"],
  team: ["dash", "tasks", "opps", "agents", "process"],
};
const ITEMS = {
  dash: { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  opps: { to: "/opportunities", label: "Opportunities", icon: BriefcaseBusiness },
  approvals: { to: "/approvals", label: "Approvals", icon: ShieldCheck, badge: "ad" },
  tasks: { to: "/tasks", label: "R1 Tasks", icon: ListChecks, badge: "tasks" },
  agents: { to: "/agents", label: "AI Agents", icon: Bot },
  process: { to: "/process", label: "Process Map", icon: Workflow },
  matrix: { to: "/config", label: "Configuration", icon: Settings2 },
};

function useCounts() {
  const { opps } = useStore();
  return {
    ad: opps.filter((o) => ["AD", "R1G"].includes(o.stage) && !o.closed).length + opps.filter((o) => o.stage === "R2" && o.r2?.approval.requested && !o.r2.approval.approved && !o.closed).length,
    tasks: opps.filter((o) => o.stage === "R1" && !o.closed).reduce((n, o) => n + Object.values(o.r1.workstreams).filter((w) => ["In progress", "Not started", "Waiting"].includes(w.status)).length, 0),
  };
}

function NavItems({ vertical, onPick }) {
  const { roleId } = useStore();
  const counts = useCounts();
  return NAV[roleId].map((k) => {
    const it = ITEMS[k];
    const Icon = it.icon;
    const n = it.badge ? counts[it.badge] : 0;
    return (
      <NavLink key={k} to={it.to} end={it.end} onClick={onPick} title={it.label}
        className={({ isActive }) => cx("relative flex items-center gap-2 whitespace-nowrap text-sm font-medium transition",
          vertical ? "rounded-lg px-3 py-2.5" : "h-16 px-2.5",
          isActive ? (vertical ? "bg-white/10 text-white" : "text-white after:absolute after:inset-x-2.5 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-gold") : "text-[#cfc7be] hover:text-white")}>
        <Icon size={16} className={cx("opacity-80", !vertical && "xl:hidden 2xl:block")} />
        <span className={vertical ? "" : "hidden xl:inline"}>{it.label}</span>
        {n > 0 && <span className="rounded-full bg-gold px-1.5 text-[11px] font-bold leading-[18px] text-ink">{n}</span>}
      </NavLink>
    );
  });
}

function RoleMenu() {
  const { role, actions } = useStore();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-2.5 transition hover:bg-white/10">
        <Avatar name={role.person} size={30} />
        <div className="hidden text-left leading-tight 2xl:block">
          <div className="text-[13px] font-semibold text-white">{role.person}</div>
          <div className="text-[11px] text-[#b9b0a6]">Viewing as {role.label}</div>
        </div>
        <ChevronDown size={15} className="text-[#b9b0a6]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl border border-line bg-white shadow-xl fade-in">
            <div className="border-b border-line px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">Switch role (demo)</div>
            {ROLES.map((r) => (
              <button key={r.id} onClick={() => { actions.setRole(r.id); setOpen(false); window.location.hash = "#/"; }}
                className={cx("flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#faf7f4]", r.id === role.id && "bg-gold-soft")}>
                <Avatar name={r.person} size={28} />
                <div className="leading-tight">
                  <div className="text-sm font-semibold text-ink">{r.label}</div>
                  <div className="text-xs text-muted">{r.person} · {r.title}</div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function TopNav({ onSearch }) {
  const { actions, tour } = useStore();
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-30 bg-ink text-[#efe9e2] shadow-[0_1px_0_rgba(255,255,255,0.06)]">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-2 px-4 lg:px-8">
        <button className="mr-1 rounded-lg p-1.5 hover:bg-white/10 lg:hidden" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X size={20} /> : <Menu size={20} />}</button>
        <NavLink to="/" className="mr-4 shrink-0 leading-none">
          <div className="text-[16px] font-bold tracking-tight text-white">BrandSafway</div>
          <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">R-Process</div>
        </NavLink>
        <nav className="hidden min-w-0 flex-1 items-center lg:flex"><NavItems /></nav>
        <div className="flex-1 lg:hidden" />
        <button onClick={onSearch} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-sm text-[#cfc7be] transition hover:bg-white/10 hover:text-white" title="Search (⌘K)">
          <Search size={15} />
        </button>
        {tour === null && (
          <button onClick={() => actions.setTour(0)} className="press hidden h-9 items-center gap-2 rounded-lg bg-gold px-3 text-sm font-semibold text-ink transition hover:brightness-95 sm:flex">
            <PlayCircle size={16} /><span className="hidden md:inline">Guided demo</span>
          </button>
        )}
        <button onClick={actions.reset} className="hidden h-9 items-center rounded-lg px-2 text-[#b9b0a6] hover:bg-white/10 hover:text-white sm:flex" title="Reset demo data" aria-label="Reset demo data"><RotateCcw size={15} /></button>
        <RoleMenu />
      </div>
      {menu && <nav className="space-y-1 border-t border-white/10 px-3 py-3 lg:hidden fade-in"><NavItems vertical onPick={() => setMenu(false)} />
        <div className="mt-2 flex gap-2 border-t border-white/10 pt-3 sm:hidden">
          <button onClick={() => { actions.setTour(0); setMenu(false); }} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-gold text-sm font-semibold text-ink"><PlayCircle size={16} /> Guided demo</button>
          <button onClick={() => { actions.reset(); setMenu(false); }} className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-[#cfc7be] hover:bg-white/10"><RotateCcw size={14} /> Reset</button>
        </div></nav>}
    </header>
  );
}

function Footer() {
  return (
    <footer className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 border-t border-line px-4 py-5 pb-20 text-[11px] text-muted sm:pb-5 sm:pr-40 lg:px-8 lg:pr-44">
      <span>Prototype with demo data. Decisions from design calls 1–3 and the 1–2 December workshops are built in.</span>
      <span className="flex-1" />
      <span className="flex items-center gap-2">Powered by <img src="./kissflow-logo.png" alt="Kissflow" className="h-3.5" /></span>
    </footer>
  );
}

function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  const Icon = { ok: CheckCircle2, warn: AlertTriangle, bad: XCircle }[toast.tone] || CheckCircle2;
  const color = { ok: "text-ok", warn: "text-warn", bad: "text-bad" }[toast.tone];
  return (
    <div key={toast.id} className="slideup fixed inset-x-0 bottom-6 z-[60] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-2xl">
      <Icon size={18} className={color} /> {toast.msg}
    </div>
  );
}

function Shell() {
  const [search, setSearch] = useState(false);
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <div className="min-h-full">
      <TopNav onSearch={() => setSearch(true)} />
      <div>
        <main key={loc.pathname} className="mx-auto max-w-[1400px] px-4 py-6 pb-24 lg:px-8 rise">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/opportunities" element={<Opportunities />} />
            <Route path="/opportunity/:id" element={<Opportunity />} />
            <Route path="/opportunity/:id/:tab" element={<Opportunity />} />
            <Route path="/approvals" element={<Approvals />} />
            <Route path="/tasks" element={<MyTasks />} />
            <Route path="/process" element={<ProcessMap />} />
            <Route path="/config" element={<Config />} />
            <Route path="/approvers" element={<Config />} />
            <Route path="/new" element={<NewBid />} />
            <Route path="/agents" element={<Agents />} />
          </Routes>
        </main>
        <Footer />
      </div>
      <Toast />
      <CommandPalette open={search} setOpen={setSearch} />
      <TourPanel />
      <OutcomeModal />
      <Assistant />
      <Welcome />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </StoreProvider>
  );
}
