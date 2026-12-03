import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, X, Check, ChevronDown, Bot, ArrowRight } from "lucide-react";
import { useStore } from "../store";
import { insightsFor } from "../ai/insights";
import { cx } from "./ui";

export const askAssistant = (q) => window.dispatchEvent(new CustomEvent("rp-ask", { detail: q }));

const TONE = {
  bad: { dot: "bg-bad", metric: "text-bad bg-bad-soft" },
  warn: { dot: "bg-gold", metric: "text-[#9a6510] bg-gold-soft" },
  ok: { dot: "bg-ok", metric: "text-ok bg-ok-soft" },
  info: { dot: "bg-info", metric: "text-info bg-info-soft" },
};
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
  const list = useMemo(() => insightsFor(roleId, opps, role).filter((i) => !hidden.includes(i.id)), [roleId, opps, role, hidden]);
  const ctx = { actions, nav, ask: askAssistant };
  if (!list.length) return null;
  const toggle = () => { const v = !open; setOpen(v); try { localStorage.setItem(KEY, v ? "1" : "0"); } catch {} };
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
        <ul className="grid grid-cols-1 border-t border-line lg:grid-cols-2">
          {list.slice(0, 4).map((it, i) => {
            const t = TONE[it.tone] || TONE.info;
            const main = it.actions.find((a) => a.primary) || it.actions[0];
            const isOpen = expanded === it.id;
            const key = (a) => `${it.id}:${a.label}`;
            const run = (a) => { a.run(ctx); if (a.done) setDone((d) => ({ ...d, [key(a)]: true })); };
            const Btn = ({ a, primary }) => (
              done[key(a)] ? <span className="flex h-7 shrink-0 items-center gap-1 rounded-md bg-ok-soft px-2 text-xs font-semibold text-ok"><Check size={12} /> {a.done}</span>
                : <button onClick={() => run(a)} className={cx("press h-7 shrink-0 rounded-md px-2.5 text-xs font-semibold transition", primary ? "bg-ink text-white hover:bg-ink-2" : "border border-line bg-white text-ink hover:border-gold")}>{a.label}</button>
            );
            return (
              <li key={it.id} className={cx("group min-w-0 border-line", i > 0 && "border-t", i === 1 && "lg:border-t-0", i % 2 === 1 && "lg:border-l")}>
                <div className="flex items-center gap-2.5 px-4 py-2">
                  <span className={cx("h-2 w-2 shrink-0 rounded-full", t.dot)} />
                  {it.metric && <span className={cx("shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums", t.metric)}>{it.metric}</span>}
                  <button onClick={() => setExpanded(isOpen ? null : it.id)} aria-expanded={isOpen} title={it.detail} className="min-w-0 flex-1 truncate text-left text-[13px] font-medium text-ink hover:text-brand">{it.title}</button>
                  <Btn a={main} primary />
                  <button onClick={() => setHidden((h) => [...h, it.id])} aria-label="Dismiss insight" className="shrink-0 rounded p-1 text-muted opacity-0 transition hover:bg-[#f1eeea] hover:text-ink focus:opacity-100 group-hover:opacity-100"><X size={12} /></button>
                </div>
                {isOpen && (
                  <div className="fade-in -mt-1 flex flex-wrap items-center gap-2 px-4 pb-2.5 pl-[34px]">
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
