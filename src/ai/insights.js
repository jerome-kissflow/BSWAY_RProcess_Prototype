// AI insights: rules over the live demo data, one set per persona. Each insight can act from the card.
import { MONTHLY, NOGO_BREAKDOWN, WORKSTREAMS, daysFrom, fmtMoney, APPROVER_MATRIX } from "../data";
import { portfolio, openTasks, gateReady, worseHighRisk, flagged, approverFor, stageShort } from "./engine";

const names = (l, n = 3) => l.slice(0, n).map((o) => o.name).join(", ") + (l.length > n ? ` +${l.length - n} more` : "");
const pl = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const pct = (a, b) => Math.round((a / (b || 1)) * 100);

function leadership(opps) {
  const { open, value, byRegion } = portfolio(opps);
  const out = [];
  const atRisk = open.filter((o) => ["R0", "AD", "R1"].includes(o.stage) && daysFrom(o.bidDue) <= 5);
  if (atRisk.length) out.push({
    id: "lead-risk", tone: "bad", kind: "Risk", metric: fmtMoney(atRisk.reduce((a, o) => a + o.value, 0)),
    title: `${pl(atRisk.length, "bid")} due in 5 days ${atRisk.length === 1 ? "is" : "are"} not at the R1 Gate`,
    detail: `${names(atRisk)}. At the current pace of ${MONTHLY.at(-1).cycle} days to the gate, these may need an extension or a No-Go.`,
    actions: [
      { label: "Nudge owners", primary: true, done: "Owners nudged", run: ({ actions }) => { atRisk.forEach((o) => actions.nudge(o.id, `Leadership flagged: bid due ${o.bidDue} and not yet at the R1 Gate`)); actions.notify(`${atRisk.length} owners nudged – logged on each record`); } },
      { label: "Ask why", run: ({ ask }) => ask("Which bids are due this week?") },
    ],
  });
  const top = Object.entries(byRegion).sort((a, b) => b[1] - a[1])[0];
  if (top) out.push({
    id: "lead-conc", tone: "warn", kind: "Trend", metric: `${pct(top[1], value)}%`,
    title: `${top[0]} holds ${pct(top[1], value)}% of the open pipeline`,
    detail: `${fmtMoney(top[1])} of ${fmtMoney(value)}. Estimating capacity there is the main No-Go reason (${NOGO_BREAKDOWN[0].count} in 6 months).`,
    actions: [{ label: "Region breakdown", primary: true, run: ({ ask }) => ask("Pipeline by region") }, { label: "Run pipeline report", run: ({ nav }) => nav("/agents?run=pipeline-report") }],
  });
  const nov = MONTHLY.at(-1), jun = MONTHLY[0];
  out.push({
    id: "lead-gorate", tone: "ok", kind: "Trend", metric: `${pct(nov.nogo, nov.go + nov.nogo)}%`,
    title: "R0 is stopping weak bids earlier",
    detail: `No-Go share rose from ${pct(jun.nogo, jun.go + jun.nogo)}% in Jun to ${pct(nov.nogo, nov.go + nov.nogo)}% in Nov, while days to the R1 gate fell ${jun.cycle} → ${nov.cycle}.`,
    actions: [{ label: "Why do bids stop?", primary: true, run: ({ ask }) => ask("Why do opportunities stop?") }],
  });
  const legal = open.filter((o) => worseHighRisk(o).length);
  if (legal.length) out.push({
    id: "lead-legal", tone: "warn", kind: "Risk", metric: String(legal.length),
    title: `${legal.length} contract${legal.length > 1 ? "s" : ""} in R2 with worse high-risk terms`,
    detail: `${names(legal)} – ${worseHighRisk(legal[0]).join(", ")} moved against us. CommOps sign-off is required before signing.`,
    actions: [{ label: "Open R2", primary: true, run: ({ nav }) => nav(`/opportunity/${legal[0].id}/r2`) }],
  });
  return out;
}

