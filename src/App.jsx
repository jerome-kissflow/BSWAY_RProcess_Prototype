import { HashRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useState } from "react";
import { LayoutDashboard, BriefcaseBusiness, ShieldCheck, ListChecks, Workflow, Users, RotateCcw, Menu, X, ChevronDown, CheckCircle2, AlertTriangle, XCircle, Search, PlayCircle, Settings2 } from "lucide-react";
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

const NAV = {
  exec: ["dash", "opps", "approvals", "process"],
  commops: ["dash", "opps", "approvals", "tasks", "process", "matrix"],
  sales: ["dash", "opps", "process"],
  ad: ["dash", "approvals", "opps", "process"],
  team: ["dash", "tasks", "opps", "process"],
};
const ITEMS = {
  dash: { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  opps: { to: "/opportunities", label: "Opportunities", icon: BriefcaseBusiness },
  approvals: { to: "/approvals", label: "Approvals", icon: ShieldCheck, badge: "ad" },
  tasks: { to: "/tasks", label: "R1 Tasks", icon: ListChecks, badge: "tasks" },
  process: { to: "/process", label: "Process Map", icon: Workflow },
  matrix: { to: "/config", label: "Configuration", icon: Settings2 },
};

function Sidebar({ open, onClose }) {
  const { roleId, opps } = useStore();
  const counts = {
    ad: opps.filter((o) => o.stage === "AD" && !o.closed).length + opps.filter((o) => o.stage === "R1G" && !o.closed).length,
    tasks: opps.filter((o) => o.stage === "R1" && !o.closed).reduce((n, o) => n + Object.values(o.r1.workstreams).filter((w) => ["In progress", "Not started", "Waiting"].includes(w.status)).length, 0),
  };
  return (
    <>
      <div className={cx("fixed inset-0 z-30 bg-black/40 lg:hidden", open ? "block" : "hidden")} onClick={onClose} />
      <aside className={cx("fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-ink text-[#efe9e2] transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <div>
            <div className="text-[17px] font-bold tracking-tight text-white">BrandSafway</div>
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">R-Process</div>
          </div>
          <button className="lg:hidden" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="mt-2 flex-1 space-y-1 px-3">
          {NAV[roleId].map((k) => {
            const it = ITEMS[k];
            const Icon = it.icon;
            const n = it.badge ? counts[it.badge] : 0;
            return (
              <NavLink key={k} to={it.to} end={it.end} onClick={onClose}
                className={({ isActive }) => cx("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                  isActive ? "bg-[#3a1516] text-white shadow-[inset_3px_0_0_#eaa22e]" : "text-[#cfc7be] hover:bg-white/5 hover:text-white")}>
                <Icon size={17} />
                <span className="flex-1">{it.label}</span>
                {n > 0 && <span className="rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">{n}</span>}
              </NavLink>
            );
          })}
        </nav>
        <div className="m-3 rounded-xl bg-white/5 p-3 text-[11px] leading-relaxed text-[#b9b0a6]">
          Prototype with demo data. Decisions from design calls 1–3 and the 1–2 December workshops are built in.
        </div>
        <div className="flex items-center gap-2 border-t border-white/10 px-5 py-4">
          <span className="text-[11px] text-[#9c938a]">Powered by</span>
          <span className="rounded bg-white px-1.5 py-1"><img src="./kissflow-logo.png" alt="Kissflow" className="h-3.5" /></span>
        </div>
      </aside>
    </>
  );
}

function Topbar({ onMenu, onSearch }) {
  const { role, actions, tour } = useStore();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:px-8">
      <button className="lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu size={20} /></button>
      <button onClick={onSearch} className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-[#fcfbfa] px-3 text-sm text-muted transition hover:border-gold/50 hover:bg-white md:max-w-md">
        <Search size={16} /><span className="truncate">Search opportunities, customers…</span>
        <kbd className="ml-auto hidden rounded border border-line bg-white px-1.5 py-0.5 text-[10px] font-semibold sm:inline">⌘K</kbd>
      </button>
      <div className="hidden flex-1 md:block" />
      {tour === null && (
        <button onClick={() => actions.setTour(0)} className="press hidden h-10 items-center gap-2 rounded-xl bg-ink px-3.5 text-sm font-semibold text-white transition hover:bg-ink-2 sm:flex">
          <PlayCircle size={16} className="text-gold" /> Guided demo
        </button>
      )}
      <button onClick={actions.reset} className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted hover:bg-[#f4f0ec] sm:flex" title="Reset demo data">
        <RotateCcw size={14} /> Reset demo
      </button>
      <div className="relative">
        <button onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-3 hover:bg-[#faf7f4]">
          <Avatar name={role.person} size={30} />
          <div className="text-left leading-tight">
            <div className="text-[13px] font-semibold text-ink">{role.person}</div>
            <div className="text-[11px] text-muted">Viewing as {role.label}</div>
          </div>
          <ChevronDown size={15} className="text-muted" />
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-line bg-white shadow-xl fade-in">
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
        )}
      </div>
    </header>
  );
}

function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  const Icon = { ok: CheckCircle2, warn: AlertTriangle, bad: XCircle }[toast.tone] || CheckCircle2;
  const color = { ok: "text-ok", warn: "text-warn", bad: "text-bad" }[toast.tone];
  return (
    <div key={toast.id} className="slideup fixed bottom-6 left-4 z-[60] flex lg:left-72 items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-2xl">
      <Icon size={18} className={color} /> {toast.msg}
    </div>
  );
}

function Shell() {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const loc = useLocation();
  return (
    <div className="min-h-full">
      <Sidebar open={menu} onClose={() => setMenu(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setMenu(true)} onSearch={() => setSearch(true)} />
        <main key={loc.pathname} className="mx-auto max-w-[1400px] px-4 py-6 pb-40 lg:px-8 rise">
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
          </Routes>
        </main>
      </div>
      <Toast />
      <CommandPalette open={search} setOpen={setSearch} />
      <TourPanel />
      <OutcomeModal />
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
