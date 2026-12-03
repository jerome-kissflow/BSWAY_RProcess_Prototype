import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { Bot, Play, X, Check, Loader2, Download, FileText, Clock, FileBarChart, ShieldAlert, Timer, DatabaseZap, ListChecks, Gavel, History, ListOrdered, Users, Sparkles, ShieldCheck, Zap } from "lucide-react";
import { useStore } from "../store";
import { agentsFor } from "../ai/agents";
import { PageHeader, Badge, Button, cx } from "../components/ui";
import { downloadCSV, downloadPDF } from "../lib/export";

const ICONS = { FileBarChart, ShieldAlert, Timer, DatabaseZap, ListChecks, Gavel, History, ListOrdered, Users };
const LOG_KEY = "bsw-rprocess-agent-log";
const SCHED_KEY = "bsw-rprocess-agent-schedule";
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const now = () => new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function Switch({ on, onChange, label }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cx("relative h-5 w-9 shrink-0 rounded-full transition", on ? "bg-ok" : "bg-[#d8d1ca]")}>
      <span className={cx("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition", on ? "left-[18px]" : "left-0.5")} />
    </button>
  );
}

function RunPanel({ agent, onClose, onLog }) {
  const { opps, role, actions } = useStore();
  const [res] = useState(() => agent.run({ opps, role }));
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(() => res.proposals.map((p) => p.id));
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState(false);
  const reportRef = useRef();
  const logged = useRef(false);
  const finished = step >= res.steps.length;
  useEffect(() => {
    if (finished) { if (!logged.current) { logged.current = true; onLog({ at: now(), agent: agent.name, what: res.report.summary }); } return; }
    const t = setTimeout(() => setStep((s) => s + 1), 520);
    return () => clearTimeout(t);
  }, [step]);
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const Icon = ICONS[agent.icon] || Bot;
  const r = res.report;
  const approve = () => {
    const list = res.proposals.filter((p) => picked.includes(p.id));
    list.forEach((p) => p.apply(actions));
    actions.notify(`${agent.name}: ${list.length} action${list.length === 1 ? "" : "s"} done – logged on each record`);
    onLog({ at: now(), agent: agent.name, what: `${list.length} action(s) approved by ${role.person} and run` });
    setApplied(true);
  };
  return createPortal(
    <div className="backdrop-in fixed inset-0 z-[70] flex justify-end bg-ink/40" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label={`${agent.name} run`} className="slide-left flex h-full w-full max-w-3xl flex-col bg-canvas shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-white px-5 py-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-gold"><Icon size={19} /></span>
          <div className="min-w-0 flex-1"><div className="text-xs font-semibold uppercase tracking-wide text-muted">Agent run</div><h2 className="truncate text-lg font-bold text-ink">{agent.name}</h2></div>
          {finished && <div className="order-last flex w-full gap-2 sm:order-none sm:w-auto">
            <button onClick={() => downloadCSV(r.title, r.columns, r.rows)} className="press flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink hover:bg-[#f7f4f1]"><Download size={14} /> CSV</button>
            <button disabled={busy} onClick={async () => { setBusy(true); try { await downloadPDF({ title: r.title, sub: r.summary, sections: r.sections, columns: r.columns, rows: r.rows }); } finally { setBusy(false); } }} className="press flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-dark">{busy ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} PDF</button>
          </div>}
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-[#f1eeea] hover:text-ink"><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin">
          <div className="card p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">What the agent did</div>
            <ol className="space-y-1.5">
              {res.steps.map((s, i) => (
                <li key={i} className={cx("flex items-center gap-2.5 text-sm transition", i > step && "opacity-30")}>
                  {i < step ? <Check size={15} className="text-ok" /> : i === step ? <Loader2 size={15} className="animate-spin text-gold" /> : <span className="h-[15px] w-[15px] rounded-full border border-line" />}
                  <span className={i <= step ? "text-ink" : "text-muted"}>{s}</span>
                </li>
              ))}
            </ol>
          </div>
          {finished && (
            <div className="rise space-y-4">
              <div ref={reportRef} className="card p-5">
                <div className="flex items-center gap-2"><Sparkles size={15} className="text-gold" /><h3 className="text-base font-bold text-ink">{r.title}</h3></div>
                <p className="mt-1 text-sm text-ink">{r.summary}</p>
                {r.sections.map((s) => (
                  <div key={s.heading} className="mt-4">
                    <div className="text-sm font-semibold text-ink">{s.heading}</div>
                    <ul className="mt-1 space-y-1 text-sm text-muted">{(s.bullets.length ? s.bullets : ["Nothing to report."]).map((b, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" />{b}</li>)}</ul>
                  </div>
                ))}
                {r.rows.length > 0 && (
                  <div className="mt-5 overflow-x-auto rounded-xl border border-line scrollbar-thin">
                    <table className="w-full min-w-[520px] text-sm">
                      <thead className="bg-[#faf7f4]"><tr>{r.columns.map((c) => <th key={c.key} className={cx("px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted", c.num && "text-right")}>{c.label}</th>)}</tr></thead>
                      <tbody>{r.rows.slice(0, 25).map((row, i) => <tr key={i} className="border-t border-line">{r.columns.map((c) => <td key={c.key} className={cx("px-3 py-2 text-ink", c.num && "text-right tabular-nums", !["name", "opp", "q", "why", "note"].includes(c.key) && "whitespace-nowrap")}>{row[c.key]}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                )}
              </div>
              {res.proposals.length > 0 && (
                <div className="card p-5">
                  <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-brand" /><h3 className="text-sm font-bold text-ink">Proposed actions</h3><Badge tone="gold">Needs your approval</Badge></div>
                  <p className="mt-1 text-xs text-muted">Nothing has changed yet. Pick what the agent should do – each action is logged on the record as done by the agent for {role.person}.</p>
                  <div className="mt-3 space-y-1.5">
                    {res.proposals.map((p) => (
                      <label key={p.id} className={cx("flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-white p-2.5", applied && "opacity-60")}>
                        <input type="checkbox" disabled={applied} checked={picked.includes(p.id)} onChange={(e) => setPicked((l) => (e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id)))} className="h-4 w-4 accent-[#7d292b]" />
                        <span className="text-sm font-semibold text-ink">{p.label}</span><span className="truncate text-xs text-muted">{p.detail}</span>
                        {applied && picked.includes(p.id) && <Check size={15} className="ml-auto shrink-0 text-ok" />}
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-end">
                    {applied ? <Badge tone="ok"><Check size={12} /> Done – see the audit trail on each record</Badge>
                      : <Button onClick={approve} disabled={!picked.length}><Zap size={15} /> Approve & run {picked.length}</Button>}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body,
  );
}

export default function Agents() {
  const { roleId, role } = useStore();
  const [params, setParams] = useSearchParams();
  const list = agentsFor(roleId);
  const [running, setRunning] = useState(null);
  const [log, setLog] = useState(() => read(LOG_KEY, []));
  const [sched, setSched] = useState(() => read(SCHED_KEY, {}));
  useEffect(() => {
    const id = params.get("run");
    const a = list.find((x) => x.id === id);
    if (a) setRunning(a);
  }, [params]);
  const addLog = (e) => setLog((l) => { const n = [e, ...l].slice(0, 30); write(LOG_KEY, n); return n; });
  const toggle = (id, v) => setSched((s) => { const n = { ...s, [`${roleId}:${id}`]: v }; write(SCHED_KEY, n); return n; });
  const close = () => { setRunning(null); if (params.get("run")) setParams({}); };
  const lastRun = (a) => log.find((e) => e.agent === a.name)?.at;
  return (
    <>
      <PageHeader title="AI agents" sub={`Agents working for ${role.label}: they read the R-Process data, write reports and propose actions. Nothing changes until you approve.`}>
        <Badge tone="gold"><Bot size={12} /> {list.length} agents</Badge>
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="grid gap-4 sm:grid-cols-2 xl:col-span-2">
          {list.map((a, i) => {
            const Icon = ICONS[a.icon] || Bot;
            const on = sched[`${roleId}:${a.id}`] ?? true;
            return (
              <div key={a.id} className="card lift rise flex flex-col p-5" style={{ animationDelay: `${i * 70}ms` }}>
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-gold"><Icon size={20} /></span>
                  <div className="min-w-0 flex-1"><h3 className="font-semibold text-ink">{a.name}</h3><p className="mt-0.5 text-xs leading-relaxed text-muted">{a.tagline}</p></div>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#faf7f4] px-3 py-2 text-xs">
                  <Clock size={13} className="text-muted" /><span className="flex-1 text-ink">{on ? `Scheduled · ${a.schedule}` : "Schedule off – run on demand"}</span>
                  <Switch on={on} onChange={(v) => toggle(a.id, v)} label={`Schedule ${a.name}`} />
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="flex-1 text-[11px] text-muted">{lastRun(a) ? `Last run ${lastRun(a)}` : "Not run yet"}</span>
                  <Button size="sm" onClick={() => setRunning(a)}><Play size={13} /> Run now</Button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="card rise p-5" style={{ animationDelay: "200ms" }}>
          <h3 className="text-[15px] font-semibold text-ink">Agent activity</h3>
          <p className="mt-0.5 text-xs text-muted">Runs and approved actions in this browser</p>
          <div className="mt-3 space-y-3">
            {log.length === 0 && <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">Run an agent to see its activity here.</div>}
            {log.slice(0, 10).map((e, i) => (
              <div key={i} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold" />
                <div className="min-w-0"><div className="text-sm font-semibold text-ink">{e.agent}</div><div className="text-xs text-muted">{e.what}</div><div className="text-[11px] text-muted/80">{e.at}</div></div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-gold/40 bg-gold-soft p-3 text-xs text-[#6b4a10]">
            <b>Guardrails.</b> Agents only read and propose. Approvals, R0 answers and gate decisions stay with the named person; every agent action is written to the audit trail.
          </div>
        </div>
      </div>
      {running && <RunPanel key={running.id} agent={running} onClose={close} onLog={addLog} />}
    </>
  );
}
