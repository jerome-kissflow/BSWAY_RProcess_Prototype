import { useState } from "react";
import { Pencil, Check, Plus, Lock, BookOpen, Landmark, Users, Database, Info } from "lucide-react";
import { APPROVER_MATRIX, RULES, DOA_TIERS, DOA_CRITERIA, WORKSTREAMS, fmtMoney } from "../data";
import { Card, PageHeader, Avatar, Badge, Button, cx } from "../components/ui";

const TABS = [
  { id: "rules", label: "Rulebook", icon: BookOpen },
  { id: "doa", label: "DOA matrix", icon: Landmark },
  { id: "approvers", label: "R0 approvers", icon: Users },
];
const label = (id) => WORKSTREAMS.find((w) => w.id === id)?.label || id;

function Rulebook() {
  const [rows, setRows] = useState(RULES);
  const [draft, setDraft] = useState(null);
  const add = () => {
    if (!draft?.id || !draft?.when) return;
    setRows([...rows, { ...draft, blocking: draft.blocking !== false }]);
    setDraft(null);
  };
  return (
    <Card title="Rulebook – which teams join a bid" sub="Each rule is one row. Adding a rule is configuration, not a development request."
      action={<Button size="sm" onClick={() => setDraft({ stream: "legal", blocking: true })}><Plus size={14} /> Add rule</Button>}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="text-left text-[11px] uppercase tracking-wide text-muted">
            <tr>{["Rule ID", "Team", "When", "Blocks the gate", "Guidance"].map((h) => <th key={h} className="pb-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="py-3 font-mono text-xs font-semibold text-ink">{r.id}</td>
                <td className="py-3"><Badge tone="brand">{label(r.stream)}</Badge>{r.locked && <Lock size={11} className="ml-1 inline text-muted" />}</td>
                <td className="py-3 text-ink">{r.when}</td>
                <td className="py-3">{r.blocking ? <Badge tone="gold">Blocking</Badge> : <Badge tone="muted">Advisory</Badge>}</td>
                <td className="py-3 text-muted">{r.guidance}</td>
              </tr>
            ))}
            {draft && (
              <tr className="border-t border-line bg-gold-soft/40">
                <td className="py-2 pr-2"><input placeholder="e.g. LEG-274" value={draft.id || ""} onChange={(e) => setDraft({ ...draft, id: e.target.value })} className="h-8 w-24 rounded-md border border-line px-2 font-mono text-xs" /></td>
                <td className="py-2 pr-2">
                  <select value={draft.stream} onChange={(e) => setDraft({ ...draft, stream: e.target.value })} className="h-8 rounded-md border border-line px-2 text-sm">
                    {WORKSTREAMS.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
                  </select>
                </td>
                <td className="py-2 pr-2"><input placeholder="Condition" value={draft.when || ""} onChange={(e) => setDraft({ ...draft, when: e.target.value })} className="h-8 w-full rounded-md border border-line px-2 text-sm" /></td>
                <td className="py-2 pr-2">
                  <select value={draft.blocking === false ? "a" : "b"} onChange={(e) => setDraft({ ...draft, blocking: e.target.value === "b" })} className="h-8 rounded-md border border-line px-2 text-sm">
                    <option value="b">Blocking</option><option value="a">Advisory</option>
                  </select>
                </td>
                <td className="py-2"><div className="flex gap-2"><input placeholder="Guidance for the team" value={draft.guidance || ""} onChange={(e) => setDraft({ ...draft, guidance: e.target.value })} className="h-8 flex-1 rounded-md border border-line px-2 text-sm" /><Button size="sm" onClick={add}><Check size={13} /> Add</Button></div></td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4 flex items-start gap-2 text-xs text-muted"><Info size={14} className="mt-0.5 shrink-0" />When R0 reaches Go, the rulebook pre-selects the R1 teams and shows which rule triggered each one. Estimating and Credit are on every bid. The bid owner can add a team with a reason, or remove one with a justification.</p>
    </Card>
  );
}

function Doa() {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr]">
      <Card title="Approval tiers by bid value" sub="The DOA matrix sits over the rulebook. The same DOA approves the R1 Gate and the R2 approval to sign">
        <div className="space-y-2">
          {DOA_TIERS.map((t, i) => (
            <div key={t.tier} style={{ animationDelay: `${i * 60}ms` }} className="rise flex items-center gap-3 rounded-xl border border-line p-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-sm font-bold text-brand">{t.tier}</span>
              <div className="flex-1">
                <div className="font-semibold text-ink">{t.role}</div>
                <div className="text-xs text-muted">{t.max ? `${fmtMoney(t.min || 0)} – ${fmtMoney(t.max)}` : `${fmtMoney(t.min)} and above`} · {t.basis}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Criteria that escalate" sub="Contract type and terms can raise the approver above the value tier">
        <div className="divide-y divide-line">
          {DOA_CRITERIA.map((c) => (
            <div key={c.id} className="flex items-start gap-3 py-3">
              <span className="mt-0.5 font-mono text-[11px] font-semibold text-muted">{c.id}</span>
              <div className="flex-1"><div className="text-sm text-ink">{c.when}</div><div className="text-xs text-muted">{c.note}</div></div>
              <Badge tone={c.approver.startsWith("Board") ? "bad" : c.approver === "Legal" ? "gold" : "brand"}>{c.approver}</Badge>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-info-soft p-3 text-xs text-[#1d4a9c]">
          <Database size={14} className="mt-0.5 shrink-0" />Named approvers are resolved from the organisation mapping (Snowflake) for the bid's branch and area – the matrix holds roles, not names.
        </div>
      </Card>
    </div>
  );
}

function Approvers() {
  const [rows, setRows] = useState(APPROVER_MATRIX);
  const [edit, setEdit] = useState(null);
  return (
    <Card title="R0 approvers by area" sub="Who approves flagged R0 answers in each area, and their delegate">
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
    </Card>
  );
}

export default function Config() {
  const [tab, setTab] = useState("rules");
  return (
    <>
      <PageHeader title="Configuration" sub="Maintained by CommOps – rules, approval authority and approvers, without development" />
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const I = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cx("press flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition", tab === t.id ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-gold/60")}>
              <I size={15} /> {t.label}
            </button>
          );
        })}
      </div>
      <div key={tab} className="rise">
        {tab === "rules" && <Rulebook />}
        {tab === "doa" && <Doa />}
        {tab === "approvers" && <Approvers />}
      </div>
    </>
  );
}
