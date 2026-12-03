import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, X, Check, ChevronDown, Bot, ArrowRight, AlertTriangle, Database, Zap, TrendingUp, Clock, ShieldCheck, Lightbulb, BarChart3, Flag, Ban, Users } from "lucide-react";
import { useStore } from "../store";
import { insightsFor } from "../ai/insights";
import { cx } from "./ui";

export const askAssistant = (q) => window.dispatchEvent(new CustomEvent("rp-ask", { detail: q }));

const TONE = {
  bad: { tag: "bg-bad-soft text-bad", bar: "bg-bad" },
  warn: { tag: "bg-gold-soft text-[#8a5a00]", bar: "bg-gold" },
  ok: { tag: "bg-ok-soft text-ok", bar: "bg-ok" },
  info: { tag: "bg-info-soft text-info", bar: "bg-info" },
};
const ORDER = { bad: 0, warn: 1, info: 2, ok: 3 };
const KIND_ICON = { Risk: AlertTriangle, Data: Database, Action: Zap, Trend: TrendingUp, Deadline: Clock, Approval: ShieldCheck, Tip: Lightbulb, Recommendation: Sparkles, Pattern: BarChart3, Priority: Flag, Blocked: Ban, Workload: Users };
const KEY = "bsw-rprocess-insights-open";
const readOpen = () => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };

// Compact insight strip: one line per insight, details on demand, the main action inline
export function AIInsights() {
  const { opps, roleId, role, actions } = useStore();
  const nav = useNavigate();
  const [hidden, setHidden] = useState([]);
  const [done, setDone] = useState({});
  const [expanded, setExpanded] = useState(null);
  const [open, setOpen] = useState(readOpen);
  const list = useMemo(() => insightsFor(roleId, opps, role).filter((i) => !hidden.includes(i.id)).sort((a, b) => ORDER[a.tone] - ORDER[b.tone]), [roleId, opps, role, hidden]);
  const ctx = { actions, nav, ask: askAssistant };
  if (!list.length) return null;
  const toggle = () => { const v = !open; setOpen(v); try { localStorage.setItem(KEY, v ? "1" : "0"); } catch {} };
  const shown = list.slice(0, 4);
  const urgent = list.filter((i) => i.tone === "bad").length;

  return (
    <section className="card rise mb-5 overflow-hidden" aria-label="AI insights">
      <div className="flex items-center gap-2.5 px-4 py-2.5">
        <button onClick={toggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gradient-to-br from-brand to-gold text-white"><Sparkles size={13} /></span>
          <span className="text-sm font-semibold text-ink">AI insights</span>
          <span className="rounded-full bg-[#f1eeea] px-1.5 text-[11px] font-semibold tabular-nums text-muted">{list.length}</span>
          {urgent > 0 && <span className="rounded-full bg-bad-soft px-1.5 text-[11px] font-semibold text-bad">{urgent} urgent</span>}
          {!open && <span className="hidden truncate text-xs text-muted md:inline">· {list[0].title}</span>}
          <ChevronDown size={15} className={cx("shrink-0 text-muted transition", open && "rotate-180")} />
        </button>
        <button onClick={() => nav("/agents")} className="flex shrink-0 items-center gap-1 text-xs font-semibold text-brand hover:underline"><Bot size={13} /> Agents <ArrowRight size={12} /></button>
      </div>
      {open && (
        <ul className={cx("grid grid-cols-1 gap-2 border-t border-line bg-[#fbf9f7] p-3", shown.length > 1 && "lg:grid-cols-2", shown.length === 3 && "2xl:grid-cols-3")}>
          {shown.map((it, i) => {
            const t = TONE[it.tone] || TONE.info;
            const main = it.actions.find((a) => a.primary) || it.actions[0];
            const isOpen = expanded === it.id;
            const KindIcon = KIND_ICON[it.kind] || Sparkles;
            // Skip the metric when the headline already starts with it ("1 workstream…")
            const showMetric = it.metric && !it.title.startsWith(it.metric);
            const key = (a) => `${it.id}:${a.label}`;
            const run = (a) => { a.run(ctx); if (a.done) setDone((d) => ({ ...d, [key(a)]: true })); };
            const Btn = ({ a, primary }) => (
              done[key(a)] ? <span className="flex h-7 shrink-0 items-center gap-1 rounded-md bg-ok-soft px-2 text-xs font-semibold text-ok"><Check size={12} /> {a.done}</span>
                : <button onClick={() => run(a)} className={cx("press h-7 shrink-0 rounded-md px-2.5 text-xs font-semibold transition", primary ? "bg-ink text-white hover:bg-ink-2" : "border border-line bg-white text-ink hover:border-gold")}>{a.label}</button>
            );
            return (
              <li key={it.id} className="group relative min-w-0 self-start overflow-hidden rounded-lg bg-white shadow-[0_0_0_1px_var(--color-line)] transition hover:shadow-[0_0_0_1px_#e3c48f,0_2px_8px_rgba(16,21,23,0.05)]">
                <span className={cx("absolute inset-y-0 left-0 w-[3px]", t.bar)} />
                <div className="flex items-center gap-2.5 py-2 pl-4 pr-2">
                  <span title={it.kind} className={cx("flex shrink-0 items-center gap-1 rounded-full p-1.5 text-[11px] font-semibold sm:px-2 sm:py-0.5", t.tag)}><KindIcon size={11} className="shrink-0" /><span className="hidden truncate sm:inline">{it.kind}</span></span>
                  <button onClick={() => setExpanded(isOpen ? null : it.id)} aria-expanded={isOpen} title={it.detail} className="line-clamp-2 min-w-0 flex-1 text-left text-[13px] font-medium leading-snug text-ink hover:text-brand sm:truncate">{it.title}</button>
                  {showMetric && <span className="shrink-0 text-xs font-bold tabular-nums text-ink">{it.metric}</span>}
                  <Btn a={main} primary />
                  <button onClick={() => setHidden((h) => [...h, it.id])} aria-label="Dismiss insight" className="shrink-0 rounded p-1 text-muted opacity-0 transition hover:bg-[#f1eeea] hover:text-ink focus:opacity-100 group-hover:opacity-100"><X size={12} /></button>
                </div>
                {isOpen && (
                  <div className="fade-in flex flex-wrap items-center gap-2 border-t border-dashed border-line px-4 py-2.5">
                    <p className="w-full text-xs leading-relaxed text-muted">{it.detail}</p>
                    {it.actions.filter((a) => a !== main).map((a) => <Btn key={a.label} a={a} />)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
