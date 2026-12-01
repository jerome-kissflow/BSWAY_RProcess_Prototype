import { Link } from "react-router-dom";
import { ShieldAlert, Gavel, ArrowRight, Inbox } from "lucide-react";
import { useStore, flaggedOf } from "../store";
import { APPROVER_MATRIX, fmtMoney, fmtDate } from "../data";
import { Badge, Button, Card, PageHeader, Avatar, Empty } from "../components/ui";

function Row({ o, kind }) {
  const ad = APPROVER_MATRIX.find((m) => m.area === o.region);
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-white p-4">
      <div className={kind === "ad" ? "grid h-10 w-10 place-items-center rounded-xl bg-gold-soft text-[#9a6510]" : "grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand"}>
        {kind === "ad" ? <ShieldAlert size={18} /> : <Gavel size={18} />}
      </div>
      <div className="min-w-[200px] flex-1">
        <div className="font-semibold text-ink">{o.name}</div>
        <div className="text-xs text-muted">{o.customer} · {o.region} · {fmtMoney(o.value)} · bid due {fmtDate(o.bidDue)}</div>
      </div>
      {kind === "ad" ? <Badge tone="warn">{flaggedOf(o).length} flagged answer(s)</Badge> : <Badge tone="brand">Approval to submit bid</Badge>}
      <div className="flex items-center gap-2 text-xs text-muted"><Avatar name={kind === "ad" ? ad.approver : "DOA Approvers"} size={24} />{kind === "ad" ? `${ad.approver} (${ad.level})` : "DOA approvers"}</div>
      <Link to={`/opportunity/${o.id}/${kind === "ad" ? "approval" : "r1"}`}><Button size="sm">Open <ArrowRight size={14} /></Button></Link>
    </div>
  );
}

export default function Approvals() {
  const { opps } = useStore();
  const ad = opps.filter((o) => o.stage === "AD" && !o.closed);
  const gate = opps.filter((o) => o.stage === "R1G" && !o.closed);
  return (
    <>
      <PageHeader title="Approvals" sub="R0 escalations for Area Directors and R1 Gate requests for DOA approvers" />
      <Card delay={4} title="R0 escalations" sub="Flagged Win / Execute / Profit answers – approve or reject each line">
        <div className="space-y-2">{ad.length ? ad.map((o) => <Row key={o.id} o={o} kind="ad" />) : <Empty icon={Inbox} title="No escalations waiting" />}</div>
      </Card>
      <Card delay={5} className="mt-4" title="R1 Gate – approval to submit bid" sub="Approvers derived from the DOA matrix">
        <div className="space-y-2">{gate.length ? gate.map((o) => <Row key={o.id} o={o} kind="gate" />) : <Empty icon={Inbox} title="No gate requests waiting" />}</div>
      </Card>
    </>
  );
}
