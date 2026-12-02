import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import { useStore, stageOf, dataCheck } from "../store";
import { STAGES, fmtMoney, fmtDate, daysFrom } from "../data";
import { Badge, PageHeader, Avatar, Button, cx } from "../components/ui";

export default function Opportunities() {
  const { opps, roleId } = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("all");
  const [region, setRegion] = useState("all");
  const regions = [...new Set(opps.map((o) => o.region))];
  const chips = [{ id: "all", label: "All" }, ...STAGES.map((s) => ({ id: s.id, label: s.short })), { id: "closed", label: "Closed" }];

  const list = useMemo(() => opps.filter((o) =>
    (stage === "all" || (stage === "closed" ? o.closed : !o.closed && o.stage === stage)) &&
    (region === "all" || o.region === region) &&
    (!q || `${o.name} ${o.customer} ${o.id} ${o.oppNo}`.toLowerCase().includes(q.toLowerCase()))
  ), [opps, q, stage, region]);

  return (
    <>
      <PageHeader title="Opportunities" sub="Created automatically from qualifying Salesforce opportunities, or raised manually for contract updates">
        {["sales", "commops"].includes(roleId) && <Button onClick={() => nav("/new")}><Plus size={15} /> New R-Process</Button>}
      </PageHeader>
      <div className="card mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, customer, R-Process ID or Salesforce #"
            className="h-10 w-full rounded-lg border border-line bg-[#fcfbfa] pl-9 pr-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" />
        </div>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="h-10 rounded-lg border border-line bg-white px-3 text-sm">
          <option value="all">All regions</option>
          {regions.map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {chips.map((c) => {
          const n = c.id === "all" ? opps.length : c.id === "closed" ? opps.filter((o) => o.closed).length : opps.filter((o) => !o.closed && o.stage === c.id).length;
          return (
            <button key={c.id} onClick={() => setStage(c.id)}
              className={cx("rounded-full border px-3 py-1.5 text-xs font-semibold transition", stage === c.id ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink")}>
              {c.label} <span className="ml-1 opacity-60">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="card overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-[#faf7f4] text-left text-[11px] uppercase tracking-wide text-muted">
            <tr>
              {["Opportunity", "Customer", "Region", "Value", "Contract", "Owner", "Bid due", "Stage"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {list.map((o) => {
              const d = daysFrom(o.bidDue);
              const s = stageOf(o);
              return (
                <tr key={o.id} onClick={() => nav(`/opportunity/${o.id}`)} className="cursor-pointer border-t border-line hover:bg-[#fffaf2]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 font-semibold text-ink">{o.name}{dataCheck(o).length > 0 && <Badge tone="bad">Data check</Badge>}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted">{o.id} · {o.source === "Manual" ? <Badge tone="info">Manual · {o.entryType}</Badge> : <>SF #{o.oppNo}</>}</div>
                  </td>
                  <td className="px-4 py-3 text-ink">{o.customer}</td>
                  <td className="px-4 py-3 text-muted">{o.region}</td>
                  <td className="px-4 py-3 font-semibold text-ink">{fmtMoney(o.value)}</td>
                  <td className="px-4 py-3 text-muted">{o.contractType}</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><Avatar name={o.owner} size={24} /><span className="text-ink">{o.owner}</span></div></td>
                  <td className="px-4 py-3"><span className={cx("font-medium", !o.closed && d <= 5 ? "text-bad" : "text-ink")}>{fmtDate(o.bidDue)}</span></td>
                  <td className="px-4 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list.length === 0 && <div className="py-12 text-center text-sm text-muted">No opportunities match these filters.</div>}
      </div>
    </>
  );
}
