import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { buildOpportunities, ROLES, ALL_QUESTIONS, APPROVER_MATRIX, STAGES, TODAY, daysFrom } from "./data";

const KEY = "bsw-rprocess-demo-v3";
const Ctx = createContext(null);
const today = () => TODAY.toISOString().slice(0, 10);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

const launchR1 = (o) => {
  Object.entries(o.r1.workstreams).forEach(([k, w]) => { if (w.status === "Not started") w.status = "In progress"; });
};

export function StoreProvider({ children }) {
  const saved = load();
  const [opps, setOpps] = useState(saved?.opps || buildOpportunities());
  const [roleId, setRoleId] = useState(saved?.roleId || "exec");
  const [toast, setToast] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [tour, setTour] = useState(null); // current guided-tour step index, or null

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ opps, roleId })); } catch {}
  }, [opps, roleId]);

  const notify = useCallback((msg, tone = "ok") => {
    setToast({ msg, tone, id: Date.now() });
    setTimeout(() => setToast((t) => (t && Date.now() - t.id > 2800 ? null : t)), 3000);
  }, []);

  const update = (id, fn) => setOpps((list) => list.map((o) => (o.id === id ? fn(structuredClone(o)) : o)));
  const role = ROLES.find((r) => r.id === roleId);

  const actions = {
    setRole: setRoleId,
    clearOutcome: () => setOutcome(null),
    setTour,
    reset: () => { setOpps(buildOpportunities()); notify("Demo data reset"); },
    answer: (id, qid, patch) => update(id, (o) => {
      o.r0.answers[qid] = { ...(o.r0.answers[qid] || { v: null, c: "" }), ...patch };
      return o;
    }),
    submitR0: (id) => update(id, (o) => {
      const a = o.r0.answers;
      const flagged = ALL_QUESTIONS.filter((q) => a[q.id]?.v === q.flag);
      o.r0.submitted = today();
      if (flagged.some((q) => q.rule === "stop")) {
        o.r0.outcome = "No-Go";
        o.closed = "No-Go";
        o.noGoReason = flagged.find((q) => q.rule === "stop").text;
        o.audit.push({ at: today(), who: role.person, what: "R0 submitted – Can We Bid It flagged → No-Go, record closed" });
        notify("Closed as No-Go: the bid can't proceed", "bad");
        setOutcome({ kind: "nogo", title: "Closed as No-Go", sub: `“${o.noGoReason}” was answered No – no estimating time will be spent.`, opp: o.name });
      } else if (flagged.length) {
        o.r0.outcome = "Pending Area Director";
        o.stage = "AD";
        const ad = APPROVER_MATRIX.find((m) => m.area === o.region);
        o.audit.push({ at: today(), who: role.person, what: `R0 submitted – ${flagged.length} flagged answer(s) sent to ${ad?.approver || "Area Director"}` });
        notify(`Sent to ${ad?.approver || "the Area Director"} for approval`, "warn");
        setOutcome({ kind: "ad", title: `Sent to ${ad?.approver || "the Area Director"}`, sub: `${flagged.length} flagged answer(s) need ${ad?.level || "Area Director"} approval. Delegate: ${ad?.delegate || "—"}.`, opp: o.name });
      } else {
        o.r0.outcome = "Go";
        o.stage = "R1";
        launchR1(o);
        o.audit.push({ at: today(), who: role.person, what: "R0 submitted – all clear → Go. R1 workstreams launched" });
        notify("Go – R1 workstreams launched in parallel");
        setOutcome({ kind: "go", title: "Go – R1 launched", sub: "All six workstreams start now, in parallel.", opp: o.name });
      }
      return o;
    }),
    adDecide: (id, decisions) => update(id, (o) => {
      const rejected = Object.values(decisions).some((d) => d.d === "Reject");
      o.ad = { by: role.person, at: today(), decisions, result: rejected ? "No-Go" : "Go" };
      if (rejected) {
        o.closed = "No-Go";
        o.noGoReason = "Rejected by Area Director";
        o.r0.outcome = "No-Go";
        o.audit.push({ at: today(), who: role.person, what: "Area Director rejected a flagged answer → No-Go" });
        notify("Rejected – opportunity closed as No-Go", "bad");
        setOutcome({ kind: "nogo", title: "Rejected – No-Go", sub: "The opportunity is closed. Your rationale is on record.", opp: o.name });
      } else {
        o.stage = "R1";
        o.r0.outcome = "Go";
        launchR1(o);
        o.audit.push({ at: today(), who: role.person, what: "Area Director approved all flagged answers → Go. R1 launched" });
        notify("Approved – R1 launched");
        setOutcome({ kind: "go", title: "Approved – R1 launched", sub: "Your decision and rationale are on record. All six workstreams start now.", opp: o.name });
      }
      return o;
    }),
    setWorkstream: (id, wsId, patch, label) => update(id, (o) => {
      o.r1.workstreams[wsId] = { ...o.r1.workstreams[wsId], ...patch };
      o.audit.push({ at: today(), who: role.person, what: label || `${wsId} → ${patch.status}` });
      return o;
    }),
    requestGate: (id) => update(id, (o) => {
      o.stage = "R1G";
      o.audit.push({ at: today(), who: role.person, what: "R1 Gate requested – DOA approvers notified" });
      notify("R1 Gate requested – sent to DOA approvers");
      return o;
    }),
    approveGate: (id) => update(id, (o) => {
      o.stage = "R2";
      o.audit.push({ at: today(), who: role.person, what: "R1 Gate approved – bid can be submitted" });
      notify("R1 Gate approved – moving to R2");
      setOutcome({ kind: "gate", title: "Bid submission approved", sub: "DOA approval recorded. The opportunity moves to R2 Contract Review.", opp: o.name });
      return o;
    }),
    saveBidPlan: (id, plan) => update(id, (o) => { o.r1.bidPlan = plan; notify("Bid Plan saved"); return o; }),
  };

  const value = useMemo(() => ({ opps, role, roleId, actions, toast, outcome, tour }), [opps, roleId, toast, outcome, tour]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

// ---- helpers shared by pages
export function stageOf(o) {
  if (o.closed) return { label: o.closed, tone: o.closed === "No-Go" || o.closed === "Lost" ? "bad" : "ok" };
  const s = STAGES.find((x) => x.id === o.stage);
  const tone = o.stage === "AD" || o.stage === "R1G" ? "warn" : "info";
  return { label: `${s.short} · ${s.label}`, tone };
}
export function flaggedOf(o) {
  return ALL_QUESTIONS.filter((q) => o.r0.answers[q.id]?.v === q.flag);
}
export function dataCheck(o) {
  const issues = [];
  if (daysFrom(o.startDate) < 0 && o.stage === "R0" && !o.r0.submitted) issues.push("Project start date is in the past");
  return issues;
}
export function gateReadiness(o) {
  const ws = o.r1.workstreams;
  const required = ["estimating", "credit", "legal", "fleet", "bonding"].concat(ws.engineering.status === "Not required" ? [] : ["engineering"]);
  const done = required.filter((k) => ws[k].status === "Complete");
  return { required, done, ready: done.length === required.length };
}
