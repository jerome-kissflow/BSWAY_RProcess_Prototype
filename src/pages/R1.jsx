import { createPortal } from "react-dom";
import { useState } from "react";
import { Calculator, DraftingCompass, Truck, CreditCard, Scale, ShieldCheck, CheckCircle2, Circle, Paperclip, Play, Zap, Gavel, Sparkles, Lock, Info, X, Link2, Workflow, Plus, Eye, Pencil, Upload } from "lucide-react";
import { useStore, gateReadiness, flaggedOf } from "../store";
import { WORKSTREAMS, CLARIFICATIONS, DOA_TIERS, LEGAL_CHECKLIST, SYSTEM_PREFS, FLEET_POSITIONS, rulesFor, fmtDate, fmtMoney } from "../data";
import { Badge, Button, Card, Avatar, cx } from "../components/ui";

const ICONS = { Calculator, DraftingCompass, Truck, CreditCard, Scale, ShieldCheck };
const TONE = { Complete: "ok", "In progress": "gold", Waiting: "warn", "Not started": "muted", "Not required": "muted" };
const inp = "mt-1 h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20 disabled:bg-[#faf7f4]";

// DOA approvers from the configured matrix: value tier plus any escalating criteria
export function doaFor(o, atValue) {
  const v = atValue || o.validatedValue || o.value;
  const tier = DOA_TIERS.find((t) => v >= t.min && (t.max === null || v < t.max));
  const out = [`${tier.tier} – ${tier.role}`];
  const ls = ["Lump Sum", "Unit Rate"].includes(o.contractType);
  if (o.contractType === "Lump Sum" && v > 25e6) out.push("Board approval (lump sum > $25M) – evidence attached");
  if (ls && v > 5e6) out.push("Executive approvers (LS / UR > $5M)");
  if (o.contractType === "T&M" && v >= 20e6) out.push("Three levels: Branch Manager → Area VP + finance → President + finance director");
  const ld = o.r1.workstreams.legal?.data?.checklist?.["Liquidated damages"]?.v === "Exception";
  if (ld) out.push("Legal (liquidated damages)");
  return { basis: v, tier, out };
}

