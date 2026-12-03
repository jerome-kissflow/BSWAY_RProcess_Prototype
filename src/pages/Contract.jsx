// R2 (approval to sign), R3 (handover to operations), R4 (ops planning) and R5 (client kickoff) – 2 Dec workshop
import { createPortal } from "react-dom";
import { useState } from "react";
import { Scale, ShieldCheck, Calculator, Gavel, CheckCircle2, Circle, Lock, Upload, Presentation, X, Printer, Cloud, FolderOpen, Users, Hash, Download, Plus, Trash2, ClipboardList, Handshake, AlertTriangle, ArrowRight, RotateCcw, Info } from "lucide-react";
import { useStore } from "../store";
import { fmtMoney, fmtDate, offeringsOf, R2_LEGAL_ITEMS, HIGH_RISK_ITEMS, R4_PLANS, ALIGN_CATS, JOB_MASTER, TODAY } from "../data";
import { doaFor } from "./R1";
import { Badge, Button, Card, Avatar, Empty, cx } from "../components/ui";
import { Waterfall, Ring, STATUS, fmtM } from "../components/viz";
import { ExpandChart } from "../components/ChartCard";

const inp = "mt-1 h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20 disabled:bg-[#faf7f4]";
const today = () => TODAY.toISOString().slice(0, 10);
const money = (v) => (v == null || isNaN(v) ? "—" : `$${Math.round(v).toLocaleString()}`);

function Seg({ value, options, onChange, disabled }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
      {options.map((x) => (
        <button key={x} disabled={disabled} onClick={() => onChange(x)}
          className={cx("rounded-md px-2.5 py-1 text-xs font-semibold transition", value === x ? (x === "Worse" ? "bg-bad text-white" : x === "Better" ? "bg-ok text-white" : "bg-ink text-white") : "text-muted hover:text-ink", disabled && "cursor-not-allowed")}>{x}</button>
      ))}
    </div>
  );
}
const Lbl = ({ label, hint, children, className }) => (
  <div className={cx("block", className)}><div className="text-xs font-semibold text-ink">{label}</div>{hint && <div className="text-[11px] text-muted">{hint}</div>}{children}</div>
);

function Step({ n, title, sub, state, children, action }) {
  const done = state === "done", locked = state === "locked";
  return (
    <div className={cx("card rise overflow-hidden", done && "border-ok/40", locked && "opacity-60")}>
      <div className="flex items-start gap-3 px-5 pt-4">
        <div className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold", done ? "bg-ok text-white" : locked ? "bg-[#efebe6] text-muted" : "bg-gold text-ink")}>{done ? <CheckCircle2 size={16} /> : locked ? <Lock size={13} /> : n}</div>
        <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold text-ink">{title}</div><div className="text-xs text-muted">{sub}</div></div>
        {action}
      </div>
      <div className="p-5 pt-3">{locked ? <div className="text-sm text-muted">Opens when the previous step is complete.</div> : children}</div>
    </div>
  );
}

/* ============================================================ BID SUBMITTED */
export function BidSubmitted({ o }) {
  const { actions, roleId } = useStore();
  const can = ["sales", "commops"].includes(roleId);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
      <Card title="Bid submitted – waiting on the customer" sub="The back-and-forth with the customer happens in Salesforce. R2 opens only when the opportunity reaches Negotiation.">
        <div className="flex flex-wrap items-center gap-2">
          {["Proposal development", "Proposal issued", "Negotiation", "Closed Won"].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <span className={cx("rounded-full border px-3 py-1 text-xs font-semibold", i === 1 ? "border-gold bg-gold text-ink" : i < 1 ? "border-ok bg-ok-soft text-ok" : "border-line bg-white text-muted")}>{s}</span>
              {i < 3 && <ArrowRight size={14} className="text-muted" />}
            </div>
          ))}
        </div>
        <ul className="mt-4 space-y-2 text-sm text-muted">
          <li className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-info" />Proposal issued does <b className="text-ink">not</b> trigger R2 – many submitted bids never come back.</li>
          <li className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-info" /><span><b className="text-ink">Negotiation</b> opens R2. <b className="text-ink">Closed Won</b> is set only once the contract is signed, and opens R3.</span></li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          <span className="mr-auto self-center text-xs text-muted"><Cloud size={13} className="mr-1 inline text-info" />Demo: simulate the Salesforce stage change</span>
          <Button variant="danger" size="sm" disabled={!can} onClick={() => actions.sfLost(o.id)}>Closed Lost</Button>
          <Button size="sm" disabled={!can} onClick={() => actions.sfNegotiation(o.id)}><Handshake size={14} /> Move to Negotiation</Button>
        </div>
        {!can && <div className="mt-2 text-xs text-muted">Switch to Sales Rep or CommOps to move the stage.</div>}
      </Card>
      <OfferingsCard o={o} />
    </div>
  );
}

function OfferingsCard({ o }) {
  const off = offeringsOf(o);
  return (
    <Card title="Offerings on this opportunity" sub="Many offerings, one opportunity, one proposal. DOA is on the sum.">
      <div className="space-y-2">
        {off.map((x) => <div key={x.id} className="flex justify-between rounded-lg border border-line px-3 py-2 text-sm"><span className="font-semibold text-ink">{x.label}</span><span className="text-muted">{fmtMoney(x.amount)}</span></div>)}
        <div className="flex justify-between px-3 pt-1 text-sm"><b className="text-ink">Bid total</b><b className="text-ink">{fmtMoney(off.reduce((a, x) => a + x.amount, 0))}</b></div>
      </div>
    </Card>
  );
}

/* ============================================================ R2 */
function r2Progress(r2) {
  return { legal: r2.legal.done, risk: r2.risk.done, sov: r2.sov.done, sign: r2.approval.approved };
}
function sovTotal(r2) { return Object.values(r2.sov.lines).reduce((a, l) => a + (l.won ? Number(l.amount) || 0 : 0), 0); }