function commops(opps) {
  const { open } = portfolio(opps);
  const out = [];
  const ready = open.filter(gateReady);
  if (ready.length) out.push({
    id: "co-ready", tone: "ok", kind: "Action", metric: String(ready.length),
    title: `${ready.length} bid${ready.length > 1 ? "s are" : " is"} ready for the R1 Gate`,
    detail: `${names(ready)} – every selected workstream is complete. Requesting the gate sends it to the DOA approvers.`,
    actions: [{ label: `Request gate${ready.length > 1 ? ` (${ready.length})` : ""}`, primary: true, done: "Gate requested", run: ({ actions }) => ready.forEach((o) => actions.requestGate(o.id)) }],
  });
  const tasks = openTasks(opps);
  const waiting = tasks.filter((t) => t.s.status === "Waiting");
  const late = tasks.filter((t) => daysFrom(t.s.due) <= 2 && t.s.status !== "Waiting");
  if (waiting.length || late.length) out.push({
    id: "co-chase", tone: "warn", kind: "Risk", metric: String(waiting.length + late.length),
    title: [waiting.length && `${pl(waiting.length, "workstream")} waiting on input`, late.length && `${pl(late.length, "task")} due in 2 days`].filter(Boolean).join(", "),
    detail: `Most blocked: ${[...new Set(waiting.map((t) => t.w.label))].join(", ") || "—"}. A reminder now keeps the R1 Gate on track.`,
    actions: [
      { label: "Chase all", primary: true, done: "Teams chased", run: ({ actions }) => { [...waiting, ...late].forEach((t) => actions.nudge(t.o.id, `Reminder sent to ${t.s.owner} – ${t.w.label} (${t.s.status}, due ${t.s.due})`)); actions.notify(`${waiting.length + late.length} reminders sent – logged on each record`); } },
      { label: "Run gate chaser", run: ({ nav }) => nav("/agents?run=gate-chaser") },
    ],
  });
  const dq = open.filter((o) => o.stage === "R0" && !o.r0.submitted && daysFrom(o.startDate) < 0);
  if (dq.length) out.push({
    id: "co-dq", tone: "bad", kind: "Data", metric: String(dq.length),
    title: `${dq.length} Salesforce record${dq.length > 1 ? "s" : ""} with a start date in the past`,
    detail: `${names(dq)}. R0 can't be relied on until the owner corrects Salesforce.`,
    actions: [{ label: "Notify owner", primary: true, done: "Owner notified", run: ({ actions }) => { dq.forEach((o) => actions.nudge(o.id, `Data check: ${o.owner} asked to correct the project start date in Salesforce`)); actions.notify("Owner notified – logged on the record"); } }],
  });
  const r3 = open.filter((o) => o.stage === "R3" && !o.r3?.kickoff);
  if (r3.length) out.push({
    id: "co-r3", tone: "info", kind: "Action", metric: String(r3.length),
    title: `${pl(r3.length, "signed contract")} ${r3.length === 1 ? "needs" : "need"} an R3 kickoff`,
    detail: `${names(r3)} – book the internal kickoff so the PM can acknowledge and job numbers get created.`,
    actions: [{ label: "Open handover", primary: true, run: ({ nav }) => nav(`/opportunity/${r3[0].id}/r3`) }],
  });
  return out;
}