/* ---------- Team selection (rulebook) ---------- */
function TeamSelection({ o }) {
  const { roleId, actions } = useStore();
  const hits = rulesFor(o);
  const [sel, setSel] = useState(() => Object.fromEntries(WORKSTREAMS.map((w) => [w.id, { on: !!w.locked || !!hits[w.id], reason: "" }])));
  const can = ["sales", "commops"].includes(roleId);
  const needsReason = (w) => (sel[w.id].on && !hits[w.id]) || (!sel[w.id].on && hits[w.id]);
  const ready = WORKSTREAMS.every((w) => !needsReason(w) || sel[w.id].reason.trim().length > 2);
  const count = WORKSTREAMS.filter((w) => sel[w.id].on).length;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
      <Card title="Confirm the R1 teams" sub="The rulebook has pre-selected the teams for this bid. Check them, then launch – every selected team gets its task at the same time."
        action={<Badge tone="gold"><Sparkles size={11} /> Rulebook</Badge>}>
        <div className="space-y-3">
          {WORKSTREAMS.map((w, i) => {
            const Icon = ICONS[w.icon];
            const s = sel[w.id];
            const rs = hits[w.id] || [];
            return (
              <div key={w.id} style={{ animationDelay: `${i * 60}ms` }} className={cx("rise rounded-xl border p-4 transition", s.on ? "border-brand/40 bg-white" : "border-line bg-[#faf7f4]")}>
                <div className="flex items-start gap-3">
                  <div className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl transition", s.on ? "bg-brand text-white" : "bg-[#efebe6] text-muted")}><Icon size={18} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{w.label}</span>
                      {w.locked && <Badge tone="brand"><Lock size={10} /> Every bid</Badge>}
                      {rs.filter((r) => !r.locked).map((r) => <Badge key={r.id} tone={r.blocking ? "gold" : "muted"}>{r.id}</Badge>)}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {rs.length ? rs.map((r) => r.when).join(" · ") : "No rule triggered for this bid"}
                    </div>
                  </div>
                  <button disabled={!can || w.locked} onClick={() => setSel({ ...sel, [w.id]: { on: !s.on, reason: "" } })}
                    className={cx("relative h-6 w-11 shrink-0 rounded-full transition disabled:cursor-not-allowed", s.on ? "bg-brand" : "bg-[#d9d2ca]", w.locked && "opacity-60")} aria-label={`Include ${w.label}`}>
                    <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", s.on ? "left-[22px]" : "left-0.5")} />
                  </button>
                </div>
                {needsReason(w) && (
                  <div className="pop mt-3">
                    <input value={s.reason} disabled={!can} onChange={(e) => setSel({ ...sel, [w.id]: { ...s, reason: e.target.value } })}
                      placeholder={s.on ? `Why add ${w.label}? (no rule triggered it)` : `Justify removing ${w.label} – the rule says it's needed`}
                      className={cx(inp, "border-gold/60 bg-gold-soft/30")} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {can ? (
          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            {!ready && <span className="text-xs text-muted">Add a reason for each change to the rulebook selection.</span>}
            <Button disabled={!ready} onClick={() => actions.confirmTeams(o.id, sel)}><Play size={15} /> Launch {count} teams in parallel</Button>
          </div>
        ) : <div className="mt-5 rounded-lg bg-warn-soft p-3 text-sm font-semibold text-warn">Waiting for the bid owner to confirm the teams. Switch to Sales Rep or CommOps.</div>}
      </Card>
      <div className="card h-fit space-y-3 p-4 text-sm text-muted">
        <div className="flex items-center gap-2 font-semibold text-ink"><Info size={15} /> How teams are chosen</div>
        <p><b className="text-ink">Estimating</b> and <b className="text-ink">Credit</b> are on every bid and can't be removed.</p>
        <p>Other teams are pre-selected by rules in the rulebook. You can add a team with a reason, or remove one with a justification – both are kept in the audit trail.</p>
        <p>Rules are maintained by CommOps in <b className="text-ink">Configuration</b>.</p>
      </div>
    </div>
  );
}

/* ---------- Stream task forms ---------- */
function Seg({ value, options, onChange, disabled }) {
  return (
    <div className="mt-1 inline-flex rounded-lg border border-line bg-white p-0.5">
      {options.map((x) => (
        <button key={x} disabled={disabled} onClick={() => onChange(x)}
          className={cx("rounded-md px-3 py-1 text-xs font-semibold transition", value === x ? "bg-ink text-white" : "text-muted hover:text-ink")}>{x}</button>
      ))}
    </div>
  );
}
const Lbl = ({ label, hint, children, className }) => (
  <div className={cx("block", className)}>
    <span className="text-[13px] font-semibold text-ink">{label}</span>{hint && <span className="ml-1.5 text-[11px] text-muted">{hint}</span>}
    {children}
  </div>
);
function Chips({ value = [], options, onChange, disabled }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {options.map((x) => {
        const on = value.includes(x);
        return <button key={x} disabled={disabled} onClick={() => onChange(on ? value.filter((y) => y !== x) : [...value, x])}
          className={cx("rounded-full border px-2.5 py-1 text-xs font-semibold transition", on ? "border-brand bg-brand text-white" : "border-line bg-white text-muted hover:text-ink")}>{x}</button>;
      })}
    </div>
  );
}

function EstimatingForm({ d, set, ro, o }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#faf7f4] p-3 text-sm">
        <div><div className="text-[11px] uppercase text-muted">Salesforce value</div><div className="font-semibold text-ink">{fmtMoney(o.value)}</div></div>
        <div><div className="text-[11px] uppercase text-muted">Validated value</div><div className="font-semibold text-ink">{d.validatedM ? fmtMoney(d.validatedM * 1e6) : "—"}</div></div>
      </div>
      <Lbl label="Validated bid value ($M)" hint="becomes the value used for the gate and DOA"><input type="number" step="0.1" disabled={ro} className={inp} value={d.validatedM ?? ""} onChange={(e) => set({ validatedM: e.target.value })} /></Lbl>
      <Lbl label="Schedule of Values"><a href={`#/opportunity/${o.id}/sov`} className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"><Link2 size={14} /> Open the Schedule of Values</a></Lbl>
      <Lbl label="Estimating notes"><textarea rows={3} disabled={ro} className={cx(inp, "h-auto py-2")} value={d.notes || ""} onChange={(e) => set({ notes: e.target.value })} placeholder="Assumptions, exclusions, open points" /></Lbl>
    </div>
  );
}

function EngineeringForm({ d, set, ro, o }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-info-soft p-3 text-xs text-[#1d4a9c]"><Workflow size={14} className="mt-0.5 shrink-0" />Engineering runs its own workflow. This task hands over the scope and records what comes back.</div>
      <div className="text-[11px] font-bold uppercase tracking-wide text-muted">Hand-off to engineering</div>
      <Lbl label="Scope document link"><input disabled={ro} className={inp} value={d.scopeLink || ""} onChange={(e) => set({ scopeLink: e.target.value })} placeholder="SharePoint link to the scope / drawings" /></Lbl>
      <div className="grid grid-cols-2 gap-3">
        <Lbl label="Needed by"><input type="date" disabled={ro} className={inp} value={d.neededBy || o.bidDue} onChange={(e) => set({ neededBy: e.target.value })} /></Lbl>
        <Lbl label="GMP / cleanroom"><div><Seg disabled={ro} value={d.gmp || "No"} options={["Yes", "No"]} onChange={(v) => set({ gmp: v })} /></div></Lbl>
      </div>
      <Lbl label="Material / system preferences"><Chips disabled={ro} value={d.prefs} options={SYSTEM_PREFS} onChange={(v) => set({ prefs: v })} /></Lbl>
      <Lbl label="Notes to engineering"><textarea rows={2} disabled={ro} className={cx(inp, "h-auto py-2")} value={d.notes || ""} onChange={(e) => set({ notes: e.target.value })} /></Lbl>
      <div className="text-[11px] font-bold uppercase tracking-wide text-muted">Returned by engineering</div>
      <div className="grid grid-cols-2 gap-3">
        <Lbl label="Output type"><select disabled={ro} className={inp} value={d.outType || "Drawing"} onChange={(e) => set({ outType: e.target.value })}>{["Drawing", "Model", "Report", "Bill of materials"].map((x) => <option key={x}>{x}</option>)}</select></Lbl>
        <Lbl label="Output link / attachment"><input disabled={ro} className={inp} value={d.outLink || ""} onChange={(e) => set({ outLink: e.target.value })} placeholder="Link" /></Lbl>
      </div>
    </div>
  );
}

function FleetForm({ d, set, ro, o }) {
  return (
    <div className="space-y-4">
      <Lbl label="System preference"><Chips disabled={ro} value={d.prefs} options={SYSTEM_PREFS} onChange={(v) => set({ prefs: v })} /></Lbl>
      <Lbl label="Demand curve"><a href={`#/opportunity/${o.id}/sov`} className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"><Link2 size={14} /> Fleet curve by month in the Schedule of Values</a></Lbl>
      <Lbl label="Fleet position">
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {FLEET_POSITIONS.map((p) => (
            <button key={p.id} disabled={ro} onClick={() => set({ position: p.id })}
              className={cx("press rounded-xl border p-2.5 text-left transition", d.position === p.id ? "border-brand bg-brand-soft/60 ring-2 ring-brand/15" : "border-line bg-white")}>
              <div className="text-sm font-semibold text-ink">{p.label}</div><div className="text-[11px] text-muted">{p.hint}</div>
            </button>
          ))}
        </div>
      </Lbl>
      <Lbl label="Source location(s)"><input disabled={ro} className={inp} value={d.locations || ""} onChange={(e) => set({ locations: e.target.value })} placeholder="Yard / branch the fleet comes from" /></Lbl>
      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" disabled={ro} checked={!!d.softCommit} onChange={(e) => set({ softCommit: e.target.checked })} className="h-4 w-4 accent-[#7d292b]" /> Soft-commit this fleet to the bid</label>
    </div>
  );
}

function CreditForm({ d, set, ro, o }) {
  const lim = Number(d.limitM || 0) * 1e6;
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-info-soft p-3 text-xs text-[#1d4a9c]"><CreditCard size={14} className="mt-0.5 shrink-0" />Raises a request in the Credit App; the decision comes back here.</div>
      <Lbl label="Customer"><div><Seg disabled={ro} value={d.custType || "Existing"} options={["Existing", "New"]} onChange={(v) => set({ custType: v })} /></div></Lbl>
      <div className="grid grid-cols-2 gap-3">
        <Lbl label="Customer number"><input disabled={ro} className={inp} value={d.custNo || ""} onChange={(e) => set({ custNo: e.target.value })} placeholder={d.custType === "New" ? "Assigned by Credit" : "e.g. C-104882"} /></Lbl>
        <Lbl label="DUNS ID"><input disabled={ro} className={inp} value={d.duns || ""} onChange={(e) => set({ duns: e.target.value })} placeholder="9 digits" /></Lbl>
      </div>
      <Lbl label="Personal guarantee"><div><Seg disabled={ro} value={d.pg || "No"} options={["Yes", "No"]} onChange={(v) => set({ pg: v })} /></div></Lbl>
      <div className="grid grid-cols-2 gap-3">
        <Lbl label="Credit decision"><select disabled={ro} className={inp} value={d.decision || ""} onChange={(e) => set({ decision: e.target.value })}><option value="">Pending</option>{["Approved", "Approved with conditions", "Declined"].map((x) => <option key={x}>{x}</option>)}</select></Lbl>
        <Lbl label="Approved limit ($M)"><input type="number" step="0.1" disabled={ro} className={inp} value={d.limitM || ""} onChange={(e) => set({ limitM: e.target.value })} /></Lbl>
      </div>
      {d.limitM && <div className={cx("pop rounded-lg p-3 text-sm font-semibold", lim >= (o.validatedValue || o.value) ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}>
        Limit {fmtMoney(lim)} vs bid {fmtMoney(o.validatedValue || o.value)} – {lim >= (o.validatedValue || o.value) ? "covers the bid" : "below the bid amount"}
      </div>}
    </div>
  );
}

function LegalForm({ d, set, ro }) {
  const cl = d.checklist || {};
  const setItem = (k, patch) => set({ checklist: { ...cl, [k]: { ...(cl[k] || {}), ...patch } } });
  const done = LEGAL_CHECKLIST.filter(([, k]) => cl[k]?.v).length;
  return (
    <div className="space-y-4">
      <Lbl label="Contract (SharePoint)"><input disabled={ro} className={inp} value={d.link || ""} onChange={(e) => set({ link: e.target.value })} placeholder="Link to the contract on SharePoint" /></Lbl>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-ink">Clause & terms checklist <span className="ml-1 text-[11px] font-normal text-muted">{done}/{LEGAL_CHECKLIST.length} reviewed</span></span>
        {!ro && done < LEGAL_CHECKLIST.length && <button onClick={() => set({ checklist: Object.fromEntries(LEGAL_CHECKLIST.map(([, k]) => [k, cl[k]?.v ? cl[k] : { v: "Accept" }])) })} className="text-xs font-semibold text-brand hover:underline">Accept remaining</button>}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#efebe6]"><div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${(done / LEGAL_CHECKLIST.length) * 100}%` }} /></div>
      {["Clauses", "Terms"].map((g) => (
        <div key={g}>
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">{g}</div>
          <div className="divide-y divide-line rounded-xl border border-line">
            {LEGAL_CHECKLIST.filter(([gg]) => gg === g).map(([, k]) => (
              <div key={k} className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex-1 text-sm text-ink">{k}</span>
                  <Seg disabled={ro} value={cl[k]?.v} options={["Accept", "Exception", "N/A"]} onChange={(v) => setItem(k, { v })} />
                </div>
                {cl[k]?.v === "Exception" && <input disabled={ro} value={cl[k]?.c || ""} onChange={(e) => setItem(k, { c: e.target.value })} placeholder="Comment / proposed position" className={cx(inp, "pop border-gold/60")} />}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="grid grid-cols-2 gap-3">
        <Lbl label="Bonding required"><div><Seg disabled={ro} value={d.bond || "No"} options={["Yes", "No"]} onChange={(v) => set({ bond: v })} /></div></Lbl>
        {d.bond === "Yes" && <Lbl label="Bond type"><select disabled={ro} className={inp} value={d.bondType || "Performance"} onChange={(e) => set({ bondType: e.target.value })}>{["Bid", "Performance", "Payment", "Performance & payment"].map((x) => <option key={x}>{x}</option>)}</select></Lbl>}
      </div>
    </div>
  );
}

const FORMS = { estimating: EstimatingForm, engineering: EngineeringForm, fleet: FleetForm, credit: CreditForm, legal: LegalForm };
function canComplete(id, d) {
  if (id === "estimating") return Number(d.validatedM) > 0;
  if (id === "credit") return !!d.decision;
  if (id === "legal") return LEGAL_CHECKLIST.every(([, k]) => d.checklist?.[k]?.v);
  if (id === "fleet") return !!d.position;
  if (id === "engineering") return !!d.outLink;
  return true;
}
const COMPLETE_HINT = { estimating: "Enter the validated bid value", credit: "Record the credit decision", legal: "Review every checklist item", fleet: "Choose a fleet position", engineering: "Add the returned output link" };

function StreamPanel({ o, wsId, onClose }) {
  const { roleId, actions } = useStore();
  const w = WORKSTREAMS.find((x) => x.id === wsId);
  const s = o.r1.workstreams[wsId];
  const [d, setD] = useState(() => ({ ...(s.data || {}), ...(wsId === "estimating" && !s.data?.validatedM && o.validatedValue ? { validatedM: o.validatedValue / 1e6 } : {}) }));
  const ro = !["team", "commops"].includes(roleId) || s.status === "Complete" || o.stage !== "R1";
  const Form = FORMS[wsId];
  const Icon = ICONS[w.icon];
  const set = (p) => setD({ ...d, ...p });
  const save = (complete) => {
    actions.saveStream(o.id, wsId, wsId === "estimating" && d.validatedM ? { ...d, validatedValue: Number(d.validatedM) * 1e6 } : d, complete);
    if (complete) onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="backdrop-in absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="slidein relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand"><Icon size={19} /></div>
          <div className="flex-1"><div className="font-semibold text-ink">{w.label} task</div><div className="text-xs text-muted">{o.name} · {w.team}</div></div>
          <Badge tone={TONE[s.status]}>{s.status}</Badge>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-[#f4f0ec]" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 scrollbar-thin">
          {s.selectionNote && <div className="mb-4 rounded-lg bg-gold-soft p-3 text-xs text-[#7a4f0c]"><b>Added by the bid owner:</b> {s.selectionNote}</div>}
          <Form d={d} set={set} ro={ro} o={o} />
        </div>
        {!ro ? (
          <div className="flex items-center gap-2 border-t border-line px-5 py-3">
            {!canComplete(wsId, d) && <span className="text-xs text-muted">{COMPLETE_HINT[wsId]} to complete.</span>}
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => save(false)}>Save draft</Button>
            <Button variant="ok" disabled={!canComplete(wsId, d)} onClick={() => save(true)}><CheckCircle2 size={15} /> Complete</Button>
          </div>
        ) : <div className="border-t border-line px-5 py-3 text-xs text-muted">{s.status === "Complete" ? "Completed – read only." : "Read only. Switch to R1 Team or CommOps to work on this task."}</div>}
      </div>
    </div>
  );
}

function summary(wsId, d = {}, s) {
  if (s.status !== "Complete") return null;
  if (wsId === "estimating" && d.validatedM) return `Validated at ${fmtMoney(d.validatedM * 1e6)}`;
  if (wsId === "credit" && d.decision) return `${d.decision}${d.limitM ? ` · limit ${fmtMoney(d.limitM * 1e6)}` : ""}`;
  if (wsId === "fleet" && d.position) return `${FLEET_POSITIONS.find((p) => p.id === d.position)?.label}${d.softCommit ? " · soft-committed" : ""}`;
  if (wsId === "legal" && d.checklist) { const ex = Object.values(d.checklist).filter((x) => x.v === "Exception").length; return `${ex} exception(s)${d.bond === "Yes" ? ` · ${d.bondType || "Performance"} bond` : ""}`; }
  if (wsId === "engineering" && d.outLink) return `${d.outType || "Drawing"} returned`;
  return s.note;
}

export function R1Workstreams({ o }) {
  const { roleId, actions } = useStore();
  const [open, setOpen] = useState(null);
  const gr = gateReadiness(o);
  const canWork = ["team", "commops"].includes(roleId) && o.stage === "R1" && !o.closed;
  const notStarted = o.stage === "R0" || o.stage === "AD";
  if (notStarted) return <Card><div className="py-10 text-center text-sm text-muted">R1 opens when R0 reaches <b className="text-ink">Go</b>. The rulebook then pre-selects the teams for the bid owner to confirm.</div></Card>;
  if (o.stage === "R1" && !o.r1.teamsConfirmed && !o.closed) return <TeamSelection o={o} />;
  const doa = doaFor(o);
  const changed = o.validatedValue && Math.abs(o.validatedValue - o.value) > 1;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_330px]">
      <div>
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-info-soft px-4 py-3 text-sm text-[#1d4a9c]">
          <Zap size={16} /> Selected teams work in parallel. Open a task to record its output.
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {WORKSTREAMS.map((w, i) => {
            const s = o.r1.workstreams[w.id];
            const Icon = ICONS[w.icon];
            const sum = summary(w.id, s.data, s);
            const off = s.status === "Not required";
            return (
              <div key={w.id} style={{ animationDelay: `${i * 70}ms` }} className={cx("card lift rise flex flex-col p-4", s.status === "Complete" && "border-ok/40", off && "opacity-80")}>
                <div className="flex items-start gap-3">
                  <div className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", s.status === "Complete" ? "bg-ok-soft text-ok" : off ? "bg-[#efebe6] text-muted" : "bg-brand-soft text-brand")}><Icon size={19} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="font-semibold text-ink">{w.label}</span>{w.locked && <Lock size={11} className="text-muted" />}</div>
                    <div className="text-xs text-muted">{w.team}</div>
                  </div>
                  <Badge tone={TONE[s.status]}>{s.status}</Badge>
                </div>
                {!off && <div className="mt-3 flex items-center gap-2 text-xs text-muted"><Avatar name={s.owner} size={22} /> {s.owner} · due {fmtDate(s.due)}</div>}
                <div className="mt-2 rounded-lg bg-[#faf7f4] px-3 py-2 text-xs"><span className="text-muted">{sum ? "Result: " : "Output: "}</span><span className="font-medium text-ink">{sum || w.output}</span></div>
                {off && s.selectionNote && <div className="mt-2 text-[11px] text-muted">Removed: {s.selectionNote}</div>}
                {off && !s.selectionNote && <div className="mt-2 text-[11px] text-muted">No rule triggered it. Can still be requested at any time.</div>}
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  {off && canWork && <Button size="sm" variant="ghost" onClick={() => actions.setWorkstream(o.id, w.id, { status: "In progress" }, `${w.label} requested during R1`)}><Plus size={14} /> Request {w.label.toLowerCase()}</Button>}
                  {!off && <Button size="sm" variant={s.status === "Complete" || !canWork ? "ghost" : "primary"} onClick={() => setOpen(w.id)}>
                    {s.status === "Complete" || !canWork ? <><Eye size={14} /> View</> : <><Pencil size={14} /> Open task</>}
                  </Button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="space-y-3 xl:sticky xl:top-20 xl:self-start">
        <Card delay={4} title="R1 Gate readiness" sub="Approval to submit the bid">
          <div className="space-y-2">
            {gr.required.map((k) => {
              const w = WORKSTREAMS.find((x) => x.id === k);
              const ok = o.r1.workstreams[k].status === "Complete";
              return <div key={k} className="flex items-center gap-2 text-sm">{ok ? <CheckCircle2 size={16} className="text-ok" /> : <Circle size={16} className="text-line" />}<span className={ok ? "text-ink" : "text-muted"}>{w.label}</span></div>;
            })}
            <div className="flex items-center gap-2 text-sm"><CheckCircle2 size={16} className="text-ok" /><span className="text-ink">R1 form (Financial Summary, Cash Flow)</span></div>
          </div>
          {changed && <div className="mt-3 rounded-lg bg-gold-soft p-3 text-xs text-[#7a4f0c]"><b>Value changed since R0:</b> Salesforce {fmtMoney(o.value)} → validated {fmtMoney(o.validatedValue)}</div>}
          <div className="mt-3 rounded-lg bg-[#faf7f4] p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">DOA approvers (from the matrix)</div>
            <div className="mt-1 text-xs text-muted">{o.validatedValue ? "Validated" : "Salesforce"} value {fmtMoney(doa.basis)} · {o.contractType}</div>
            <div className="mt-2 flex flex-wrap gap-1">{doa.out.map((t) => <Badge key={t} tone={t.startsWith("Board") ? "bad" : t.startsWith("Legal") ? "gold" : "brand"}>{t}</Badge>)}</div>
            <div className="mt-2 text-[11px] text-muted">Names resolved from the organisation mapping.</div>
          </div>
          {o.stage === "R1" && roleId === "commops" && <Button className="mt-4 w-full" disabled={!gr.ready} onClick={() => actions.requestGate(o.id)}><Gavel size={15} /> Request R1 Gate</Button>}
          {o.stage === "R1" && !gr.ready && <p className="mt-2 text-center text-xs text-muted">Available once every selected team is complete.</p>}
          {o.stage === "R1G" && (roleId === "exec" ? <Button className="mt-4 w-full" variant="ok" onClick={() => actions.approveGate(o.id)}><CheckCircle2 size={15} /> Approve bid submission</Button>
            : <div className="mt-4 rounded-lg bg-warn-soft p-3 text-sm font-semibold text-warn">Waiting on DOA approvers. Switch to Leadership to approve.</div>)}
        </Card>
      </div>
      {open && createPortal(<StreamPanel key={open} o={o} wsId={open} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
}

const BP_FIELDS = [
  ["Scope summary for estimating", "What exactly is being bid – areas, systems, exclusions known so far", 3],
  ["Customer relationship & context", "History, decision makers, what matters to this customer", 2],
  ["Key dates", "Site walk, RFI deadline, bid due, expected award", 1],
  ["Submission format", "Portal, hard copy, pricing template, required forms", 1],
  ["Dependencies", "Partners, subcontractors, permits, customer inputs", 2],
  ["Pricing & proposal strategy", "Where we can win, differentiators, known price expectations", 2],
];

export function BidPlan({ o }) {
  const { actions, roleId } = useStore();
  const [plan, setPlan] = useState(o.r1.bidPlan || {});
  const editable = ["sales", "commops"].includes(roleId) && !o.closed;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
      <Card delay={5} title="Bid Plan – sales → estimating handover" sub="Optional guidance. Fill in what's known; it never blocks the R1 Gate."
        action={<Badge tone="muted">Optional</Badge>}>
        <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl bg-[#faf7f4] p-4 text-sm md:grid-cols-4">
          <div><div className="text-[11px] uppercase text-muted">R0 outcome</div><div className="font-semibold text-ink">{o.r0.outcome || "—"}</div></div>
          <div><div className="text-[11px] uppercase text-muted">R0 flagged</div><div className="font-semibold text-ink">{flaggedOf(o).length} answer(s)</div></div>
          <div><div className="text-[11px] uppercase text-muted">Win probability</div><div className="font-semibold text-ink">{o.winProb} (Salesforce)</div></div>
          <div><div className="text-[11px] uppercase text-muted">Competitors</div><div className="font-semibold text-ink">From Salesforce</div></div>
        </div>
        <div className="space-y-4">
          {BP_FIELDS.map(([label, hint, rows]) => (
            <label key={label} className="block">
              <span className="text-sm font-semibold text-ink">{label}</span>
              <span className="ml-2 text-xs text-muted">optional</span>
              <textarea rows={rows} disabled={!editable} value={plan[label] || ""} onChange={(e) => setPlan({ ...plan, [label]: e.target.value })} placeholder={hint}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" />
            </label>
          ))}
        </div>
        {editable && <div className="mt-4 flex justify-end"><Button onClick={() => actions.saveBidPlan(o.id, plan)}>Save Bid Plan</Button></div>}
      </Card>
      <div className="card h-fit p-4 text-sm text-muted">
        <div className="mb-2 flex items-center gap-2 font-semibold text-ink"><Info size={15} /> Why optional?</div>
        Agreed on design call 3: the Bid Plan is rarely completed today. It's kept as a handover guide from sales to estimating and can be switched to mandatory later if gaps appear.
      </div>
    </div>
  );
}

export function Clarifications({ o }) {
  const { roleId, actions } = useStore();
  const [inc, setInc] = useState(() => o.clar?.inc || Object.fromEntries(CLARIFICATIONS.map((c) => [c.id, c.rule === "mandatory" || (c.group === "Scaffold Rental" && o.serviceLines.includes("Scaffold")) || (c.group === "Insulation" && o.serviceLines.includes("Insulation")) || (c.group === "Escalation" && o.months > 12)])));
  const [own, setOwn] = useState(o.clar?.own || []);
  const [txt, setTxt] = useState("");
  const [file, setFile] = useState(o.clar?.file || null);
  const ro = !["sales", "commops", "team"].includes(roleId) || !!o.closed;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
      <Card delay={6} title="Clarifications recorded with the proposal" sub="The estimator writes clarifications into the proposal. Kissflow records what was sent – tick the standard terms that were included."
        action={<Badge tone="muted">Record only</Badge>}>
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line bg-[#faf7f4] p-3">
          <Paperclip size={16} className="text-muted" />
          <div className="flex-1 text-sm">{file ? <><b className="text-ink">{file}</b> <span className="text-muted">· as sent with the proposal</span></> : <span className="text-muted">Attach the clarifications that went out with the proposal</span>}</div>
          {!ro && <Button size="sm" variant="ghost" onClick={() => setFile(`${o.id}_Proposal_Clarifications.pdf`)}><Upload size={14} /> {file ? "Replace" : "Attach"}</Button>}
        </div>
        <div className="divide-y divide-line">
          {CLARIFICATIONS.map((c) => (
            <div key={c.id} className="flex items-start gap-3 py-3">
              <input type="checkbox" checked={!!inc[c.id]} disabled={ro || c.rule === "mandatory"} onChange={(e) => setInc({ ...inc, [c.id]: e.target.checked })} className="mt-1 h-4 w-4 accent-[#7d292b]" />
              <div className="flex-1">
                <div className="text-sm text-ink">{c.text}</div>
                <div className="mt-1 text-xs text-muted">{c.id} · {c.group}</div>
              </div>
              {c.rule === "mandatory" ? <Badge tone="brand"><Lock size={10} /> Mandatory</Badge> : <Badge tone="muted">Standard</Badge>}
            </div>
          ))}
          {own.map((t, i) => (
            <div key={i} className="pop flex items-start gap-3 py-3">
              <input type="checkbox" checked readOnly className="mt-1 h-4 w-4 accent-[#7d292b]" />
              <div className="flex-1 text-sm text-ink">{t}<div className="mt-1 text-xs text-muted">Added for this proposal</div></div>
              <Badge tone="info">Project-specific</Badge>
            </div>
          ))}
        </div>
        {!ro && (
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Add a clarification used in this proposal" className="h-9 min-w-[200px] flex-1 rounded-lg border border-line px-3 text-sm outline-none focus:border-gold" />
            <Button variant="ghost" disabled={!txt.trim()} onClick={() => { setOwn([...own, txt.trim()]); setTxt(""); }}><Plus size={14} /> Add</Button>
            <Button onClick={() => actions.saveRecord(o.id, "clar", { inc, own, file }, "Clarifications recorded")}>Save</Button>
          </div>
        )}
      </Card>
      <div className="card h-fit p-4 text-sm text-muted">
        <div className="mb-2 flex items-center gap-2 font-semibold text-ink"><Info size={15} /> Recorded, not generated</div>
        Clarifications are written into the proposal. Here they are recorded against the bid so they carry into contract review and handover. Mandatory library items can only be removed with DOA approval.
      </div>
    </div>
  );
}
