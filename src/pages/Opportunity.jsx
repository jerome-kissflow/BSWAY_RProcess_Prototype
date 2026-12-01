import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, Cloud, AlertOctagon, ExternalLink, Printer, History, FileText } from "lucide-react";
import { useStore, stageOf, dataCheck, flaggedOf, gateReadiness } from "../store";
import { fmtMoney, fmtDate, fmtPct, WORKSTREAMS, APPROVER_MATRIX, CLARIFICATIONS } from "../data";
import { Badge, Card, Field, StageTracker, Button, Avatar, cx } from "../components/ui";
import R0Form from "./R0Form";
import ADApproval from "./ADApproval";
import { R1Workstreams, BidPlan, Clarifications } from "./R1";
import { ScheduleOfValues, FinancialSummary } from "./Finance";
import { OppFlow } from "./ProcessMap";

function SalesforcePanel({ o }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card mb-4">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-5 py-3 text-left">
        <Cloud size={17} className="text-info" />
        <span className="text-sm font-semibold text-ink">Opportunity header</span>
        <span className="text-xs text-muted">from Salesforce · read-only</span>
        <span className="flex-1" />
        <span className="hidden text-xs text-muted md:inline">{o.customer} · {o.region} · {fmtMoney(o.value)} · {o.contractType}</span>
        <ChevronDown size={16} className={cx("text-muted transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line px-5 py-4 md:grid-cols-4 lg:grid-cols-6 fade-in">
          <Field label="Salesforce Opp #" value={o.oppNo} />
          <Field label="Salesforce ID (18)" value={<span className="font-mono text-xs">{o.sfId}</span>} />
          <Field label="Customer" value={o.customer} />
          <Field label="Region / Branch" value={`${o.region} · ${o.branch}`} />
          <Field label="Estimated value" value={fmtMoney(o.value)} />
          <Field label="Opportunity owner" value={o.owner} />
          <Field label="Contract type" value={o.contractType} />
          <Field label="Funding type" value={o.fundingType} />
          <Field label="Job type" value={o.jobType} />
          <Field label="Service lines" value={o.serviceLines.join(", ")} />
          <Field label="Win probability" value={o.winProb} />
          <Field label="Start date" value={fmtDate(o.startDate)} />
        </div>
      )}
    </div>
  );
}