function sales(opps, role) {
  const mine = opps.filter((o) => o.owner === role.person && !o.closed);
  const out = [];
  const r0 = mine.filter((o) => o.stage === "R0" && !o.r0.submitted);
  if (r0.length) {
    const o = r0[0];
    const gaps = 16 - Object.keys(o.r0.answers).length;
    // Data-quality gate: R0 can't start while the Salesforce start date is in the past
    if (daysFrom(o.startDate) < 0) out.push({
      id: "s-dq", tone: "bad", kind: "Data", metric: "Blocked",
      title: `${o.name}: fix the start date in Salesforce`,
      detail: `The project start date (${o.startDate}) is in the past, so R0 can't start. Correct the opportunity in Salesforce and the R-Process unlocks.`,
      actions: [{ label: "Open record", primary: true, run: ({ nav }) => nav(`/opportunity/${o.id}`) }],
    });
    else out.push({
      id: "s-r0", tone: "warn", kind: "Action", metric: `${gaps}`,
      title: `${o.name}: ${gaps} R0 answers still open`,
      detail: `All 16 answers start blank and are yours to give. The R0 fact pack gathers what Salesforce and Credit already hold for ${o.customer}.`,
      actions: [{ label: "Start R0", primary: true, run: ({ nav }) => nav(`/opportunity/${o.id}/r0`) }, { label: "Get the fact pack", run: ({ nav }) => nav("/agents?run=r0-prep") }],
    });
  }
  const soon = [...mine].filter((o) => ["R0", "AD", "R1"].includes(o.stage)).sort((a, b) => daysFrom(a.bidDue) - daysFrom(b.bidDue))[0];
  if (soon) out.push({
    id: "s-due", tone: daysFrom(soon.bidDue) <= 5 ? "bad" : "info", kind: "Deadline", metric: `${daysFrom(soon.bidDue)}d`,
    title: `${soon.name} is due in ${daysFrom(soon.bidDue)} days`,
    detail: `Currently at ${stageShort(soon.stage)}. ${soon.stage === "R1" ? "Check the open workstreams before the gate." : "Finish R0 so R1 can start in parallel."}`,
    actions: [{ label: "Open", primary: true, run: ({ nav }) => nav(`/opportunity/${soon.id}`) }, { label: "Status brief", run: ({ ask }) => ask(`Status of ${soon.name}`) }],
  });
  const waiting = mine.filter((o) => o.stage === "AD");
  if (waiting.length) {
    const ad = approverFor(waiting[0].region);
    out.push({
      id: "s-ad", tone: "info", kind: "Approval", metric: String(waiting.length),
      title: `${waiting.length} bid${waiting.length > 1 ? "s" : ""} waiting on the Area Director`,
      detail: `${names(waiting)} – with ${ad?.approver || "the Area Director"} (delegate ${ad?.delegate || "—"}).`,
      actions: [{ label: "Send reminder", primary: true, done: "Reminder sent", run: ({ actions }) => { waiting.forEach((o) => actions.nudge(o.id, `Reminder sent to ${approverFor(o.region)?.approver || "Area Director"}`)); actions.notify("Reminder sent to the Area Director"); } }],
    });
  }
  out.push({
    id: "s-win", tone: "ok", kind: "Tip", metric: "2 min",
    title: "R0 takes about 2 minutes",
    detail: "16 Yes/No questions. A flagged “Can we bid it?” answer stops the bid before any estimating time is spent; other flags go to the Area Director.",
    actions: [{ label: "How R0 works", primary: true, run: ({ ask }) => ask("What is R0?") }],
  });
  return out;
}

