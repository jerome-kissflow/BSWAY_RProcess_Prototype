import { useState } from "react";
import { Plus, Trash2, ShieldAlert, ClipboardList, Info } from "lucide-react";
import { useStore, flaggedOf } from "../store";
import { RISK_CATEGORIES, DOR_ITEMS } from "../data";
import { Badge, Button, Card, cx } from "../components/ui";

const RISKS = {
  Operational: ["Labor availability", "Site access constraints", "Schedule compression", "Productivity below estimate"],
  Legal: ["Liquidated damages", "Uncapped liability", "Onerous indemnity", "Pay-if-paid terms"],
  Financial: ["Customer credit", "Escalation not covered", "Extended payment terms", "Retention held"],
  "Environmental / EHS": ["Working at height", "Confined space", "Hazardous materials", "Weather exposure"],
  Commercial: ["Price pressure from competitor", "Scope growth not recoverable", "Fleet availability"],
};
const TEAMS = ["Estimating", "Engineering", "Fleet", "Credit", "Legal", "Operations", "Sales"];
const score = (r) => r.l * r.c;
const sTone = (n) => (n >= 15 ? "bad" : n >= 8 ? "warn" : "ok");
const sLabel = (n) => (n >= 15 ? "High" : n >= 8 ? "Medium" : "Low");
const sel = "h-8 rounded-md border border-line bg-white px-2 text-sm disabled:bg-[#faf7f4]";

function seedRisks(o) {
  const out = [];
  flaggedOf(o).forEach((q, i) => {
    const cat = q.section === "profit" ? "Financial" : q.section === "exec" ? "Operational" : "Commercial";
    out.push({ id: i + 1, cat, risk: RISKS[cat][i % RISKS[cat].length], l: 3, c: 3 + (i % 2), team: cat === "Financial" ? "Credit" : "Operations", mitigation: o.r0.answers[q.id]?.c || "" });
  });
  if (o.contractType === "Lump Sum") out.push({ id: 99, cat: "Legal", risk: "Liquidated damages", l: 2, c: 5, team: "Legal", mitigation: "Cap LDs at 5% of contract value" });
  return out;
}

