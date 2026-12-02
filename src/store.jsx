import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { buildOpportunities, ROLES, ALL_QUESTIONS, APPROVER_MATRIX, STAGES, TODAY, daysFrom, rulesFor, WORKSTREAMS, makeFinancials } from "./data";

const KEY = "bsw-rprocess-demo-v4";
const Ctx = createContext(null);
const today = () => TODAY.toISOString().slice(0, 10);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

// R0 Go: R1 opens on team selection (rulebook pre-selects; the bid owner confirms)
const openR1 = (o) => {
  o.stage = "R1";
  o.r1.teamsConfirmed = false;
  Object.values(o.r1.workstreams).forEach((w) => { w.status = "Not started"; });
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
        openR1(o);
        o.audit.push({ at: today(), who: role.person, what: "R0 submitted – all clear → Go. R1 team selection opened" });
        notify("Go – confirm the R1 teams");
        setOutcome({ kind: "go", title: "Go – on to R1", sub: "The rulebook has pre-selected the R1 teams. Confirm them to launch all streams in parallel.", opp: o.name, next: `/opportunity/${o.id}/r1` });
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
        o.r0.outcome = "Go";
        openR1(o);
        o.audit.push({ at: today(), who: role.person, what: "Area Director approved → Go. R1 team selection opened" });
        notify("Approved – on to R1");
        setOutcome({ kind: "go", title: "Approved – on to R1", sub: "Your decision and comments are on record. The bid owner now confirms the R1 teams.", opp: o.name });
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
      notify("R1 Gate requested – sent to the DOA approvers");
      return o;
    }),
    approveGate: (id) => update(id, (o) => {
      o.stage = "R2";
      o.audit.push({ at: today(), who: role.person, what: "R1 Gate approved – bid can be submitted" });
      notify("R1 Gate approved – moving to R2");
      setOutcome({ kind: "gate", title: "Bid submission approved", sub: "DOA approval recorded. The opportunity moves to R2 Contract Review.", opp: o.name });
      return o;
    }),
    confirmTeams: (id, sel) => update(id, (o) => {
      WORKSTREAMS.forEach((w) => {
        const on = sel[w.id]?.on;
        o.r1.workstreams[w.id].status = on ? "In progress" : "Not required";
        o.r1.workstreams[w.id].selectionNote = sel[w.id]?.reason || "";
      });
      o.r1.teamsConfirmed = true;
      o.r1.selection = sel;
      const names = WORKSTREAMS.filter((w) => sel[w.id]?.on).map((w) => w.label);
      o.audit.push({ at: today(), who: role.person, what: `R1 teams confirmed – tasks sent to ${names.join(", ")}` });
      notify(`${names.length} R1 streams launched in parallel`);
      setOutcome({ kind: "go", title: "R1 streams launched", sub: `${names.join(", ")} now have their tasks, all in parallel.`, opp: o.name, streams: WORKSTREAMS.filter((w) => sel[w.id]?.on).map((w) => w.id) });
      return o;
    }),
    saveStream: (id, wsId, data, complete) => update(id, (o) => {
      const w = o.r1.workstreams[wsId];
      w.data = { ...(w.data || {}), ...data };
      if (complete) {
        w.status = "Complete";
        if (wsId === "estimating" && data.validatedValue) o.validatedValue = Number(data.validatedValue);
      }
      const label = WORKSTREAMS.find((x) => x.id === wsId).label;
      o.audit.push({ at: today(), who: role.person, what: complete ? `${label} completed – output recorded` : `${label} updated` });
      notify(complete ? `${label} marked complete` : `${label} saved`);
      return o;
    }),
    createManual: (f) => {
      const id = `RP-${2000 + Math.floor(Math.random() * 900)}`;
      setOpps((list) => {
        const base = structuredClone(list[0]);
        const o = {
          ...base, id, oppNo: "—", sfId: "—", source: "Manual", entryType: f.entryType,
          name: f.name, customer: f.customer, region: f.region, branch: f.branch, value: Number(f.value) * 1e6,
          contractType: f.contractType, fundingType: f.fundingType || "Maintenance", jobType: "Contract update", serviceLines: f.serviceLines,
          winProb: "—", months: 12, startDate: f.startDate, bidDue: f.bidDue, created: today(), owner: role.person,
          stage: "R0", closed: null, noGoReason: null, r0: { answers: {}, submitted: null, outcome: null }, ad: null,
          validatedValue: null, sfEngineering: false, fin: makeFinancials(Number(f.value), 12, 3),
          audit: [{ at: today(), who: role.person, what: `R-Process raised manually – ${f.entryType}` }],
        };
        o.r1 = { ...base.r1, teamsConfirmed: false, bidPlan: {} };
        Object.values(o.r1.workstreams).forEach((w) => { w.status = "Not started"; w.data = {}; });
        return [o, ...list];
      });
      notify("R-Process created – complete R0 next");
      return id;
    },
    saveRecord: (id, key, value, label) => update(id, (o) => {
      o[key] = value;
      o.audit.push({ at: today(), who: role.person, what: label });
      notify(label);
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
  const required = WORKSTREAMS.map((w) => w.id).filter((k) => ws[k].status !== "Not required");
  const done = required.filter((k) => ws[k].status === "Complete");
  return { required, done, ready: done.length === required.length };
}