function areaDirector(opps, role) {
  const area = APPROVER_MATRIX.find((m) => m.approver === role.person)?.area || "Gulf";
  const queue = opps.filter((o) => o.stage === "AD" && !o.closed);
  const out = [];
  queue.forEach((o) => {
    const f = flagged(o);
    const secs = [...new Set(f.map((q) => ({ win: "Win", exec: "Execute", profit: "Profit" }[q.section])))];
    const ar = f.some((q) => q.id === "q11");
    out.push({
      id: `ad-${o.id}`, tone: "warn", kind: "Approval", metric: `${f.length} flags`,
      title: `${o.name} – decide on ${secs.join(" and ")} flags`,
      detail: `${fmtMoney(o.value)} · ${o.customer}. ${f.map((q) => q.text.replace(/\?$/, "")).slice(0, 2).join("; ")}${f.length > 2 ? "…" : ""}. ${ar ? "Past-due AR is flagged – confirm with Credit. " : ""}Approve or reject each line with a comment.`,
      actions: [{ label: "Review & decide", primary: true, run: ({ nav }) => nav(`/opportunity/${o.id}/approval`) }, { label: "What did R0 say?", run: ({ ask }) => ask(`What did R0 say about ${o.name}?`) }],
    });
  });
  const all = opps.filter((o) => (o.stage === "AD" && !o.closed) || o.ad).flatMap((o) => flagged(o));
  const bySec = { win: "Can We Win It?", exec: "Can We Execute It?", profit: "Can We Profit From It?" };
  const counts = Object.keys(bySec).map((k) => ({ k, n: all.filter((q) => q.section === k).length })).sort((a, b) => b.n - a.n);
  const tie = counts[0].n === counts[1].n;
  const short = (k) => ({ win: "Win", exec: "Execute", profit: "Profit" }[k]);
  if (all.length) out.push({
    id: "ad-pattern", tone: "info", kind: "Pattern", metric: tie ? `${counts[0].n} each` : `${pct(counts[0].n, all.length)}%`,
    title: tie ? `Flags split evenly: ${short(counts[0].k)} and ${short(counts[1].k)}` : `Most flags are in ${short(counts[0].k)}`,
    detail: `${all.length} flagged answers across escalated bids: ${counts.map((c) => `${bySec[c.k].replace("Can We ", "").replace(" It?", "").replace(" From", "")} ${c.n}`).join(", ")}. A standard mitigation note for the top sections could cut decision time further.`,
    actions: [{ label: "Run approval brief", primary: true, run: ({ nav }) => nav("/agents?run=approval-brief") }],
  });
  return out;
}

function team(opps, role) {
  const tasks = openTasks(opps);
  const out = [];
  const mine = tasks.filter((t) => t.s.owner === role.person);
  const urgent = [...mine].sort((a, b) => a.s.due.localeCompare(b.s.due));
  if (urgent.length) out.push({
    id: "t-next", tone: daysFrom(urgent[0].s.due) <= 2 ? "bad" : "warn", kind: "Priority", metric: `${daysFrom(urgent[0].s.due)}d`,
    title: `Do next: ${urgent[0].w.label} for ${urgent[0].o.name}`,
    detail: `Due ${urgent[0].s.due}, bid due ${urgent[0].o.bidDue}. ${mine.length} of your tasks are open.`,
    actions: [{ label: "Open task", primary: true, run: ({ nav }) => nav(`/opportunity/${urgent[0].o.id}/r1`) }, { label: "Triage my tasks", run: ({ nav }) => nav("/agents?run=task-triage") }],
  });
  const waiting = tasks.filter((t) => t.s.status === "Waiting");
  if (waiting.length) out.push({
    id: "t-wait", tone: "warn", kind: "Blocked", metric: String(waiting.length),
    title: `${waiting.length} workstream${waiting.length > 1 ? "s" : ""} blocked waiting on input`,
    detail: `${waiting.map((t) => `${t.w.label} – ${t.o.name}`).slice(0, 2).join("; ")}. Ask the bid owner for the missing documents.`,
    actions: [{ label: "Ask bid owners", primary: true, done: "Owners asked", run: ({ actions }) => { waiting.forEach((t) => actions.nudge(t.o.id, `${t.w.label} asked ${t.o.owner} for the missing input`)); actions.notify(`${waiting.length} bid owners asked for input`); } }],
  });
  const load = WORKSTREAMS.map((w) => ({ w, n: tasks.filter((t) => t.w.id === w.id).length })).sort((a, b) => b.n - a.n)[0];
  if (load) out.push({
    id: "t-load", tone: "info", kind: "Workload", metric: `${load.n} open`,
    title: `${load.w.label} carries the most open R1 work`,
    detail: `${load.n} open tasks across ${new Set(tasks.filter((t) => t.w.id === load.w.id).map((t) => t.o.id)).size} bids. Consider rebalancing before the next R0 Go.`,
    actions: [{ label: "Workload report", primary: true, run: ({ nav }) => nav("/agents?run=workload-report") }],
  });
  return out;
}

export function insightsFor(roleId, opps, role) {
  return ({ exec: leadership, commops, sales, ad: areaDirector, team }[roleId] || leadership)(opps, role);
}
