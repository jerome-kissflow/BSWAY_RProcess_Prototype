import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FilePlus2, Info, RefreshCw, Handshake, ArrowRight } from "lucide-react";
import { useStore } from "../store";
import { APPROVER_MATRIX } from "../data";
import { Card, PageHeader, Button, cx } from "../components/ui";

const TYPES = [
  { id: "Pricing exercise", icon: RefreshCw, text: "Re-price an existing contract (e.g. annual rate update)" },
  { id: "Client reopened contract", icon: Handshake, text: "The client has reopened the contract for renegotiation" },
];
const LINES = ["Scaffold", "Insulation", "Coatings", "Motorized Access", "Fireproofing", "Refractory"];

const L = ({ label, children }) => <label className="block"><span className="text-sm font-semibold text-ink">{label}</span>{children}</label>;

export default function NewBid() {
  const { actions } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ entryType: TYPES[0].id, contractType: "T&M", region: APPROVER_MATRIX[0].area, serviceLines: ["Scaffold"] });
  const set = (k, v) => setF({ ...f, [k]: v });
  const ok = f.name && f.customer && f.value && f.bidDue && f.startDate && f.branch && f.serviceLines.length;
  const inp = "mt-1 h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20";
  return (
    <>
      <PageHeader title="New R-Process" sub="For contract updates and renegotiations that don't start as a new Salesforce opportunity" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        <Card title="Why is this being raised?">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {TYPES.map((t) => {
              const I = t.icon;
              return (
                <button key={t.id} onClick={() => set("entryType", t.id)}
                  className={cx("press lift flex items-start gap-3 rounded-xl border p-4 text-left transition", f.entryType === t.id ? "border-brand bg-brand-soft/60 ring-2 ring-brand/15" : "border-line bg-white")}>
                  <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", f.entryType === t.id ? "bg-brand text-white" : "bg-[#f4f0ec] text-muted")}><I size={18} /></span>
                  <span><span className="block font-semibold text-ink">{t.id}</span><span className="text-xs text-muted">{t.text}</span></span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <L label="Opportunity name"><input className={inp} value={f.name || ""} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Refinery Maintenance – 2027 rates" /></L>
            <L label="Customer"><input className={inp} value={f.customer || ""} onChange={(e) => set("customer", e.target.value)} placeholder="Customer name" /></L>
            <L label="Area"><select className={inp} value={f.region} onChange={(e) => set("region", e.target.value)}>{APPROVER_MATRIX.map((a) => <option key={a.area}>{a.area}</option>)}</select></L>
            <L label="Branch"><input className={inp} value={f.branch || ""} onChange={(e) => set("branch", e.target.value)} placeholder="Branch" /></L>
            <L label="Estimated value ($M)"><input type="number" min="0" step="0.1" className={inp} value={f.value || ""} onChange={(e) => set("value", e.target.value)} placeholder="0.0" /></L>
            <L label="Contract type"><select className={inp} value={f.contractType} onChange={(e) => set("contractType", e.target.value)}>{["T&M", "Lump Sum", "Unit Rate", "Cost Plus"].map((x) => <option key={x}>{x}</option>)}</select></L>
            <L label="Start date"><input type="date" className={inp} value={f.startDate || ""} onChange={(e) => set("startDate", e.target.value)} /></L>
            <L label="Bid due"><input type="date" className={inp} value={f.bidDue || ""} onChange={(e) => set("bidDue", e.target.value)} /></L>
          </div>
          <div className="mt-4">
            <span className="text-sm font-semibold text-ink">Service lines</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {LINES.map((l) => {
                const on = f.serviceLines.includes(l);
                return <button key={l} onClick={() => set("serviceLines", on ? f.serviceLines.filter((x) => x !== l) : [...f.serviceLines, l])}
                  className={cx("press rounded-full border px-3 py-1.5 text-xs font-semibold transition", on ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink")}>{l}</button>;
              })}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button disabled={!ok} onClick={() => { const id = actions.createManual(f); nav(`/opportunity/${id}/r0`); }}>
              <FilePlus2 size={15} /> Create and start R0 <ArrowRight size={14} />
            </Button>
          </div>
        </Card>
        <div className="card h-fit p-4 text-sm text-muted">
          <div className="mb-2 flex items-center gap-2 font-semibold text-ink"><Info size={15} /> Same process, different start</div>
          A manually raised record uses the same fields and follows the same R0 → R1 path as one created from Salesforce. Its <b className="text-ink">source</b> is recorded as <b className="text-ink">Manual</b> so it can be reported on separately.
        </div>
      </div>
    </>
  );
}