function Overview({ o }) {
  const flagged = flaggedOf(o);
  const gr = gateReadiness(o);
  const ad = APPROVER_MATRIX.find((m) => m.area === o.region);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div className="space-y-4 xl:col-span-2">
        <Card delay={4} title="Gate summary" sub="What a reviewer needs at a glance" action={<Button size="sm" variant="ghost" onClick={() => window.print()}><Printer size={14} /> Print summary</Button>}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[#faf7f4] p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">R0 outcome</div>
              <div className="mt-1 text-lg font-bold text-ink">{o.r0.outcome || "Not submitted"}</div>
              <div className="text-xs text-muted">{flagged.length} flagged answer(s){o.ad ? ` · AD: ${o.ad.by}` : ""}</div>
            </div>
            <div className="rounded-xl bg-[#faf7f4] p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">R1 workstreams</div>
              <div className="mt-1 text-lg font-bold text-ink">{gr.done.length} / {gr.required.length} complete</div>
              <div className="text-xs text-muted">{gr.ready ? "Ready for the R1 Gate" : "Gate not ready yet"}</div>
            </div>
            <div className="rounded-xl bg-[#faf7f4] p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Bid economics</div>
              <div className="mt-1 text-lg font-bold text-ink">{fmtMoney(o.fin.revenue)} · {fmtPct(o.fin.cgpPct)} CGP</div>
              <div className="text-xs text-muted">EBITDA {fmtPct(o.fin.ebitdaPct)} · DSO {o.fin.dso} days</div>
            </div>
          </div>
          {flagged.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Key risks from R0</div>
              <ul className="space-y-1.5 text-sm">
                {flagged.map((q) => (
                  <li key={q.id} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    <span><b className="text-ink">{q.text}</b> <span className="text-muted">— {o.r0.answers[q.id].c}</span>
                      {o.ad?.decisions[q.id] && <span className="ml-1 text-ok">· AD: {o.ad.decisions[q.id].d}</span>}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Key clarifications</div>
            <div className="flex flex-wrap gap-1.5">{CLARIFICATIONS.filter((c) => c.rule === "mandatory").map((c) => <Badge key={c.id} tone="brand">{c.group}</Badge>)}</div>
          </div>
        </Card>
        <Card delay={5} title="Who's doing what" sub="R1 workstream owners">
          <div className="grid gap-2 sm:grid-cols-2">
            {WORKSTREAMS.map((w) => (
              <div key={w.id} className="flex items-center gap-3 rounded-lg border border-line p-2.5">
                <Avatar name={o.r1.workstreams[w.id].owner} size={30} />
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-ink">{w.label}</div><div className="truncate text-xs text-muted">{o.r1.workstreams[w.id].owner}</div></div>
                <Badge tone={{ Complete: "ok", "In progress": "gold", Waiting: "warn", "Not required": "muted" }[o.r1.workstreams[w.id].status] || "muted"}>{o.r1.workstreams[w.id].status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <Card delay={6} title="People">
          <div className="space-y-3 text-sm">
            {[["Opportunity owner", o.owner], ["Estimator", o.estimator], [`Area Director (${ad?.level || "AD"})`, ad?.approver], ["Delegate", ad?.delegate]].map(([k, v]) => (
              <div key={k} className="flex items-center gap-3"><Avatar name={v || "—"} size={30} /><div><div className="font-semibold text-ink">{v}</div><div className="text-xs text-muted">{k}</div></div></div>
            ))}
          </div>
        </Card>
        <Card delay={7} title="Audit trail" sub="Every action, who and when" action={<History size={16} className="text-muted" />}>
          <ol className="relative space-y-4 border-l border-line pl-4">
            {[...o.audit].reverse().map((a, i) => (
              <li key={i} className="text-sm">
                <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-gold" />
                <div className="font-medium text-ink">{a.what}</div>
                <div className="text-xs text-muted">{fmtDate(a.at)} · {a.who}</div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

export default function Opportunity() {
  const { id, tab: tabParam } = useParams();
  const nav = useNavigate();
  const { opps } = useStore();
  const o = opps.find((x) => x.id === id);
  if (!o) return <div className="py-20 text-center text-muted">Opportunity not found. <Link className="text-brand" to="/opportunities">Back to list</Link></div>;
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "r0", label: "R0 Evaluation" },
    ...(o.stage === "AD" || o.ad ? [{ id: "approval", label: "Area Director" }] : []),
    { id: "r1", label: "R1 Workstreams" },
    { id: "bidplan", label: "Bid Plan", tag: "Optional" },
    { id: "sov", label: "Schedule of Values", tag: "New" },
    { id: "financials", label: "Financials & Cash Flow" },
    { id: "clarifications", label: "Clarifications" },
    { id: "flow", label: "Workflow" },
  ];
  const tab = tabParam || (o.stage === "R0" && !o.r0.submitted ? "r0" : o.stage === "AD" ? "approval" : "overview");
  const issues = dataCheck(o);
  const s = stageOf(o);

  return (
    <>
      <button onClick={() => nav(-1)} className="mb-3 flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={15} /> Back</button>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-mono">{o.id}</span><span>·</span><span>SF #{o.oppNo}</span>
            <a href="#" onClick={(e) => e.preventDefault()} className="flex items-center gap-1 text-info">Open in Salesforce <ExternalLink size={11} /></a>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">{o.name}</h1>
          <div className="mt-1 text-sm text-muted">{o.customer} · {o.region} · <b className="text-ink">{fmtMoney(o.value)}</b> · bid due {fmtDate(o.bidDue)}</div>
        </div>
        <Badge tone={s.tone} className="px-3 py-1 text-xs">{s.label}</Badge>
      </div>

      {issues.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-bad/30 bg-bad-soft p-4">
          <AlertOctagon className="text-bad" size={20} />
          <div className="flex-1"><div className="font-semibold text-bad">Salesforce data check failed — the R-Process can't start</div>
            <div className="text-sm text-[#7a2a22]">{issues.join(" · ")}. Fix the opportunity in Salesforce; this record updates on the next sync.</div></div>
          <Button variant="danger" size="sm"><ExternalLink size={14} /> Fix in Salesforce</Button>
        </div>
      )}

      <div className="card mb-4 px-5 py-4"><StageTracker opp={o} /></div>
      <SalesforcePanel o={o} />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line scrollbar-thin no-print">
        {tabs.map((t) => (
          <Link key={t.id} to={`/opportunity/${o.id}/${t.id}`}
            className={cx("-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition",
              tab === t.id ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink")}>
            {t.label}{t.tag && <span className={cx("rounded px-1 py-px text-[9px] font-bold uppercase", t.tag === "New" ? "bg-gold text-ink" : "bg-[#f1eeea] text-muted")}>{t.tag}</span>}
          </Link>
        ))}
      </div>

      <div className="fade-in" key={tab}>
        {tab === "overview" && <Overview o={o} />}
        {tab === "r0" && <R0Form o={o} />}
        {tab === "approval" && <ADApproval o={o} />}
        {tab === "r1" && <R1Workstreams o={o} />}
        {tab === "bidplan" && <BidPlan o={o} />}
        {tab === "sov" && <ScheduleOfValues o={o} />}
        {tab === "financials" && <FinancialSummary o={o} />}
        {tab === "clarifications" && <Clarifications o={o} />}
        {tab === "flow" && <OppFlow o={o} />}
      </div>
    </>
  );
}
