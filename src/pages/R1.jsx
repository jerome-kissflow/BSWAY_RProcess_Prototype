import { useState } from "react";
import { Calculator, DraftingCompass, Truck, CreditCard, Scale, ShieldCheck, CheckCircle2, Circle, Paperclip, Play, Zap, Gavel, Sparkles, Lock, Info } from "lucide-react";
import { useStore, gateReadiness, flaggedOf } from "../store";
import { WORKSTREAMS, CLARIFICATIONS, fmtDate, fmtMoney } from "../data";
import { Badge, Button, Card, Avatar, cx } from "../components/ui";

const ICONS = { Calculator, DraftingCompass, Truck, CreditCard, Scale, ShieldCheck };
const TONE = { Complete: "ok", "In progress": "gold", Waiting: "warn", "Not started": "muted", "Not required": "muted" };

function doaTiers(value) {
  if (value >= 5e6) return ["T1 – Corporate CFO"];
  if (value >= 1e6) return ["T1 – Division President", "T2 – Division CFO"];
  if (value >= 2.5e5) return ["T2 – Regional VP/GM", "T3 – Global Director of Credit"];
  return ["T3/T4 – Area/Branch Manager"];
}

export function R1Workstreams({ o }) {
  const { roleId, actions } = useStore();
  const gr = gateReadiness(o);
  const canWork = ["team", "commops"].includes(roleId) && o.stage === "R1" && !o.closed;
  const notStarted = o.stage === "R0" || o.stage === "AD";
  if (notStarted) return <Card><div className="py-10 text-center text-sm text-muted">R1 starts automatically when R0 reaches <b className="text-ink">Go</b>. Every workstream below then launches in parallel.</div></Card>;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_330px]">
      <div>
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-info-soft px-4 py-3 text-sm text-[#1d4a9c]">
          <Zap size={16} /> All workstreams launched together on R0 Go – teams work in parallel in their own tools and record their output here.
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {WORKSTREAMS.map((w) => {
            const s = o.r1.workstreams[w.id];
            const Icon = ICONS[w.icon];
            return (
              <div key={w.id} style={{ animationDelay: `${WORKSTREAMS.indexOf(w) * 70}ms` }} className={cx("card lift rise flex flex-col p-4", s.status === "Complete" && "border-ok/40")}>
                <div className="flex items-start gap-3">
                  <div className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", s.status === "Complete" ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand")}><Icon size={19} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="font-semibold text-ink">{w.label}</span></div>
                    <div className="text-xs text-muted">{w.team}</div>
                  </div>
                  <Badge tone={TONE[s.status]}>{s.status}</Badge>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-muted"><Avatar name={s.owner} size={22} /> {s.owner} · due {fmtDate(s.due)}</div>
                <div className="mt-2 rounded-lg bg-[#faf7f4] px-3 py-2 text-xs"><span className="text-muted">Output: </span><span className="font-medium text-ink">{s.status === "Complete" ? s.note || w.output : w.output}</span></div>
                {w.id === "fleet" && <div className="mt-2 text-[11px] text-muted">Responsible with Engineering – the design must fit available fleet.</div>}
                {w.id === "engineering" && s.status === "Not required" && <div className="mt-2 text-[11px] text-muted">Can be triggered any time – from Salesforce, R0, or by Estimating.</div>}
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  {canWork && s.status === "Not required" && <Button size="sm" variant="ghost" onClick={() => actions.setWorkstream(o.id, w.id, { status: "In progress" }, "Engineering requested by Estimating")}><DraftingCompass size={14} /> Request engineering</Button>}
                  {canWork && s.status === "Not started" && <Button size="sm" variant="ghost" onClick={() => actions.setWorkstream(o.id, w.id, { status: "In progress" }, `${w.label} started`)}><Play size={14} /> Start</Button>}
                  {canWork && ["In progress", "Waiting"].includes(s.status) && <>
                    <Button size="sm" variant="ok" onClick={() => actions.setWorkstream(o.id, w.id, { status: "Complete", note: w.output }, `${w.label} completed – output attached`)}><CheckCircle2 size={14} /> Complete</Button>
                    <Button size="sm" variant="ghost"><Paperclip size={14} /> Attach</Button>
                  </>}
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
          <div className="mt-4 rounded-lg bg-[#faf7f4] p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">DOA approvers (derived)</div>
            <div className="mt-1 text-xs text-muted">Bid value {fmtMoney(o.fin.revenue)} · existing customer · standard terms</div>
            <div className="mt-2 flex flex-wrap gap-1">{doaTiers(o.fin.revenue).map((t) => <Badge key={t} tone="brand">{t}</Badge>)}</div>
            {flaggedOf(o).some((q) => q.id === "q14") && <div className="mt-1"><Badge tone="gold">+ Legal (terms risk flagged)</Badge></div>}
          </div>
          {o.stage === "R1" && roleId === "commops" && <Button className="mt-4 w-full" disabled={!gr.ready} onClick={() => actions.requestGate(o.id)}><Gavel size={15} /> Request R1 Gate</Button>}
          {o.stage === "R1" && !gr.ready && <p className="mt-2 text-center text-xs text-muted">Available once every required workstream is complete.</p>}
          {o.stage === "R1G" && (roleId === "exec" ? <Button className="mt-4 w-full" variant="ok" onClick={() => actions.approveGate(o.id)}><CheckCircle2 size={15} /> Approve bid submission</Button>
            : <div className="mt-4 rounded-lg bg-warn-soft p-3 text-sm font-semibold text-warn">Waiting on DOA approvers. Switch to Leadership to approve.</div>)}
        </Card>
      </div>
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
  const [inc, setInc] = useState(() => Object.fromEntries(CLARIFICATIONS.map((c) => [c.id, c.rule === "mandatory" || (c.group === "Scaffold Rental" && o.serviceLines.includes("Scaffold")) || (c.group === "Insulation" && o.serviceLines.includes("Insulation")) || (c.group === "Escalation" && o.months > 12)])));
  return (
    <Card delay={6} title="Clarifications" sub={`Suggested from the opportunity: ${o.contractType} · ${o.serviceLines.join(", ")} · ${o.months} months`}
      action={<Badge tone="gold"><Sparkles size={11} /> Auto-suggested</Badge>}>
      <div className="divide-y divide-line">
        {CLARIFICATIONS.map((c) => (
          <div key={c.id} className="flex items-start gap-3 py-3">
            <input type="checkbox" checked={!!inc[c.id]} disabled={c.rule === "mandatory"} onChange={(e) => setInc({ ...inc, [c.id]: e.target.checked })} className="mt-1 h-4 w-4 accent-[#7d292b]" />
            <div className="flex-1">
              <div className="text-sm text-ink">{c.text}</div>
              <div className="mt-1 flex gap-1.5 text-xs"><span className="text-muted">{c.id} · {c.group}</span></div>
            </div>
            {c.rule === "mandatory" ? <Badge tone="brand"><Lock size={10} /> Mandatory</Badge> : <Badge tone="muted">Suggested</Badge>}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Mandatory clarifications can only be removed with DOA approval. The library is maintained by CommOps.</p>
    </Card>
  );
}
