import { useState } from "react";
import { Pencil, Check } from "lucide-react";
import { APPROVER_MATRIX } from "../data";
import { Card, PageHeader, Avatar, Badge, Button } from "../components/ui";

export default function ApproverMatrix() {
  const [rows, setRows] = useState(APPROVER_MATRIX);
  const [edit, setEdit] = useState(null);
  return (
    <>
      <PageHeader title="Approver matrix" sub="Maintained by CommOps. Who approves R0 escalations in each area, and their delegate." />
      <Card>
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wide text-muted">
              <tr>{["Area", "Approver level", "Approver", "Delegate (out of office)", ""].map((h) => <th key={h} className="pb-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.area} className="border-t border-line">
                  <td className="py-3 font-semibold text-ink">{r.area}</td>
                  <td className="py-3"><Badge tone={r.level === "Area VP" ? "brand" : r.level === "Area Director" ? "gold" : "muted"}>{r.level}</Badge></td>
                  {["approver", "delegate"].map((k) => (
                    <td key={k} className="py-3">
                      {edit === i ? (
                        <input value={r[k]} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className="h-8 w-44 rounded-md border border-line px-2 text-sm" />
                      ) : <div className="flex items-center gap-2"><Avatar name={r[k]} size={24} />{r[k]}</div>}
                    </td>
                  ))}
                  <td className="py-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => setEdit(edit === i ? null : i)}>{edit === i ? <><Check size={13} /> Done</> : <><Pencil size={13} /> Edit</>}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-muted">The approver level differs by area (Area Manager, Area Director or Area VP), so CommOps maintains it here. DOA tiers for the R1 and R2 gates will be configured after the 1–2 December workshop.</p>
      </Card>
    </>
  );
}
