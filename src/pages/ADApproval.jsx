import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, X, ShieldCheck, Lock, UserCheck } from "lucide-react";
import { useStore, flaggedOf } from "../store";
import { APPROVER_MATRIX, R0_SECTIONS } from "../data";
import { Badge, Button, Card, Avatar, cx } from "../components/ui";

export default function ADApproval({ o }) {
  const { roleId, role, actions } = useStore();
  const nav = useNavigate();
  const flagged = flaggedOf(o);
  const matrix = APPROVER_MATRIX.find((m) => m.area === o.region);
  const [dec, setDec] = useState({});
  const editable = o.stage === "AD" && !o.ad && !o.closed && roleId === "ad";
  const done = o.ad;
  const set = (qid, patch) => setDec((d) => ({ ...d, [qid]: { ...(d[qid] || {}), ...patch } }));
  const complete = flagged.every((q) => dec[q.id]?.d && dec[q.id]?.c?.trim());
  const sectionOf = (q) => R0_SECTIONS.find((s) => s.questions.some((x) => x.id === q.id));

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {!editable && !done && (
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">
            <Lock size={15} /> Only the Area Director ({matrix?.approver}) or their delegate can decide. Switch role to <b className="text-ink">Area Director</b> to try it.
          </div>
        )}
        {flagged.map((q) => {
          const a = o.r0.answers[q.id];
          const d = done ? o.ad.decisions[q.id] : dec[q.id];
          return (
            <div key={q.id} className="card p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-[220px] flex-1">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted">{sectionOf(q)?.title}</div>
                  <div className="mt-1 font-semibold text-ink">{q.text}</div>
                  <div className="mt-2 flex items-start gap-2 rounded-lg bg-[#fffaf0] p-3 text-sm">
                    <Badge tone="gold">Answered {a.v}</Badge>
                    <span className="text-ink">{a.c}</span>
                  </div>
                  <div className="mt-1 text-xs text-muted">— {o.owner}, Opportunity Owner</div>
                </div>
                <div className="flex gap-2">
                  {["Approve", "Reject"].map((v) => (
                    <button key={v} disabled={!editable} onClick={() => set(q.id, { d: v })}
                      className={cx("flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition",
                        d?.d === v ? (v === "Approve" ? "border-ok bg-ok text-white" : "border-bad bg-bad text-white") : "border-line bg-white text-muted hover:text-ink",
                        !editable && "cursor-default")}>
                      {v === "Approve" ? <Check size={15} /> : <X size={15} />}{v}
                    </button>
                  ))}
                </div>
              </div>
              {(editable || d?.c) && (
                <textarea value={d?.c || ""} disabled={!editable} onChange={(e) => set(q.id, { c: e.target.value })} rows={2}
                  placeholder="Required: your rationale, e.g. how the risk will be mitigated"
                  className="mt-3 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" />
              )}
            </div>
          );
        })}
      </div>
      <div className="xl:sticky xl:top-20 xl:self-start space-y-3">
        <Card title="Decision">
          <div className="flex items-center gap-3">
            <Avatar name={matrix?.approver || "AD"} size={36} />
            <div><div className="font-semibold text-ink">{matrix?.approver}</div><div className="text-xs text-muted">{matrix?.level} · {o.region}</div></div>
          </div>
          <div className="mt-2 text-xs text-muted">Delegate if out of office: <b className="text-ink">{matrix?.delegate}</b></div>
          <div className="mt-4 space-y-1.5 text-sm text-muted">
            <p>• Approve each line you accept, with your mitigation.</p>
            <p>• <b className="text-bad">Any rejection</b> closes the opportunity as No-Go. No rework loop.</p>
            <p>• All approved → Go to R1.</p>
          </div>
          {editable && (
            <Button className="mt-4 w-full" disabled={!complete} onClick={() => { actions.adDecide(o.id, dec); nav(`/opportunity/${o.id}/overview`); }}>
              <ShieldCheck size={15} /> Submit decision
            </Button>
          )}
          {done && (
            <div className={cx("mt-4 flex items-center gap-2 rounded-lg p-3 text-sm font-semibold", o.ad.result === "Go" ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
              <UserCheck size={16} /> {o.ad.result === "Go" ? "Cleared" : "Rejected"} by {o.ad.by} on {o.ad.at}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
