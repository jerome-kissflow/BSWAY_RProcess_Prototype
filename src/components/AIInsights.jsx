import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, X, Check, RefreshCw, Bot, ArrowRight } from "lucide-react";
import { useStore } from "../store";
import { insightsFor } from "../ai/insights";
import { cx } from "./ui";

export const askAssistant = (q) => window.dispatchEvent(new CustomEvent("rp-ask", { detail: q }));

const TONE = {
  bad: { bar: "bg-bad", chip: "bg-bad-soft text-bad", metric: "text-bad" },
  warn: { bar: "bg-gold", chip: "bg-gold-soft text-[#9a6510]", metric: "text-[#9a6510]" },
  ok: { bar: "bg-ok", chip: "bg-ok-soft text-ok", metric: "text-ok" },
  info: { bar: "bg-info", chip: "bg-info-soft text-info", metric: "text-info" },
};

export function AIInsights() {
  const { opps, roleId, role, actions } = useStore();
  const nav = useNavigate();
  const [hidden, setHidden] = useState([]);
  const [done, setDone] = useState({});
  const [spin, setSpin] = useState(0);
  const list = useMemo(() => insightsFor(roleId, opps, role).filter((i) => !hidden.includes(i.id)), [roleId, opps, role, hidden, spin]);
  const ctx = { actions, nav, ask: askAssistant };
  if (!list.length) return null;
  return (
    <section className="rise mb-5" aria-label="AI insights">
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-brand to-gold text-white shadow-sm"><Sparkles size={15} /></span>
        <h2 className="text-[15px] font-semibold text-ink">AI insights</h2>
        <span className="text-xs text-muted">· {list.length} for {role.label} · worked out in your browser from {opps.length} records</span>
        <span className="flex-1" />
        <button onClick={() => { setHidden([]); setDone({}); setSpin((n) => n + 1); }} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-white hover:text-ink"><RefreshCw size={13} key={spin} className="spin-once" /> Refresh</button>
        <button onClick={() => nav("/agents")} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-white"><Bot size={14} /> Agents <ArrowRight size={12} /></button>
      </div>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 scrollbar-thin sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
        {list.slice(0, 4).map((it, i) => {
          const t = TONE[it.tone] || TONE.info;
          return (
            <article key={it.id} className="card lift rise relative flex w-[85%] shrink-0 snap-start flex-col overflow-hidden p-4 sm:w-auto" style={{ animationDelay: `${i * 70}ms` }}>
              <span className={cx("absolute inset-y-0 left-0 w-1", t.bar)} />
              <div className="flex items-start gap-2">
                <span className={cx("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", t.chip)}>{it.kind}</span>
                <span className="flex-1" />
                {it.metric && <span className={cx("text-lg font-bold leading-none tabular-nums", t.metric)}>{it.metric}</span>}
                <button onClick={() => setHidden((h) => [...h, it.id])} aria-label="Dismiss insight" className="-mr-1 -mt-1 rounded p-1 text-muted hover:bg-[#f1eeea] hover:text-ink"><X size={13} /></button>
              </div>
              <h3 className="mt-2 text-sm font-semibold leading-snug text-ink">{it.title}</h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-muted">{it.detail}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {it.actions.map((a) => {
                  const isDone = done[`${it.id}:${a.label}`];
                  return (
                    <button key={a.label} disabled={isDone}
                      onClick={() => { a.run(ctx); if (a.done) setDone((d) => ({ ...d, [`${it.id}:${a.label}`]: true })); }}
                      className={cx("press flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition",
                        isDone ? "bg-ok-soft text-ok" : a.primary ? "bg-ink text-white hover:bg-ink-2" : "border border-line bg-white text-ink hover:border-gold")}>
                      {isDone ? <><Check size={13} /> {a.done}</> : a.label}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
