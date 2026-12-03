import { Fragment } from "react";
import { ArrowRight, Ban, CheckCircle2, ShieldAlert, Zap, Gavel, Cloud, ClipboardCheck, Handshake, Users } from "lucide-react";
import { STAGES, WORKSTREAMS, APPROVER_MATRIX } from "../data";
import { gateReadiness, flaggedOf } from "../store";
import { Badge, Card, PageHeader, cx } from "../components/ui";

function Node({ title, sub, tone = "base", icon: Icon, state }) {
  const tones = {
    base: "border-line bg-white", gate: "border-gold/60 bg-gold-soft", stop: "border-bad/40 bg-bad-soft", go: "border-ok/40 bg-ok-soft", info: "border-info/30 bg-info-soft",
  };
  return (
    <div className={cx("relative rounded-xl border p-3 text-center shadow-sm", tones[tone],
      state === "current" && "ring-4 ring-gold/40", state === "done" && "opacity-90", state === "todo" && "opacity-55")}>
      {state === "current" && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">YOU ARE HERE</span>}
      {state === "done" && <CheckCircle2 size={14} className="absolute right-2 top-2 text-ok" />}
      {Icon && <Icon size={16} className="mx-auto mb-1 text-brand" />}
      <div className="text-[13px] font-semibold text-ink">{title}</div>
      {sub && <div className="mt-0.5 text-[11px] leading-snug text-muted">{sub}</div>}
    </div>
  );
}
const Arrow = () => <ArrowRight className="mx-auto shrink-0 text-muted" size={18} />;

export function FlowDiagram({ o }) {
  const idx = o ? STAGES.findIndex((s) => s.id === o.stage) : -1;
  const st = (i) => (!o ? undefined : o.closed && i === idx ? "current" : i < idx ? "done" : i === idx ? "current" : "todo");
  const ad = o ? APPROVER_MATRIX.find((m) => m.area === o.region) : null;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <Node icon={Cloud} title="Salesforce opportunity" sub="Qualifies by value · data check must pass" tone="info" state={o ? "done" : undefined} />
        <Arrow />
        <Node icon={ClipboardCheck} title="R0 · Opportunity Evaluation" sub={o ? `${o.owner} · 16 Yes/No questions` : "Opportunity Owner · 16 Yes/No questions"} state={st(0)} />
        <Arrow />
        <div className="grid gap-2">
          <Node icon={Ban} title="Bid flagged → No-Go" tone="stop" />
          <Node icon={ShieldAlert} title={`Win / Execute / Profit flagged → ${ad ? ad.approver : "Area Director"}`} tone="gate" state={st(1)} />
          <Node icon={CheckCircle2} title="All clear → Go" tone="go" />
        </div>
      </div>
      <div className="rounded-xl border border-dashed border-line p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink"><Zap size={15} className="text-gold" /> R1 · rulebook selects the teams, confirmed by the bid owner, then all run in parallel</div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
          {WORKSTREAMS.map((w) => {
            const s = o?.r1.workstreams[w.id].status;
            return <Node key={w.id} title={w.label} sub={o ? s : w.output} tone={s === "Complete" ? "go" : "base"} state={o && idx >= 2 ? undefined : o ? "todo" : undefined} />;
          })}
        </div>
      </div>
      <div className="grid grid-cols-2 items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr]">
        {[
          [Gavel, "R1 Gate", "DOA matrix approval to submit", "gate", 3],
          [Cloud, "Bid submitted", "SF: Proposal issued – waits for Negotiation", "info", 4],
          [Handshake, "R2 · Approval to sign", "SF Negotiation · legal → risk → as-sold SoV → DOA", "gate", 5],
          [Users, "R3 · Handover to Ops", "SF Closed Won · kickoff, PM, J&E job number", "base", 6],
          [ClipboardCheck, "R4 · Ops Planning", "Plan tasks per team (MVP placeholder)", "base", 7],
          [Users, "R5 · Customer Kickoff", "Kickoff + alignment items (placeholder)", "base", 8],
        ].map(([Icon, t, sub, tone, i], k, arr) => (
          <Fragment key={t}>
            <Node icon={Icon} title={t} sub={sub} tone={tone} state={st(i)} />
            {k < arr.length - 1 && <Arrow />}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export function OppFlow({ o }) {
  const gr = gateReadiness(o);
  const next = o.closed ? `Closed – ${o.closed}` : o.stage === "R0" ? `${o.owner} to complete R0` : o.stage === "AD" ? `Area Director to decide on ${flaggedOf(o).length} flagged answer(s)`
    : o.stage === "R1" && !o.r1.teamsConfirmed ? "Bid owner to confirm the R1 teams" : o.stage === "R1" ? (gr.ready ? "CommOps to request the R1 Gate" : `${gr.required.length - gr.done.length} workstream(s) still open`) : o.stage === "R1G" ? "DOA approvers to approve bid submission" : o.stage === "SUB" ? "Waiting on the customer – R2 opens at Negotiation in Salesforce"
    : o.stage === "R2" ? (o.r2?.approval.requested ? "DOA approvers to approve signing" : !o.r2?.legal.done ? "Legal to review the negotiated contract" : !o.r2.risk.done ? "P&L owner to accept the risks" : !o.r2.sov.done ? "Bid owner to conform the as-sold SoV" : "Request approval to sign")
    : o.stage === "R3" ? "CommOps to complete the handover – kickoff, PM, J&E job number" : o.stage === "R4" ? "Teams to complete their operational plans" : o.stage === "R5" ? "PM to record the client kickoff" : "Next stage owner";
  return (
    <Card delay={4} title="Workflow" sub="Where this opportunity is, and who acts next" action={<Badge tone="gold">Next: {next}</Badge>}>
      <FlowDiagram o={o} />
    </Card>
  );
}

export default function ProcessMap() {
  return (
    <>
      <PageHeader title="Process map" sub="How every R-Process moves from Salesforce to customer kickoff" />
      <Card><FlowDiagram /></Card>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {[
          ["Stage gates block", "You can't request the next gate until the required answers, outputs and sign-offs are complete."],
          ["Parallel, not sequential", "After R0 Go, every R1 team starts at once – built for bids due within days."],
          ["Every decision on record", "Audit trail and one unique ID trace each opportunity from R0 through R5."],
        ].map(([t, s]) => <Card delay={5} key={t} title={t}><p className="text-sm text-muted">{s}</p></Card>)}
      </div>
    </>
  );
}
