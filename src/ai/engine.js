// Shared data helpers for charts, AI insights, agents and the assistant. Everything runs in the browser.
import { STAGES, WORKSTREAMS, daysFrom, fmtMoney, fmtDate, APPROVER_MATRIX, HIGH_RISK_ITEMS, ALL_QUESTIONS } from "../data";

export const stageShort = (id) => STAGES.find((s) => s.id === id)?.short || id;
export const stageName = (id) => STAGES.find((s) => s.id === id)?.label || id;
export const STAGE_SHORTS = STAGES.map((s) => s.short);

export const statusOf = (o) => (o.closed ? o.closed : "Open");

// One flat record per opportunity – what chart filters and CSV exports work on
export function oppRow(o) {
  return {
    id: o.id, name: o.name, customer: o.customer, region: o.region, branch: o.branch, owner: o.owner,
    stage: stageShort(o.stage), stageLabel: stageName(o.stage), status: statusOf(o),
    valueM: Math.round((o.value / 1e6) * 10) / 10, due: o.bidDue, dueDays: daysFrom(o.bidDue),
    offerings: o.serviceLines, contract: o.contractType,
  };
}
export const oppColumns = [
  { key: "id", label: "ID" }, { key: "name", label: "Opportunity" }, { key: "customer", label: "Customer" },
  { key: "region", label: "Region" }, { key: "stage", label: "Stage" }, { key: "owner", label: "Owner" },
  { key: "valueM", label: "Value ($M)", num: true, fmt: (v) => `$${v.toFixed(1)}M` },
  { key: "due", label: "Bid due", fmt: (v) => fmtDate(v) }, { key: "status", label: "Status" },
];
export const oppFilters = [
  { key: "region", label: "Region" }, { key: "stage", label: "Stage", options: STAGE_SHORTS }, { key: "owner", label: "Owner" },
  { key: "offerings", label: "Offering" },
];

export const flagged = (o) => ALL_QUESTIONS.filter((q) => o.r0.answers[q.id]?.v === q.flag);

export function openTasks(opps) {
  return opps.filter((o) => o.stage === "R1" && !o.closed)
    .flatMap((o) => WORKSTREAMS.map((w) => ({ o, w, s: o.r1.workstreams[w.id] })))
    .filter((t) => !["Complete", "Not required"].includes(t.s.status));
}

export function gateReady(o) {
  const ws = o.r1.workstreams;
  const req = WORKSTREAMS.map((w) => w.id).filter((k) => ws[k].status !== "Not required");
  return o.stage === "R1" && !o.closed && o.r1.teamsConfirmed && req.every((k) => ws[k].status === "Complete");
}

export function worseHighRisk(o) {
  if (!o.r2) return [];
  return HIGH_RISK_ITEMS.filter((k) => o.r2.legal?.items?.[k]?.v === "Worse");
}

export const approverFor = (region) => APPROVER_MATRIX.find((m) => m.area === region);

export function portfolio(opps) {
  const open = opps.filter((o) => !o.closed);
  const value = open.reduce((a, o) => a + o.value, 0);
  const byRegion = {};
  open.forEach((o) => { byRegion[o.region] = (byRegion[o.region] || 0) + o.value; });
  const byStage = {};
  open.forEach((o) => { byStage[o.stage] = (byStage[o.stage] || 0) + 1; });
  return { open, value, byRegion, byStage, closed: opps.filter((o) => o.closed) };
}

export const money = fmtMoney;
export const date = fmtDate;
