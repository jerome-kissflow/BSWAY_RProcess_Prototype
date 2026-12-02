import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquarePlus, AlertTriangle, Lock, CheckCircle2, Info, Send, Ban, ShieldAlert, Database } from "lucide-react";
import { useStore, dataCheck } from "../store";
import { R0_SECTIONS, ALL_QUESTIONS, APPROVER_MATRIX } from "../data";
import { Badge, Button, Card, cx } from "../components/ui";

function YesNo({ value, onChange, flag, disabled }) {
  return (
    <div className="flex shrink-0 gap-1.5" role="radiogroup">
      {["Yes", "No"].map((v) => {
        const sel = value === v;
        const bad = sel && v === flag;
        return (
          <button key={v} type="button" role="radio" aria-checked={sel} disabled={disabled} onClick={() => onChange(v)}
            className={cx("press h-9 w-16 rounded-lg border text-sm font-semibold transition-all duration-200",
              !sel && "border-line bg-white text-muted hover:border-ink/30 hover:text-ink",
              sel && !bad && "border-ok bg-ok text-white",
              bad && "border-gold bg-gold text-ink",
              disabled && "cursor-default")}>
            {v}
          </button>
        );
      })}
    </div>
  );
}

// After a clean answer, glide to the next unanswered question
function advance(fromId) {
  setTimeout(() => {
    const order = ALL_QUESTIONS.map((x) => x.id);
    const start = order.indexOf(fromId) + 1;
    for (const id of order.slice(start)) {
      const el = document.getElementById(`q-${id}`);
      if (el && !el.dataset.answered) { el.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    }
  }, 180);
}

function Question({ o, q, n, editable, rule }) {
  const { actions } = useStore();
  const a = o.r0.answers[q.id] || {};
  const flagged = a.v === q.flag;
  const [showComment, setShowComment] = useState(!!a.c);
  const needComment = flagged && !a.c?.trim();
  return (
    <div data-answered={a.v ? "1" : undefined} id={`q-${q.id}`} className={cx("scroll-mt-24 rounded-xl border p-4 transition-all duration-300", flagged ? "border-gold/60 bg-[#fffaf0] shadow-[0_0_0_3px_rgba(234,162,46,0.12)]" : a.v ? "border-ok/25 bg-white" : "border-line bg-white")}>
      <div className="flex flex-wrap items-start gap-4">
        <span className="mt-1.5 text-xs font-bold text-muted">{n}</span>
        <div className="min-w-[220px] flex-1">
          <div className="font-semibold text-ink">{q.text}</div>
          {q.help && <div className="mt-0.5 text-sm text-muted">{q.help}</div>}
          {flagged && (
            <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#9a6510]">
              {rule === "stop" ? <Ban size={13} /> : <ShieldAlert size={13} />}
              {rule === "stop" ? "This answer stops the opportunity (No-Go)" : "This answer needs Area Director approval"}
            </div>
          )}
        </div>
        <YesNo value={a.v} flag={q.flag} disabled={!editable} onChange={(v) => { actions.answer(o.id, q.id, { v }); if (v === q.flag) setShowComment(true); else advance(q.id); }} />
      </div>
      {(showComment || flagged) ? (
        <div className="mt-3 pl-6">
          <textarea value={a.c || ""} disabled={!editable} onChange={(e) => actions.answer(o.id, q.id, { c: e.target.value })} rows={2}
            placeholder={flagged ? "Required: explain the issue so the approver has something to work with" : "Optional comment"}
            className={cx("w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold/20",
              needComment && editable ? "border-bad/50 bg-white" : "border-line bg-white focus:border-gold")} />
          {needComment && editable && <div className="mt-1 text-xs font-medium text-bad">Comment required for this answer</div>}
        </div>
      ) : editable && (
        <button onClick={() => setShowComment(true)} className="mt-2 ml-6 flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand"><MessageSquarePlus size={13} /> Add comment</button>
      )}
    </div>
  );
}

export default function R0Form({ o }) {
  const { roleId, actions } = useStore();
  const nav = useNavigate();
  const issues = dataCheck(o);
  const editable = !o.r0.submitted && !o.closed && ["sales", "commops"].includes(roleId) && issues.length === 0;
  const answers = o.r0.answers;
  const answered = ALL_QUESTIONS.filter((q) => answers[q.id]?.v).length;
  const flagged = ALL_QUESTIONS.filter((q) => answers[q.id]?.v === q.flag);
  const missingComment = flagged.filter((q) => !answers[q.id]?.c?.trim());
  const stop = flagged.some((q) => q.rule === "stop");
  const ready = answered === ALL_QUESTIONS.length && missingComment.length === 0;
  const ad = APPROVER_MATRIX.find((m) => m.area === o.region);
  const preview = stop ? { tone: "bad", icon: Ban, text: "No-Go – the opportunity will close" }
    : flagged.length ? { tone: "warn", icon: ShieldAlert, text: `Goes to ${ad?.approver} (${ad?.level}) for approval` }
    : { tone: "ok", icon: CheckCircle2, text: "Go – R1 workstreams launch straight away" };
  let n = 0;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {!editable && (
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">
            <Lock size={15} />
            {o.r0.submitted ? `Submitted ${o.r0.submitted} – R0 is locked once decided.` : issues.length ? "Locked until the Salesforce data check passes." : "Read-only for this role. Switch to Sales Rep or CommOps to complete R0."}
          </div>
        )}
        {R0_SECTIONS.map((s, si) => (
          <Card key={s.id} delay={si} title={<span className="flex items-center gap-2">{s.title} <span className="text-xs font-medium text-muted">{s.sub}</span></span>}
            sub={s.rule_text}
            action={
              <div className="flex flex-wrap items-center justify-end gap-1">
                {(() => { const d = s.questions.filter((q) => answers[q.id]?.v).length; const all = d === s.questions.length;
                  return <Badge tone={all ? "ok" : "muted"} className="transition-all">{all ? <CheckCircle2 size={11} /> : null}{d}/{s.questions.length}</Badge>; })()}
                {s.context === "winProb" && <Badge tone="info">Salesforce win probability: {o.winProb}</Badge>}
                {s.context === "serviceLines" && o.serviceLines.map((l) => <Badge key={l} tone="info">{l}</Badge>)}
              </div>
            }>
            {s.id === "profit" && (() => {
              const seed = parseInt(o.oppNo.slice(-3)) || 400;
              const limit = 0.5 + (seed % 9) * 0.5;
              const past = seed % 4 === 0 ? 38 : 0;
              return (
                <div className="mb-3 rounded-xl border border-info/20 bg-info-soft/60 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#1d4a9c]"><Database size={12} /> System data to confirm · Snowflake</div>
                  <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div><div className="text-[11px] text-muted">Credit limit</div><div className="font-semibold text-ink">${limit.toFixed(1)}M</div></div>
                    <div><div className="text-[11px] text-muted">Current exposure</div><div className="font-semibold text-ink">${(limit * 0.42).toFixed(1)}M</div></div>
                    <div><div className="text-[11px] text-muted">AR past due 60+ days</div><div className={past ? "font-semibold text-bad" : "font-semibold text-ok"}>{past ? `$${past}K` : "None"}</div></div>
                    <div><div className="text-[11px] text-muted">Customer since</div><div className="font-semibold text-ink">{2004 + (seed % 18)}</div></div>
                  </div>
                  <div className="mt-2 text-[11px] text-muted">Shown to help answer the credit and AR questions – the answer is still yours.</div>
                </div>
              );
            })()}
            <div className="space-y-2.5">
              {s.questions.map((q) => <Question key={q.id} o={o} q={q} n={++n} editable={editable} rule={s.rule} />)}
            </div>
          </Card>
        ))}
      </div>

      <div className="xl:sticky xl:top-20 xl:self-start">
        <Card title="Submission">
          <div className="mb-1 flex items-end justify-between">
            <span className="text-sm text-muted">Answered</span>
            <span className="text-2xl font-bold text-ink">{answered}<span className="text-base text-muted"> / 16</span></span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#f1eeea]"><div className={cx("h-full rounded-full transition-all duration-500", answered === 16 ? "bg-ok" : "bg-gold")} style={{ width: `${(answered / 16) * 100}%` }} /></div>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Flagged answers</span><b className="text-ink">{flagged.length}</b></div>
            <div className="flex justify-between"><span className="text-muted">Comments missing</span><b className={missingComment.length ? "text-bad" : "text-ink"}>{missingComment.length}</b></div>
          </div>
          {answered > 0 && (
            <div className={cx("mt-4 flex gap-2 rounded-lg p-3 text-sm font-medium",
              preview.tone === "bad" ? "bg-bad-soft text-bad" : preview.tone === "warn" ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok")}>
              <preview.icon size={16} className="mt-0.5 shrink-0" /> On submit: {preview.text}
            </div>
          )}
          {editable && (
            <Button className="mt-4 w-full" disabled={!ready} onClick={() => { actions.submitR0(o.id); nav(`/opportunity/${o.id}/overview`); }}>
              <Send size={15} /> Submit R0
            </Button>
          )}
          {editable && !ready && <p className="mt-2 text-center text-xs text-muted">Answer every question and comment on flagged answers to submit.</p>}
          {o.r0.outcome && <div className="mt-4 rounded-lg bg-[#faf7f4] p-3 text-sm"><span className="text-muted">Outcome:</span> <b className="text-ink">{o.r0.outcome}</b></div>}
        </Card>
        <div className="mt-3 flex gap-2 rounded-xl border border-line bg-white p-3 text-xs text-muted">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>Answers start blank so every question is read. A <b>gold</b> answer means attention is needed. For four questions that's a <b>Yes</b>.</span>
        </div>
      </div>
    </div>
  );
}