export function RiskRegister({ o }) {
  const { roleId, actions } = useStore();
  const [rows, setRows] = useState(() => o.risks || seedRisks(o));
  const ro = !["team", "commops", "sales"].includes(roleId) || !!o.closed;
  const up = (id, p) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const add = () => setRows([...rows, { id: Date.now(), cat: "Operational", risk: RISKS.Operational[0], l: 2, c: 2, team: "Operations", mitigation: "" }]);
  const high = rows.filter((r) => score(r) >= 15).length;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
      <Card title="Risk register" sub="Each risk: category, likelihood × consequence, and the team that owns the mitigation"
        action={!ro && <Button size="sm" onClick={add}><Plus size={14} /> Add risk</Button>}>
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wide text-muted">
              <tr>{["Category", "Risk", "Likelihood", "Consequence", "Score", "Owner team", "Mitigation", ""].map((h) => <th key={h} className="pb-3 pr-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="rise border-t border-line">
                  <td className="py-2 pr-2"><select disabled={ro} className={sel} value={r.cat} onChange={(e) => up(r.id, { cat: e.target.value, risk: RISKS[e.target.value][0] })}>{RISK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></td>
                  <td className="py-2 pr-2"><select disabled={ro} className={sel} value={r.risk} onChange={(e) => up(r.id, { risk: e.target.value })}>{RISKS[r.cat].map((c) => <option key={c}>{c}</option>)}</select></td>
                  {["l", "c"].map((k) => <td key={k} className="py-2 pr-2"><select disabled={ro} className={sel} value={r[k]} onChange={(e) => up(r.id, { [k]: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></td>)}
                  <td className="py-2 pr-2"><Badge tone={sTone(score(r))}>{score(r)} · {sLabel(score(r))}</Badge></td>
                  <td className="py-2 pr-2"><select disabled={ro} className={sel} value={r.team} onChange={(e) => up(r.id, { team: e.target.value })}>{TEAMS.map((c) => <option key={c}>{c}</option>)}</select></td>
                  <td className="py-2 pr-2"><input disabled={ro} className={cx(sel, "w-56")} value={r.mitigation} onChange={(e) => up(r.id, { mitigation: e.target.value })} placeholder="Mitigation" /></td>
                  <td className="py-2 text-right">{!ro && <button onClick={() => setRows(rows.filter((x) => x.id !== r.id))} className="rounded p-1 text-muted hover:bg-bad-soft hover:text-bad" aria-label="Remove risk"><Trash2 size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="py-8 text-center text-sm text-muted">No risks recorded yet.</div>}
        </div>
        {!ro && <div className="mt-4 flex justify-end"><Button onClick={() => actions.saveRecord(o.id, "risks", rows, "Risk register saved")}>Save risk register</Button></div>}
      </Card>
      <div className="space-y-3">
        <Card title="Heat map" sub="Likelihood × consequence">
          <div className="grid grid-cols-5 gap-1">
            {[5, 4, 3, 2, 1].flatMap((l) => [1, 2, 3, 4, 5].map((c) => {
              const n = rows.filter((r) => r.l === l && r.c === c).length;
              const t = sTone(l * c);
              return <div key={`${l}${c}`} className={cx("grid aspect-square place-items-center rounded-md text-xs font-bold transition", t === "bad" ? "bg-bad-soft text-bad" : t === "warn" ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok", n && "ring-2 ring-ink/70")}>{n || ""}</div>;
            }))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted"><span>↑ Likelihood</span><span>Consequence →</span></div>
        </Card>
        <div className="card p-4 text-sm"><div className="flex items-center gap-2 font-semibold text-ink"><ShieldAlert size={15} className="text-bad" /> {high} high risk(s)</div><p className="mt-1 text-xs text-muted">Risks flagged in R0 are carried in as a starting point.</p></div>
      </div>
    </div>
  );
}

export function DivisionOfResponsibility({ o }) {
  const { roleId, actions } = useStore();
  const [m, setM] = useState(() => o.dor || {});
  const ro = !["team", "commops", "sales"].includes(roleId) || !!o.closed;
  const groups = [...new Set(DOR_ITEMS.map(([g]) => g))];
  const done = DOR_ITEMS.filter(([, k]) => m[k]).length;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
      <Card title="Division of responsibility" sub="Who provides each item on site – BrandSafway or the client"
        action={<Badge tone={done === DOR_ITEMS.length ? "ok" : "muted"}>{done}/{DOR_ITEMS.length} set</Badge>}>
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g}>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">{g}</div>
              <div className="divide-y divide-line rounded-xl border border-line">
                {DOR_ITEMS.filter(([gg]) => gg === g).map(([, k]) => (
                  <div key={k} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <span className="flex-1 text-sm text-ink">{k}</span>
                    <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
                      {["BSW", "Client", "N/A"].map((x) => (
                        <button key={x} disabled={ro} onClick={() => setM({ ...m, [k]: x })}
                          className={cx("rounded-md px-3 py-1 text-xs font-semibold transition", m[k] === x ? (x === "BSW" ? "bg-brand text-white" : x === "Client" ? "bg-gold text-ink" : "bg-ink text-white") : "text-muted hover:text-ink")}>{x}</button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {!ro && <div className="mt-4 flex justify-end"><Button onClick={() => actions.saveRecord(o.id, "dor", m, "Division of responsibility saved")}>Save</Button></div>}
      </Card>
      <div className="card h-fit p-4 text-sm text-muted">
        <div className="mb-2 flex items-center gap-2 font-semibold text-ink"><ClipboardList size={15} /> Summary</div>
        {["BSW", "Client", "N/A"].map((x) => <div key={x} className="flex justify-between py-1"><span>{x === "BSW" ? "BrandSafway" : x}</span><b className="text-ink">{Object.values(m).filter((v) => v === x).length}</b></div>)}
        <p className="mt-2 flex gap-1.5 text-xs"><Info size={13} className="mt-0.5 shrink-0" />Items marked BrandSafway feed the cost build-up.</p>
      </div>
    </div>
  );
}
