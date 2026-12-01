import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Play } from "lucide-react";
import { useStore } from "../store";
import { WORKSTREAMS, fmtDate, daysFrom } from "../data";
import { Badge, Button, PageHeader, Avatar, cx } from "../components/ui";

const TONE = { Complete: "ok", "In progress": "gold", Waiting: "warn", "Not started": "muted" };

export default function MyTasks() {
  const { opps, actions } = useStore();
  const [team, setTeam] = useState("all");
  const tasks = opps.filter((o) => o.stage === "R1" && !o.closed)
    .flatMap((o) => WORKSTREAMS.map((w) => ({ o, w, s: o.r1.workstreams[w.id] })))
    .filter((t) => !["Complete", "Not required"].includes(t.s.status) && (team === "all" || t.w.id === team))
    .sort((a, b) => a.s.due.localeCompare(b.s.due));
  return (
    <>
      <PageHeader title="R1 tasks" sub="Open workstream tasks across all bids in R1" />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {[{ id: "all", label: "All teams" }, ...WORKSTREAMS.map((w) => ({ id: w.id, label: w.label.split(" (")[0] }))].map((c) => (
          <button key={c.id} onClick={() => setTeam(c.id)} className={cx("rounded-full border px-3 py-1.5 text-xs font-semibold", team === c.id ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink")}>{c.label}</button>
        ))}
      </div>
      <div className="card overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-[#faf7f4] text-left text-[11px] uppercase tracking-wide text-muted">
            <tr>{["Workstream", "Opportunity", "Owner", "Due", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {tasks.map(({ o, w, s }) => {
              const d = daysFrom(s.due);
              return (
                <tr key={o.id + w.id} className="border-t border-line hover:bg-[#fffaf2]">
                  <td className="px-4 py-3"><div className="font-semibold text-ink">{w.label}</div><div className="text-xs text-muted">Output: {w.output}</div></td>
                  <td className="px-4 py-3"><Link to={`/opportunity/${o.id}/r1`} className="font-medium text-ink hover:text-brand">{o.name}</Link><div className="text-xs text-muted">{o.id}</div></td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><Avatar name={s.owner} size={24} />{s.owner}</div></td>
                  <td className="px-4 py-3"><span className={d <= 3 ? "font-semibold text-bad" : "text-ink"}>{fmtDate(s.due)}</span></td>
                  <td className="px-4 py-3"><Badge tone={TONE[s.status]}>{s.status}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    {s.status === "Not started"
                      ? <Button size="sm" variant="ghost" onClick={() => actions.setWorkstream(o.id, w.id, { status: "In progress" }, `${w.label} started`)}><Play size={13} /> Start</Button>
                      : <Button size="sm" variant="ok" onClick={() => actions.setWorkstream(o.id, w.id, { status: "Complete", note: w.output }, `${w.label} completed – output attached`)}><CheckCircle2 size={13} /> Complete</Button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tasks.length === 0 && <div className="py-12 text-center text-sm text-muted">No open tasks. 🎉</div>}
      </div>
    </>
  );
}