function LegalStep({ o, can }) {
  const { actions } = useStore();
  const L = o.r2.legal;
  const [d, setD] = useState(L);
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const setItem = (k, patch) => setD((p) => ({ ...p, items: { ...p.items, [k]: { ...(p.items[k] || { v: "Same", note: "" }), ...patch } } }));
  const ro = !can || L.done;
  const changed = R2_LEGAL_ITEMS.filter((k) => (d.items[k]?.v || "Same") !== "Same");
  const notesOk = changed.every((k) => (d.items[k].note || "").trim().length > 2);
  const ok = d.bonding && d.coi && notesOk && (d.bonding === "No" || d.pricedIn);
  const save = (done) => actions.saveStage(o.id, "r2", (r2) => ({ ...r2, legal: { ...d, items: Object.fromEntries(R2_LEGAL_ITEMS.map((k) => [k, d.items[k] || { v: "Same", note: "" }])), done } }), done ? `Legal review complete – ${changed.length} term(s) changed vs as-bid` : "Legal review saved");
  return (
    <Step n={1} title="Legal review of the negotiated contract" sub="Legal needs the contract value and the changed terms – not the SoV. Each item: as bid vs as sold." state={L.done ? "done" : "open"}
      action={L.done && can && <Button size="sm" variant="ghost" onClick={() => actions.saveStage(o.id, "r2", (r2) => ({ ...r2, legal: { ...r2.legal, done: false }, risk: { decision: null, note: "", done: false } }), "Legal review reopened")}><RotateCcw size={13} /> Reopen</Button>}>
      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[#faf7f4] p-3"><div className="text-[11px] text-muted">Contract value (Salesforce)</div><div className="text-lg font-bold text-ink">{fmtMoney(o.r2.contractValue)}</div></div>
        <div className="rounded-xl bg-[#faf7f4] p-3"><div className="text-[11px] text-muted">As bid (R1)</div><div className="text-lg font-bold text-ink">{fmtMoney(o.validatedValue || o.value)}</div></div>
        <div className="rounded-xl bg-[#faf7f4] p-3"><div className="text-[11px] text-muted">Terms changed</div><div className={cx("text-lg font-bold", changed.length ? "text-[#9a6510]" : "text-ok")}>{changed.length} of {R2_LEGAL_ITEMS.length}</div></div>
      </div>
      <div className="max-h-[360px] overflow-y-auto rounded-xl border border-line scrollbar-thin">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white text-left text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-3 py-2 font-semibold">Term</th><th className="px-3 py-2 font-semibold">As bid</th><th className="px-3 py-2 font-semibold">As sold vs bid</th></tr></thead>
          <tbody>
            {R2_LEGAL_ITEMS.map((k) => {
              const it = d.items[k] || { v: "Same", note: "" };
              return (
                <tr key={k} className="border-t border-line align-top">
                  <td className="px-3 py-2 font-medium text-ink">{k}{HIGH_RISK_ITEMS.includes(k) && <Badge tone="warn" className="ml-1.5">High risk</Badge>}</td>
                  <td className="px-3 py-2 text-xs text-muted">Per R1 legal review</td>
                  <td className="px-3 py-2">
                    <Seg value={it.v} options={["Same", "Better", "Worse"]} onChange={(v) => setItem(k, { v })} disabled={ro} />
                    {it.v !== "Same" && <input disabled={ro} value={it.note} onChange={(e) => setItem(k, { note: e.target.value })} placeholder="What changed?" className={cx(inp, "h-8")} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Lbl label="Bonding required?"><div className="mt-1"><Seg value={d.bonding} options={["Yes", "No"]} onChange={(v) => setD((p) => ({ ...p, bonding: v, pricedIn: v === "No" ? "N/A" : null }))} disabled={ro} /></div></Lbl>
        {d.bonding === "Yes" && <Lbl label="Priced in?" hint="If not bid, the rate changes"><div className="mt-1"><Seg value={d.pricedIn} options={["Yes", "No"]} onChange={(v) => set("pricedIn", v)} disabled={ro} /></div></Lbl>}
        <Lbl label="COI – general liability limit" hint="Above standard costs money"><div className="mt-1"><Seg value={d.coi} options={["$5M standard", "$10M", "Other"]} onChange={(v) => set("coi", v)} disabled={ro} /></div></Lbl>
      </div>
      {d.bonding === "Yes" && d.pricedIn === "No" && <div className="mt-3 flex gap-2 rounded-lg bg-warn-soft px-3 py-2 text-xs text-[#8a5a00]"><AlertTriangle size={14} className="shrink-0" />Bond not in the bid – the as-sold SoV and cash flow must include its cost.</div>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Lbl label="Legal scorecard" hint="The short deck legal already produces – uploaded, not rebuilt">
          <button disabled={ro} onClick={() => set("scorecard", d.scorecard ? null : "Legal scorecard.pdf")} className={cx("mt-1 flex h-9 w-full items-center gap-2 rounded-lg border border-dashed px-3 text-sm", d.scorecard ? "border-ok/40 bg-ok-soft text-ok" : "border-line text-muted hover:text-ink")}>
            <Upload size={14} />{d.scorecard ? `${d.scorecard} · SharePoint › ${o.id} › R2` : "Attach scorecard"}</button>
        </Lbl>
        <Lbl label="Risks and impacts for operations" hint="What the P&L owner must be aware of">
          <textarea disabled={ro} value={d.concerns} onChange={(e) => set("concerns", e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold disabled:bg-[#faf7f4]" />
        </Lbl>
      </div>
      {!L.done && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {!ok && <span className="mr-auto text-xs text-muted">{!notesOk ? "Describe every changed term" : "Answer bonding and COI"}</span>}
          <Button variant="ghost" size="sm" disabled={!can} onClick={() => save(false)}>Save draft</Button>
          <Button size="sm" disabled={!can || !ok} onClick={() => save(true)}><Scale size={14} /> Complete legal review</Button>
        </div>
      )}
    </Step>
  );
}

function RiskStep({ o, can }) {
  const { actions } = useStore();
  const R = o.r2.risk;
  const [note, setNote] = useState(R.note || "");
  const worse = Object.entries(o.r2.legal.items).filter(([, v]) => v.v === "Worse");
  const decide = (decision) => actions.saveStage(o.id, "r2", (r2) => decision === "Accept"
    ? { ...r2, risk: { decision, note, by: "P&L owner", done: true } }
    : { ...r2, risk: { decision, note, done: false }, legal: { ...r2.legal, done: false } },
    decision === "Accept" ? "P&L owner accepted the contract risks" : "P&L owner asked to renegotiate – back to legal review", decision === "Accept" ? "ok" : "warn");
  return (
    <Step n={2} title="Risk acceptance by the P&L owner" sub="Legal raises concerns; operations decides. CommOps brings the parties together." state={!o.r2.legal.done ? "locked" : R.done ? "done" : "open"}>
      {worse.length ? (
        <div className="mb-3 space-y-1.5">{worse.map(([k, v]) => <div key={k} className="flex gap-2 rounded-lg border border-bad/20 bg-bad-soft/50 px-3 py-2 text-sm"><b className="text-ink">{k}</b><span className="text-muted">– {v.note}</span>{HIGH_RISK_ITEMS.includes(k) && <Badge tone="warn" className="ml-auto">Rulebook: CommOps sign-off</Badge>}</div>)}</div>
      ) : <div className="mb-3 rounded-lg bg-ok-soft px-3 py-2 text-sm text-ok">No terms got worse than as-bid.</div>}
      {o.r2.legal.concerns && <div className="mb-3 text-sm text-muted"><b className="text-ink">Legal's note:</b> {o.r2.legal.concerns}</div>}
      {R.done ? <div className="text-sm text-ok"><CheckCircle2 size={14} className="mr-1 inline" />Accepted{R.note ? ` – ${R.note}` : ""}</div> : (
        <>
          <textarea disabled={!can} value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Decision rationale (recorded)" className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold" />
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="danger" size="sm" disabled={!can || note.trim().length < 3} onClick={() => decide("Renegotiate")}>Renegotiate</Button>
            <Button variant="ok" size="sm" disabled={!can || note.trim().length < 3} onClick={() => decide("Accept")}>Accept the risk</Button>
          </div>
        </>
      )}
    </Step>
  );
}

function SovStep({ o, can }) {
  const { actions } = useStore();
  const off = offeringsOf(o);
  const S = o.r2.sov;
  const [lines, setLines] = useState(() => Object.fromEntries(off.map((x) => [x.id, { ...(S.lines[x.id] || { won: true }) }])));
  const target = o.r2.contractValue;
  const tot = Object.values(lines).reduce((a, l) => a + (l.won ? Number(l.amount) || 0 : 0), 0);
  const match = Math.abs(tot - target) < 1;
  const ro = !can || S.done;
  const fill = () => {
    const won = off.filter((x) => lines[x.id].won);
    const base = won.reduce((a, x) => a + x.amount, 0) || 1;
    let acc = 0;
    const next = { ...lines };
    won.forEach((x, i) => {
      const amt = i === won.length - 1 ? target - acc : Math.round((x.amount / base) * target);
      acc += amt;
      next[x.id] = { ...next[x.id], amount: amt, hours: Math.round(x.hours * amt / x.amount) };
    });
    off.filter((x) => !lines[x.id].won).forEach((x) => { next[x.id] = { won: false, amount: 0, hours: 0 }; });
    setLines(next);
  };
  const save = (done) => actions.saveStage(o.id, "r2", (r2) => ({ ...r2, sov: { lines, done } }), done ? `As-sold SoV conformed to ${fmtMoney(target)} (Closed Won amount)` : "As-sold SoV saved");
  return (
    <Step n={3} title="As-sold Schedule of Values" sub="A copy of the R1 SoV, conformed by the bid owner to the final contract value. Lines not won are zeroed, never deleted." state={!o.r2.risk.done ? "locked" : S.done ? "done" : "open"}
      action={!ro && <Button size="sm" variant="ghost" onClick={fill}><Calculator size={13} /> Fill to contract value</Button>}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="text-left text-[11px] uppercase tracking-wide text-muted"><tr><th className="pb-2 font-semibold">Offering</th><th className="pb-2 text-right font-semibold">As bid</th><th className="pb-2 text-center font-semibold">Won</th><th className="pb-2 text-right font-semibold">As sold</th><th className="pb-2 text-right font-semibold">Labor hrs (sold)</th><th className="pb-2 text-right font-semibold">Delta</th></tr></thead>
          <tbody>
            {off.map((x) => {
              const l = lines[x.id];
              const sold = l.won ? Number(l.amount) || 0 : 0;
              return (
                <tr key={x.id} className={cx("border-t border-line", !l.won && "bg-[#faf7f4]")}>
                  <td className="py-2 font-medium text-ink">{x.label}</td>
                  <td className="py-2 text-right text-muted">{money(x.amount)}<div className="text-[11px]">{x.hours.toLocaleString()} h</div></td>
                  <td className="py-2 text-center"><input type="checkbox" disabled={ro} checked={l.won} onChange={(e) => setLines({ ...lines, [x.id]: { ...l, won: e.target.checked, amount: e.target.checked ? l.amount : 0, hours: e.target.checked ? l.hours : 0 } })} className="h-4 w-4 accent-[#7D292B]" /></td>
                  <td className="py-2 text-right"><input type="number" disabled={ro || !l.won} value={l.won ? (l.amount ?? "") : 0} onChange={(e) => setLines({ ...lines, [x.id]: { ...l, amount: e.target.value === "" ? null : Number(e.target.value) } })} className="h-8 w-32 rounded-md border border-line px-2 text-right text-sm disabled:bg-[#faf7f4]" /></td>
                  <td className="py-2 text-right"><input type="number" disabled={ro || !l.won} value={l.won ? (l.hours ?? "") : 0} onChange={(e) => setLines({ ...lines, [x.id]: { ...l, hours: Number(e.target.value) } })} className="h-8 w-24 rounded-md border border-line px-2 text-right text-sm disabled:bg-[#faf7f4]" /></td>
                  <td className={cx("py-2 text-right font-semibold", sold - x.amount < 0 ? "text-bad" : "text-ok")}>{l.amount == null && l.won ? "—" : `${sold - x.amount >= 0 ? "+" : "−"}${money(Math.abs(sold - x.amount))}`}</td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-ink/10 font-bold"><td className="py-2 text-ink">Total</td><td className="py-2 text-right text-ink">{money(off.reduce((a, x) => a + x.amount, 0))}</td><td /><td className={cx("py-2 text-right", match ? "text-ok" : "text-bad")}>{money(tot)}</td><td /><td /></tr>
          </tbody>
        </table>
      </div>
      <div className="mt-4 rounded-xl border border-line p-3">
        <div className="mb-1 flex items-center justify-between gap-2"><span className="text-xs font-semibold text-ink">As-bid → as-sold bridge</span>
          <ExpandChart title="As-bid → as-sold bridge" sub={`${o.name} · by offering`}
            rows={off.map((x) => { const sold = lines[x.id].won ? Number(lines[x.id].amount) || 0 : 0; return { offering: x.label, asBid: x.amount, asSold: sold, delta: sold - x.amount, won: lines[x.id].won ? "Won" : "Not won" }; })}
            filters={[{ key: "offering", label: "Offering" }, { key: "won", label: "Result" }]}
            columns={[{ key: "offering", label: "Offering" }, { key: "won", label: "Result" }, { key: "asBid", label: "As bid", num: true, fmt: fmtM }, { key: "asSold", label: "As sold", num: true, fmt: fmtM }, { key: "delta", label: "Delta", num: true, fmt: (v) => `${v < 0 ? "−" : "+"}${fmtM(Math.abs(v))}`, csv: (r) => r.delta }]}
            render={(rows, x) => <Waterfall start={rows.reduce((a, r) => a + r.asBid, 0)} steps={rows.map((r) => ({ label: r.offering, value: r.delta }))} fmt={fmtM} height={x.height} />} /></div>
        <Waterfall start={off.reduce((a, x) => a + x.amount, 0)} steps={off.map((x) => ({ label: x.label, value: (lines[x.id].won ? Number(lines[x.id].amount) || 0 : 0) - x.amount }))} fmt={fmtM} height={190} />
      </div>
      <div className={cx("mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs", match ? "bg-ok-soft text-ok" : "bg-warn-soft text-[#8a5a00]")}>
        {match ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />} {match ? "Matches the Closed Won contract value." : `Must match the contract value ${money(target)} – ${tot > target ? "over" : "short"} by ${money(Math.abs(tot - target))}.`}
      </div>
      {!S.done && (
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="ghost" size="sm" disabled={!can} onClick={() => save(false)}>Save draft</Button>
          <Button size="sm" disabled={!can || !match} onClick={() => save(true)}><Calculator size={14} /> Confirm as-sold SoV</Button>
        </div>
      )}
    </Step>
  );
}

function R2Summary({ o, onClose }) {
  const off = offeringsOf(o);
  const asBid = off.reduce((a, x) => a + x.amount, 0);
  const asSold = sovTotal(o.r2);
  const changed = Object.entries(o.r2.legal.items).filter(([, v]) => v.v !== "Same");
  const doa = doaFor(o, o.r2.contractValue);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="backdrop-in absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="pop relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center gap-2"><Presentation size={18} className="text-brand" /><span className="font-semibold text-ink">R2 summary – generated for the approvers</span><span className="flex-1" /><button onClick={onClose} className="rounded p-1 text-muted hover:bg-[#f4f0ec]" aria-label="Close"><X size={18} /></button></div>
        <div className="text-lg font-bold text-ink">{o.name}</div>
        <div className="text-sm text-muted">{o.customer} · {o.contractType} · {o.region}</div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[["As-bid pro forma", asBid], ["As-sold pro forma", asSold], ["Delta", asSold - asBid]].map(([k, v], i) => (
            <div key={k} className="rounded-xl bg-[#faf7f4] p-3"><div className="text-[11px] text-muted">{k}</div><div className={cx("text-lg font-bold tabular-nums", i === 2 ? (v < 0 ? "text-bad" : "text-ok") : "text-ink")}>{i === 2 ? (v < 0 ? "−" : "+") : ""}{fmtM(Math.abs(v))}</div></div>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-line p-3"><Waterfall start={asBid} steps={off.map((x) => { const l = o.r2.sov.lines[x.id]; return { label: x.label, value: (l.won ? Number(l.amount) || 0 : 0) - x.amount }; })} fmt={fmtM} height={200} /></div>
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-[11px] uppercase tracking-wide text-muted"><tr><th className="pb-2">Offering</th><th className="pb-2 text-right">As bid</th><th className="pb-2 text-right">As sold</th><th className="pb-2 text-right">Delta</th></tr></thead>
          <tbody>{off.map((x) => { const l = o.r2.sov.lines[x.id]; const s = l.won ? Number(l.amount) || 0 : 0; return <tr key={x.id} className="border-t border-line"><td className="py-1.5 text-ink">{x.label}{!l.won && <Badge tone="muted" className="ml-1.5">Not won</Badge>}</td><td className="py-1.5 text-right text-muted">{fmtMoney(x.amount)}</td><td className="py-1.5 text-right text-ink">{s ? fmtMoney(s) : "$0"}</td><td className={cx("py-1.5 text-right font-semibold", s - x.amount < 0 ? "text-bad" : "text-ok")}>{s - x.amount < 0 ? "−" : "+"}{fmtMoney(Math.abs(s - x.amount))}</td></tr>; })}</tbody>
        </table>
        <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Legal term changes</div>
        {changed.length ? <ul className="mt-1.5 space-y-1 text-sm">{changed.map(([k, v]) => <li key={k} className="flex gap-2"><Badge tone={v.v === "Worse" ? "bad" : "ok"}>{v.v}</Badge><b className="text-ink">{k}</b><span className="text-muted">– {v.note}</span></li>)}</ul> : <div className="text-sm text-muted">No changes against the as-bid terms.</div>}
        <div className="mt-3 text-sm text-muted">Bonding: <b className="text-ink">{o.r2.legal.bonding}</b>{o.r2.legal.bonding === "Yes" ? ` (priced in: ${o.r2.legal.pricedIn})` : ""} · COI: <b className="text-ink">{o.r2.legal.coi}</b> · Risk: <b className="text-ink">{o.r2.risk.decision || "—"}</b>{o.r2.risk.note ? ` – ${o.r2.risk.note}` : ""}</div>
        <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Approvers (same DOA as R1, on the contract value)</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">{doa.out.map((x) => <Badge key={x} tone="brand">{x}</Badge>)}</div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => window.print()}><Printer size={14} /> Print</Button><Button onClick={onClose}>Close</Button></div>
      </div>
    </div>
  );
}

export function R2Contract({ o }) {
  const { actions, roleId } = useStore();
  const [deck, setDeck] = useState(false);
  if (o.stage === "SUB") return <BidSubmitted o={o} />;
  if (!o.r2) return <Empty icon={Handshake} title="R2 hasn't started" sub="R2 opens when the opportunity reaches Negotiation in Salesforce." />;
  const p = r2Progress(o.r2);
  const can = ["sales", "commops", "team"].includes(roleId) && o.stage === "R2";
  const ready = p.legal && p.risk && p.sov;
  const doa = doaFor(o, o.r2.contractValue);
  const highWorse = Object.entries(o.r2.legal.items).some(([k, v]) => v.v === "Worse" && HIGH_RISK_ITEMS.includes(k));
  const approvers = highWorse ? [...doa.out, "CommOps sign-off (rulebook: high-risk term changed)"] : doa.out;
  const steps = [["Negotiation in Salesforce", true], ["Legal review", p.legal], ["P&L owner accepts risk", p.risk], ["As-sold SoV", p.sov], ["Approval to sign", p.sign], ["Closed Won → R3", p.sign]];
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-xl bg-info-soft px-4 py-3 text-sm text-[#1d4a9c]"><Info size={16} className="shrink-0" />Capture only once negotiation is done – legal first, then the P&L owner, then conform the SoV. The opportunity owner owns populating R2.</div>
        <LegalStep key={`l${o.r2.legal.done}`} o={o} can={can} />
        <RiskStep key={`r${o.r2.risk.done}${o.r2.legal.done}`} o={o} can={can} />
        <SovStep key={`s${o.r2.sov.done}${o.r2.risk.done}`} o={o} can={can} />
      </div>
      <div className="space-y-4">
        <Card title="R2 progress" sub={`Salesforce stage: ${o.r2.sfStage}`}>
          <div className="mb-3"><Ring value={steps.filter(([, d]) => d).length} max={steps.length} color={p.sign ? STATUS.ok : "#a8383b"} label={`${steps.filter(([, d]) => d).length} of ${steps.length} steps`} sub={p.sign ? "Signed" : "In negotiation"} /></div>
          <ol className="space-y-2.5">{steps.map(([t, d], i) => <li key={t} className="flex items-center gap-2.5 text-sm">{d ? <CheckCircle2 size={17} className="text-ok" /> : <Circle size={17} className="text-line" />}<span className={d ? "text-ink" : "text-muted"}>{t}</span></li>)}</ol>
        </Card>
        <Card title="Approval to sign" sub="Same DOA as R1, on the as-sold contract value. Delegates cover absences.">
          <div className="mb-2 text-xs text-muted">Contract value <b className="text-ink">{fmtMoney(o.r2.contractValue)}</b> · {doa.tier.tier}</div>
          <div className="space-y-1.5">{approvers.map((x) => <div key={x} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-xs"><Gavel size={13} className="text-brand" /><span className="text-ink">{x}</span></div>)}</div>
          {approvers.some((x) => x.startsWith("Board")) && <div className="mt-2 text-[11px] text-muted">Board approval: CommOps packages it; the confirming email is attached as evidence.</div>}
          <Button variant="ghost" size="sm" className="mt-3 w-full" disabled={!ready} onClick={() => setDeck(true)}><Presentation size={14} /> R2 summary for approvers</Button>
          {o.stage === "R2" && !o.r2.approval.requested && <Button className="mt-2 w-full" disabled={!ready || !["sales", "commops"].includes(roleId)} onClick={() => actions.saveStage(o.id, "r2", (r2) => ({ ...r2, approval: { ...r2.approval, requested: true } }), "Approval to sign requested – sent to the DOA approvers")}><Gavel size={15} /> Request approval to sign</Button>}
          {o.stage === "R2" && o.r2.approval.requested && !o.r2.approval.approved && (
            roleId === "exec" ? <Button variant="ok" className="mt-2 w-full" onClick={() => actions.approveSign(o.id)}><ShieldCheck size={15} /> Approve – sign the contract</Button>
              : <div className="mt-2 rounded-lg bg-gold-soft px-3 py-2 text-xs text-[#7a5410]">Waiting on the approvers. Switch to <b>Leadership</b> to approve.</div>
          )}
          {!ready && o.stage === "R2" && <div className="mt-2 text-[11px] text-muted">Complete legal, risk acceptance and the as-sold SoV first.</div>}
          {p.sign && <div className="mt-2 rounded-lg bg-ok-soft px-3 py-2 text-xs text-ok"><CheckCircle2 size={13} className="mr-1 inline" />Signed – Closed Won in Salesforce</div>}
        </Card>
        <Card title="Not in Kissflow" sub="Agreed scope boundaries">
          <ul className="space-y-1.5 text-xs text-muted">
            <li>• Customer back-and-forth – stays in Salesforce</li>
            <li>• Digital / wet signature – future CLM</li>
            <li>• Legal's own tools – connected, not duplicated</li>
          </ul>
        </Card>
      </div>
      {deck && createPortal(<R2Summary o={o} onClose={() => setDeck(false)} />, document.body)}
    </div>
  );
}

/* ============================================================ R3 */
function jobLinesFrom(o) {
  const v = o.r2?.contractValue || o.value;
  const mix = [0.3, 0.05, 0.08, 0.04, 0.03, 0.06, 0.22, 0.06, 0.03, 0.12, 0.01];
  return JOB_MASTER.slice(0, 11).map((m, i) => ({ ...m, amount: Math.round(v * mix[i]), hours: m.hours ? Math.round((v * mix[i]) / 82) : null }));
}

export function R3Handover({ o }) {
  const { actions, roleId } = useStore();
  const [k, setK] = useState(o.r3?.kickoff || { date: today(), attendees: [o.owner, "Priya Raman", "Area Ops Leader"], notes: "" });
  const [job, setJob] = useState("");
  const [lines, setLines] = useState(() => o.r3?.jobLines || jobLinesFrom(o));
  const [pick, setPick] = useState("");
  if (!o.r3) return <Empty icon={Users} title="R3 hasn't started" sub="R3 opens when the contract is signed and the opportunity is Closed Won." />;
  const r3 = o.r3;
  const can = ["sales", "commops", "team"].includes(roleId) && o.stage === "R3";
  const people = [o.owner, "Priya Raman", "Area Ops Leader", "Branch Manager", "Project Manager", "Branch admin"];
  const docs = [["R1", "Bid package, Schedule of Values (as bid), R1 review deck"], ["R2", `Signed contract, legal scorecard, as-sold SoV (${fmtMoney(o.r2?.contractValue || o.value)})`], ["Engineering", "Preliminary design / BOM"], ["Credit", "Credit decision, customer no."]];
  const ready = r3.kickoff && r3.ack && r3.pm && r3.jobNumbers.length;
  const exportCsv = () => {
    const rows = [["FP&A type", "Subtype", "Job account", "Cost type", "Description", "Hours", "Amount"], ...lines.map((l) => [l.type, l.sub, `'${l.account}`, l.cost, l.label, l.hours ?? "", l.amount])];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${o.id}-job-setup.csv`; a.click();
  };
  const done = r3.done;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-xl bg-info-soft px-4 py-3 text-sm text-[#1d4a9c]"><Info size={16} className="shrink-0" />CommOps orchestrates the handover; the opportunity owner hands over to operations. Everything is <b>as sold</b>.</div>
        <Step n={1} title="Handover package" sub="Everything approved in R1 and R2, in the opportunity's SharePoint folder" state="done">
          <div className="space-y-1.5">{docs.map(([g, t]) => <div key={g} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><FolderOpen size={15} className="text-gold" /><span className="font-mono text-xs text-muted">SharePoint › {o.id} › {g}</span><span className="text-ink">{t}</span></div>)}</div>
        </Step>
        <Step n={2} title="Kickoff meeting with operations" sub="Held on the fly by the opportunity owner – Kissflow records it" state={r3.kickoff ? "done" : "open"}>
          {r3.kickoff ? (
            <div className="text-sm"><div className="text-ink"><b>{fmtDate(r3.kickoff.date)}</b> · {r3.kickoff.attendees.join(", ")}</div>{r3.kickoff.notes && <div className="mt-1 text-muted">{r3.kickoff.notes}</div>}<div className="mt-1.5 text-xs text-ok">Notes summary sent to the attendees</div></div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <Lbl label="Date"><input type="date" disabled={!can} value={k.date} onChange={(e) => setK({ ...k, date: e.target.value })} className={inp} /></Lbl>
              <Lbl label="Attendees"><div className="mt-1.5 flex flex-wrap gap-1.5">{people.map((p) => { const on = k.attendees.includes(p); return <button key={p} disabled={!can} onClick={() => setK({ ...k, attendees: on ? k.attendees.filter((x) => x !== p) : [...k.attendees, p] })} className={cx("rounded-full border px-2.5 py-1 text-xs font-semibold", on ? "border-brand bg-brand text-white" : "border-line bg-white text-muted")}>{p}</button>; })}</div></Lbl>
              <Lbl label="Notes" className="sm:col-span-2"><textarea disabled={!can} rows={2} value={k.notes} onChange={(e) => setK({ ...k, notes: e.target.value })} placeholder="Scope in / out, start date, anything flagged" className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold" /></Lbl>
              <div className="flex justify-end sm:col-span-2"><Button size="sm" disabled={!can || k.attendees.length < 2} onClick={() => actions.saveStage(o.id, "r3", { kickoff: k }, "R3 kickoff meeting recorded – notes sent to attendees")}><Users size={14} /> Record meeting</Button></div>
            </div>
          )}
        </Step>
        <Step n={3} title="Operations acknowledges and assigns the PM" sub="The operational leader (branch or area, by size) accepts the handover" state={!r3.kickoff ? "locked" : r3.ack && r3.pm ? "done" : "open"}>
          <div className="flex flex-wrap items-end gap-3">
            <Lbl label="Project manager" className="min-w-[200px] flex-1"><select disabled={!can || done} value={r3.pm} onChange={(e) => actions.saveStage(o.id, "r3", { pm: e.target.value }, e.target.value ? `Project manager assigned – ${e.target.value}` : null)} className={inp}><option value="">Choose…</option>{["Ana Ruiz", "Jamal Price", "Erin Walsh"].map((p) => <option key={p}>{p}</option>)}</select></Lbl>
            {r3.ack ? <Badge tone="ok"><CheckCircle2 size={11} /> Received by operations</Badge> : <Button size="sm" variant="ok" disabled={!can} onClick={() => actions.saveStage(o.id, "r3", { ack: true }, "Operations acknowledged the handover")}>Acknowledge receipt</Button>}
          </div>
        </Step>
        <Step n={4} title="J&E job set-up" sub="A branch designee sets up the job in J&E and records the job number(s). No job number, no R4." state={!r3.kickoff ? "locked" : r3.jobNumbers.length && r3.jobLines ? "done" : "open"}
          action={<Button size="sm" variant="ghost" onClick={exportCsv}><Download size={13} /> Export</Button>}>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-[11px] uppercase tracking-wide text-muted"><tr>{["FP&A type", "Subtype", "Job acct", "Cost type", "Description", "Hours", "Amount", ""].map((h) => <th key={h} className={cx("pb-2 font-semibold", ["Hours", "Amount"].includes(h) && "text-right")}>{h}</th>)}</tr></thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-1.5 text-ink">{l.type}</td><td className="py-1.5 text-muted">{l.sub}</td><td className="py-1.5 font-mono text-xs">{l.account}</td><td className="py-1.5 font-mono text-xs">{l.cost}</td><td className="py-1.5 text-ink">{l.label}</td>
                    <td className="py-1.5 text-right">{l.hours != null ? <input type="number" disabled={!can || done} value={l.hours} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, hours: Number(e.target.value) } : x)))} className="h-7 w-20 rounded border border-line px-1.5 text-right text-xs disabled:bg-[#faf7f4]" /> : <span className="text-xs text-muted">—</span>}</td>
                    <td className="py-1.5 text-right"><input type="number" disabled={!can || done} value={l.amount} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: Number(e.target.value) } : x)))} className="h-7 w-28 rounded border border-line px-1.5 text-right text-xs disabled:bg-[#faf7f4]" /></td>
                    <td className="py-1.5 text-right">{can && !done && <button onClick={() => setLines(lines.filter((_, j) => j !== i))} className="text-muted hover:text-bad" aria-label="Remove line"><Trash2 size={13} /></button>}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-ink/10 font-bold"><td colSpan={6} className="py-1.5 text-ink">Total vs as-sold {fmtMoney(o.r2?.contractValue || o.value)}</td><td className="py-1.5 text-right text-ink">{money(lines.reduce((a, l) => a + (Number(l.amount) || 0), 0))}</td><td /></tr>
              </tbody>
            </table>
          </div>
          {can && !done && (
            <div className="mt-2 flex gap-2">
              <select value={pick} onChange={(e) => setPick(e.target.value)} className="h-8 flex-1 rounded-md border border-line px-2 text-sm"><option value="">Add a line from the master list…</option>{JOB_MASTER.map((m, i) => <option key={i} value={i}>{m.type} · {m.sub} · {m.account}/{m.cost} · {m.label}</option>)}</select>
              <Button size="sm" variant="ghost" disabled={pick === ""} onClick={() => { setLines([...lines, { ...JOB_MASTER[pick], amount: 0, hours: JOB_MASTER[pick].hours ? 0 : null }]); setPick(""); }}><Plus size={13} /> Add</Button>
            </div>
          )}
          <div className="mt-1.5 text-[11px] text-muted">Configurable master list (FP&A type → subtype → job account → cost type), to be validated by the J&E operations owner. Export matches today's job set-up sheet.</div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <Hash size={15} className="text-muted" />
            {r3.jobNumbers.map((j) => <Badge key={j} tone="brand">{j}</Badge>)}
            {can && !done && <><input value={job} onChange={(e) => setJob(e.target.value.toUpperCase())} placeholder="J&E job number" className="h-8 w-36 rounded-md border border-line px-2 font-mono text-sm" />
              <Button size="sm" variant="ghost" disabled={job.length < 3} onClick={() => { actions.saveStage(o.id, "r3", (r) => ({ ...r, jobNumbers: [...r.jobNumbers, job], jobLines: lines }), `J&E job number ${job} recorded`); setJob(""); }}><Plus size={13} /> Add job number</Button></>}
            <span className="flex-1" />
            {can && !done && <Button size="sm" variant="ghost" onClick={() => actions.saveStage(o.id, "r3", { jobLines: lines }, "Job set-up form saved")}>Save form</Button>}
          </div>
        </Step>
      </div>
      <div className="space-y-4">
        <Card title="R3 checklist" sub="R3 can't close until all are done">
          {(() => { const n = [!!r3.kickoff, r3.ack, !!r3.pm, !!r3.jobLines, r3.jobNumbers.length > 0].filter(Boolean).length; return <div className="mb-3"><Ring value={n} max={5} color={n === 5 ? STATUS.ok : "#2f6fde"} label={`${n} of 5 done`} sub={n === 5 ? "Ready to hand over" : "Handover in progress"} /></div>; })()}
          <ol className="space-y-2.5">{[["Kickoff meeting recorded", !!r3.kickoff], ["Operations acknowledged", r3.ack], ["Project manager assigned", !!r3.pm], ["Job set-up form saved", !!r3.jobLines], ["J&E job number(s)", r3.jobNumbers.length > 0]].map(([t, d]) => <li key={t} className="flex items-center gap-2.5 text-sm">{d ? <CheckCircle2 size={17} className="text-ok" /> : <Circle size={17} className="text-line" />}<span className={d ? "text-ink" : "text-muted"}>{t}</span></li>)}</ol>
          {!done ? <Button className="mt-4 w-full" disabled={!can || !ready} onClick={() => actions.completeR3(o.id)}><ArrowRight size={15} /> Complete handover – start R4</Button>
            : <div className="mt-4 rounded-lg bg-ok-soft px-3 py-2 text-xs text-ok"><CheckCircle2 size={13} className="mr-1 inline" />Handover complete</div>}
        </Card>
        <Card title="Who's involved" sub="Accountable · Responsible · Informed">
          {[["CommOps", "Accountable – orchestrates"], [o.owner, "Responsible – hands over"], ["Area Ops Leader", "Receives – assigns the PM"], ["Branch admin", "Sets up the job in J&E"]].map(([n, r]) => <div key={n} className="mb-2 flex items-center gap-2.5 text-sm"><Avatar name={n} size={28} /><div><div className="font-semibold text-ink">{n}</div><div className="text-xs text-muted">{r}</div></div></div>)}
        </Card>
      </div>
    </div>
  );
}

/* ============================================================ R4 + R5 */
export function R4R5({ o }) {
  const { actions, roleId } = useStore();
  const can = ["sales", "commops", "team"].includes(roleId);
  const [r5, setR5] = useState(o.r5 || { date: today(), attendees: [], items: [], done: false });
  const [item, setItem] = useState({ cat: ALIGN_CATS[0], text: "" });
  if (!o.r4) return <Empty icon={ClipboardList} title="R4 hasn't started" sub="R4 opens when R3 is complete and a J&E job number is recorded." />;
  const plans = o.r4.plans || {};
  const allDone = R4_PLANS.every((p) => plans[p.id]?.status === "Done");
  const setPlan = (id, patch, label) => actions.saveStage(o.id, "r4", (r) => ({ ...r, plans: { ...r.plans, [id]: { status: "To do", link: "", ...(r.plans?.[id] || {}), ...patch } } }), label);
  const cols = ["To do", "In progress", "Done"];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-xl bg-gold-soft px-4 py-3 text-sm text-[#7a5410]"><Info size={16} className="shrink-0" />MVP placeholder: R4 and R5 record that the plans exist and the meetings happened. Detailed WBS comes later; R6 / R7 follow.</div>
      <Card title="R4 · Operational planning (as sold)" sub={`Project manager ${o.r3?.pm || "—"} orchestrates. Each team picks up its task, attaches the plan link and marks it done.`}
        action={o.stage === "R4" ? <Button size="sm" disabled={!can || !allDone} onClick={() => actions.completeR4(o.id)}>Site kickoff held – go to R5</Button> : o.r4.done && <Badge tone="ok">Complete</Badge>}>
        <div className="grid gap-3 md:grid-cols-3">
          {cols.map((c) => (
            <div key={c} className="rounded-xl bg-[#faf7f4] p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-muted">{c}<span>{R4_PLANS.filter((p) => (plans[p.id]?.status || "To do") === c).length}</span></div>
              <div className="space-y-2">
                {R4_PLANS.filter((p) => (plans[p.id]?.status || "To do") === c).map((p) => {
                  const pl = plans[p.id] || {};
                  return (
                    <div key={p.id} className="lift rounded-lg border border-line bg-white p-3">
                      <div className="text-sm font-semibold text-ink">{p.label}</div>
                      <div className="text-[11px] text-muted">{p.team}</div>
                      {pl.link ? <div className="mt-1.5 truncate text-[11px] text-info"><FolderOpen size={11} className="mr-1 inline" />{pl.link}</div> : null}
                      {can && o.stage === "R4" && (
                        <div className="mt-2 flex gap-1.5">
                          {c === "To do" && <Button size="sm" variant="ghost" onClick={() => setPlan(p.id, { status: "In progress" }, `${p.label} started`)}>Start</Button>}
                          {c !== "Done" && <Button size="sm" onClick={() => setPlan(p.id, { status: "Done", link: pl.link || `SharePoint › ${o.id} › R4 › ${p.label}` }, `${p.label} attached and done`)}><Upload size={12} /> Attach & done</Button>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="R5 · Client kickoff" sub="Record that it happened, who attended, and alignment items. Changes after signature are change orders, not SoV edits."
        action={o.r5?.done ? <Badge tone="ok">Recorded</Badge> : null}>
        {!o.r5 ? <div className="text-sm text-muted">Opens when R4 is complete.</div> : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <Lbl label="Date"><input type="date" disabled={!can || o.r5.done} value={r5.date || ""} onChange={(e) => setR5({ ...r5, date: e.target.value })} className={inp} /></Lbl>
              <Lbl label="Attendees"><div className="mt-1.5 flex flex-wrap gap-1.5">{[o.r3?.pm || "Project Manager", o.owner, `${o.customer} site lead`, "Safety lead", "Site superintendent"].map((p) => { const on = r5.attendees.includes(p); return <button key={p} disabled={!can || o.r5.done} onClick={() => setR5({ ...r5, attendees: on ? r5.attendees.filter((x) => x !== p) : [...r5.attendees, p] })} className={cx("rounded-full border px-2.5 py-1 text-xs font-semibold", on ? "border-brand bg-brand text-white" : "border-line bg-white text-muted")}>{p}</button>; })}</div></Lbl>
            </div>
            <div>
              <div className="text-xs font-semibold text-ink">Alignment items</div>
              <div className="mt-1.5 space-y-1.5">{r5.items.map((it, i) => <div key={i} className="flex gap-2 text-sm"><Badge tone="info">{it.cat}</Badge><span className="text-ink">{it.text}</span></div>)}</div>
              {can && !o.r5.done && <div className="mt-2 flex gap-2"><select value={item.cat} onChange={(e) => setItem({ ...item, cat: e.target.value })} className="h-8 rounded-md border border-line px-2 text-sm">{ALIGN_CATS.map((c) => <option key={c}>{c}</option>)}</select><input value={item.text} onChange={(e) => setItem({ ...item, text: e.target.value })} placeholder="e.g. Client asked to start 11 Jan instead of 1 Jan" className="h-8 flex-1 rounded-md border border-line px-2 text-sm" /><Button size="sm" variant="ghost" disabled={item.text.length < 3} onClick={() => { setR5({ ...r5, items: [...r5.items, item] }); setItem({ ...item, text: "" }); }}><Plus size={13} /></Button></div>}
            </div>
            {!o.r5.done && <div className="flex justify-end"><Button size="sm" disabled={!can || o.stage !== "R5" || r5.attendees.length < 2} onClick={() => { actions.saveStage(o.id, "r5", r5); actions.completeR5(o.id); }}><Handshake size={14} /> Record client kickoff</Button></div>}
          </div>
        )}
      </Card>
    </div>
  );
}
