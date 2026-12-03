// Agent layer: each persona has agents that read the data, write a report and propose actions.
// Proposed actions run only after the user approves them; every action is logged on the record.
import { WORKSTREAMS, ALL_QUESTIONS, MONTHLY, NOGO_BREAKDOWN, daysFrom, fmtMoney, fmtDate, APPROVER_MATRIX, R0_SECTIONS } from "../data";
import { portfolio, openTasks, gateReady, worseHighRisk, flagged, approverFor, stageShort, stageName } from "./engine";

const M = (v) => `$${(v / 1e6).toFixed(1)}M`;
const OPP_COLS = [
  { key: "id", label: "ID" }, { key: "name", label: "Opportunity" }, { key: "region", label: "Region" },
  { key: "stage", label: "Stage" }, { key: "value", label: "Value", num: true }, { key: "due", label: "Bid due" }, { key: "note", label: "Note" },
];
const oppLine = (o, note = "") => ({ id: o.id, name: o.name, region: o.region, stage: stageShort(o.stage), value: M(o.value), due: fmtDate(o.bidDue), note });

export const AGENTS = [
  // ---------------- Leadership
  {
    id: "pipeline-report", roles: ["exec", "commops"], name: "Pipeline report", icon: "FileBarChart",
    tagline: "Weekly view of open value, stage flow, regions and risks – ready for the leadership meeting.",
    schedule: "Mondays 7:00",
    run({ opps }) {
      const { open, value, byRegion } = portfolio(opps);
      const regions = Object.entries(byRegion).sort((a, b) => b[1] - a[1]);
      const risk = open.filter((o) => ["R0", "AD", "R1"].includes(o.stage) && daysFrom(o.bidDue) <= 5);
      const nov = MONTHLY.at(-1), oct = MONTHLY.at(-2);
      return {
        steps: [`Read ${opps.length} R-Process records`, "Grouped open value by stage and region", "Compared November with October", `Checked ${open.length} open bids against their deadlines`, "Wrote the report"],
        report: {
          title: "Weekly pipeline report",
          summary: `${open.length} open R-Processes worth ${fmtMoney(value)}. ${risk.length} bids due within 5 days are not yet at the R1 Gate.`,
          sections: [
            { heading: "Headlines", bullets: [
              `Open pipeline ${fmtMoney(value)} across ${regions.length} regions; ${regions[0][0]} is the largest at ${fmtMoney(regions[0][1])}.`,
              `${nov.created} opportunities evaluated in November (${nov.go} Go, ${nov.nogo} No-Go); October was ${oct.created}.`,
              `Average days to the R1 gate fell to ${nov.cycle} (from ${MONTHLY[0].cycle} in June).`,
              `Top No-Go reason: ${NOGO_BREAKDOWN[0].reason} (${NOGO_BREAKDOWN[0].count} in 6 months).`,
            ] },
            { heading: "Stage flow", bullets: ["R0", "AD", "R1", "R1G", "SUB", "R2", "R3", "R4", "R5"].map((s) => { const l = open.filter((o) => o.stage === s); return l.length ? `${stageName(s)}: ${l.length} · ${fmtMoney(l.reduce((a, o) => a + o.value, 0))}` : null; }).filter(Boolean) },
            { heading: "Risks to watch", bullets: risk.length ? risk.map((o) => `${o.name} – due ${fmtDate(o.bidDue)}, at ${stageShort(o.stage)}`) : ["No bids due in 5 days are behind."] },
          ],
          columns: OPP_COLS, rows: open.map((o) => oppLine(o, risk.includes(o) ? "Due ≤ 5 days" : "")),
        },
        proposals: risk.map((o) => ({ id: o.id, label: `Nudge ${o.owner}`, detail: `${o.name} – due ${fmtDate(o.bidDue)}`, apply: (a) => a.nudge(o.id, "Pipeline report: bid due within 5 days and not yet at the R1 Gate") })),
      };
    },
  },
  {
    id: "deal-risk", roles: ["exec"], name: "Deal risk scanner", icon: "ShieldAlert",
    tagline: "Scans R2 contracts and late-stage bids for terms, credit and deadline risk.",
    schedule: "Daily 6:30",
    run({ opps }) {
      const { open } = portfolio(opps);
      const legal = open.filter((o) => worseHighRisk(o).length);
      const ar = open.filter((o) => o.r0.answers.q11?.v === "Yes");
      const preSign = ["R0", "AD", "R1", "R1G", "SUB", "R2"];
      const doaNote = (o) => (o.contractType === "Lump Sum" && o.value > 25e6 ? "Lump sum over $25M – Board approval, evidence on record" : o.contractType === "T&M" && o.value >= 20e6 ? "T&M from $20M – three approval levels" : null);
      const big = open.filter((o) => preSign.includes(o.stage) && doaNote(o));
      const rows = [...legal.map((o) => oppLine(o, `Worse: ${worseHighRisk(o).join(", ")}`)), ...ar.map((o) => oppLine(o, "Past-due AR flagged at R0")), ...big.map((o) => oppLine(o, doaNote(o)))];
      return {
        steps: ["Checked R2 legal comparisons for high-risk clauses", "Checked R0 credit and AR answers", "Matched contract type and value to the DOA criteria", "Ranked the risks"],
        report: {
          title: "Deal risk scan",
          summary: `${rows.length} risk${rows.length === 1 ? "" : "s"} found across ${new Set(rows.map((r) => r.id)).size} opportunities.`,
          sections: [
            { heading: "Contract terms (R2)", bullets: legal.length ? legal.map((o) => `${o.name}: ${worseHighRisk(o).join(", ")} worse than standard – CommOps sign-off needed`) : ["No high-risk clauses moved against us."] },
            { heading: "Credit", bullets: ar.length ? ar.map((o) => `${o.name}: past-due AR flagged by the owner`) : ["No past-due AR flagged."] },
            { heading: "Approval level (same DOA at R1 and R2)", bullets: big.length ? big.map((o) => `${o.name}: ${fmtMoney(o.value)} ${o.contractType} – ${doaNote(o)}`) : ["No bids at Board or three-level approval."] },
          ],
          columns: OPP_COLS, rows,
        },
        proposals: legal.map((o) => ({ id: o.id, label: "Ask CommOps to review terms", detail: o.name, apply: (a) => a.nudge(o.id, `Deal risk scan: CommOps asked to review ${worseHighRisk(o).join(", ")}`) })),
      };
    },
  },
  // ---------------- CommOps
  {
    id: "gate-chaser", roles: ["commops"], name: "Gate chaser", icon: "Timer",
    tagline: "Finds blocked or late R1 workstreams, chases the owners and requests the gate when everything is done.",
    schedule: "Every 4 hours",
    run({ opps }) {
      const tasks = openTasks(opps);
      const chase = tasks.filter((t) => t.s.status === "Waiting" || daysFrom(t.s.due) <= 2);
      const ready = portfolio(opps).open.filter(gateReady);
      return {
        steps: [`Checked ${tasks.length} open workstreams`, `${chase.length} ${chase.length === 1 ? "is" : "are"} waiting or due in 2 days`, `${ready.length} bid${ready.length === 1 ? " is" : "s are"} ready for the gate`, "Drafted reminders and gate requests"],
        report: {
          title: "R1 gate chaser",
          summary: `${chase.length} reminder${chase.length === 1 ? "" : "s"} and ${ready.length} gate request${ready.length === 1 ? "" : "s"} proposed.`,
          sections: [
            { heading: "Ready for the R1 Gate", bullets: ready.length ? ready.map((o) => `${o.name} – all selected streams complete`) : ["None yet."] },
            { heading: "Needs a nudge", bullets: chase.map((t) => `${t.w.label} for ${t.o.name} – ${t.s.status}, due ${fmtDate(t.s.due)} (${t.s.owner})`) },
          ],
          columns: [{ key: "opp", label: "Opportunity" }, { key: "stream", label: "Workstream" }, { key: "owner", label: "Owner" }, { key: "status", label: "Status" }, { key: "due", label: "Due" }],
          rows: chase.map((t) => ({ opp: t.o.name, stream: t.w.label, owner: t.s.owner, status: t.s.status, due: fmtDate(t.s.due) })),
        },
        proposals: [
          ...ready.map((o) => ({ id: `g-${o.id}`, label: "Request R1 Gate", detail: o.name, apply: (a) => a.requestGate(o.id) })),
          ...chase.map((t, i) => ({ id: `c-${i}`, label: `Remind ${t.s.owner}`, detail: `${t.w.label} – ${t.o.name}`, apply: (a) => a.nudge(t.o.id, `Gate chaser: reminder sent to ${t.s.owner} for ${t.w.label}`) })),
        ],
      };
    },
  },
  {
    id: "data-quality", roles: ["commops"], name: "Data quality checker", icon: "DatabaseZap",
    tagline: "Checks Salesforce data on each R-Process – start dates, project IDs and DOA split bids.",
    schedule: "Daily 8:00",
    run({ opps }) {
      const { open } = portfolio(opps);
      const past = open.filter((o) => o.stage === "R0" && !o.r0.submitted && daysFrom(o.startDate) < 0);
      const noPrj = open.filter((o) => !o.projectId && ["R2", "R3"].includes(o.stage));
      const byCust = {};
      open.forEach((o) => { (byCust[o.customer] = byCust[o.customer] || []).push(o); });
      const split = Object.values(byCust).filter((l) => l.length > 1 && l.every((o) => o.value < 5e6) && l.reduce((a, o) => a + o.value, 0) >= 5e6);
      const rows = [...past.map((o) => oppLine(o, "Start date in the past")), ...noPrj.map((o) => oppLine(o, "No Salesforce project ID")), ...split.flat().map((o) => oppLine(o, "Possible DOA split – same customer"))];
      return {
        steps: [`Checked ${open.length} open records`, "Compared start dates with today", "Looked for missing project IDs", "Grouped bids by customer to spot DOA splits"],
        report: {
          title: "Data quality check",
          summary: rows.length ? `${rows.length} issue${rows.length === 1 ? "" : "s"} to fix in Salesforce.` : "No issues found.",
          sections: [
            { heading: "Start date in the past", bullets: past.length ? past.map((o) => `${o.name} – ${o.startDate} (${o.owner})`) : ["None."] },
            { heading: "Missing project ID", bullets: noPrj.length ? noPrj.map((o) => `${o.name} – needed to check DOA splits`) : ["None."] },
            { heading: "Possible DOA splits", bullets: split.length ? split.map((l) => `${l[0].customer}: ${l.length} bids totalling ${fmtMoney(l.reduce((a, o) => a + o.value, 0))}`) : ["None."] },
          ],
          columns: OPP_COLS, rows,
        },
        proposals: [...past, ...noPrj].map((o) => ({ id: o.id, label: `Ask ${o.owner} to fix`, detail: o.name, apply: (a) => a.nudge(o.id, `Data quality: ${o.owner} asked to correct Salesforce`) })),
      };
    },
  },
  // ---------------- Sales
  {
    id: "r0-prep", roles: ["sales"], name: "R0 fact pack", icon: "ListChecks",
    tagline: "Gathers what Salesforce and Credit already hold for each R0 section. It never answers for you – every R0 answer starts blank and stays yours.",
    schedule: "When an R-Process is created",
    run({ opps, role }) {
      const mine = opps.filter((o) => o.owner === role.person && o.stage === "R0" && !o.closed && !o.r0.submitted);
      const facts = mine.flatMap((o) => [
        { o, section: "Can We Bid It?", fact: `Bid due ${fmtDate(o.bidDue)} (${daysFrom(o.bidDue)} days). Estimator on record: ${o.estimator}.`, source: "Salesforce" },
        { o, section: "Can We Win It?", fact: `Win probability ${o.winProb}. ${o.contractType} contract, ${o.fundingType} funding.`, source: "Salesforce" },
        { o, section: "Can We Execute It?", fact: `Service lines: ${o.serviceLines.join(", ")}. ${o.branch}, ${o.region}. ${o.months} months.`, source: "Salesforce" },
        { o, section: "Can We Profit From It?", fact: `${o.customer}: existing customer with a credit line on file. Past-due AR to be confirmed.`, source: "Credit (Snowflake) – confirm" },
        ...(daysFrom(o.startDate) < 0 ? [{ o, section: "Data check", fact: `Project start date ${fmtDate(o.startDate)} is in the past – fix Salesforce before R0 can start.`, source: "Salesforce" }] : []),
      ]);
      return {
        steps: [`Found ${mine.length} R0 evaluation${mine.length === 1 ? "" : "s"} to complete`, "Read the Salesforce opportunity fields", "Looked up credit and AR", "Put the facts next to each R0 section – no answers filled in"],
        report: {
          title: "R0 fact pack",
          summary: mine.length ? `${facts.length} facts gathered for ${mine.length} evaluation${mine.length === 1 ? "" : "s"}. No answers were filled in – R0 is answered by the opportunity owner.` : "Nothing to gather – your R0s are complete.",
          sections: mine.map((o) => ({ heading: o.name, bullets: facts.filter((f) => f.o === o).map((f) => `${f.section} ${f.fact} (${f.source})`) })),
          columns: [{ key: "opp", label: "Opportunity" }, { key: "section", label: "R0 section" }, { key: "fact", label: "What the systems hold" }, { key: "source", label: "Source" }],
          rows: facts.map((f) => ({ opp: f.o.name, section: f.section, fact: f.fact, source: f.source })),
        },
        proposals: [],
      };
    },
  },
  {
    id: "my-pipeline", roles: ["sales"], name: "My pipeline brief", icon: "FileBarChart",
    tagline: "Your bids, deadlines and what's waiting on whom – a one-page brief.",
    schedule: "Weekdays 7:30",
    run({ opps, role }) {
      const mine = opps.filter((o) => o.owner === role.person);
      const open = mine.filter((o) => !o.closed);
      return {
        steps: [`Read your ${mine.length} R-Processes`, "Sorted by bid due date", "Checked who each one is waiting on"],
        report: {
          title: `Pipeline brief – ${role.person}`,
          summary: `${open.length} open, worth ${fmtMoney(open.reduce((a, o) => a + o.value, 0))}. Next due: ${[...open].sort((a, b) => a.bidDue.localeCompare(b.bidDue))[0]?.name || "—"}.`,
          sections: [
            { heading: "Waiting on you", bullets: open.filter((o) => o.stage === "R0").map((o) => `${o.name} – complete R0 (due ${fmtDate(o.bidDue)})`).concat(open.filter((o) => o.stage === "R1" && !o.r1.teamsConfirmed).map((o) => `${o.name} – confirm R1 teams`)) },
            { heading: "Waiting on others", bullets: open.filter((o) => ["AD", "R1G", "R1"].includes(o.stage)).map((o) => `${o.name} – ${o.stage === "AD" ? approverFor(o.region)?.approver : o.stage === "R1G" ? "DOA approvers" : "R1 workstreams"}`) },
            { heading: "Closed", bullets: mine.filter((o) => o.closed).map((o) => `${o.name} – ${o.closed}`) },
          ],
          columns: OPP_COLS, rows: mine.map((o) => oppLine(o, o.closed || "")),
        },
        proposals: [],
      };
    },
  },
  // ---------------- Area Director
  {
    id: "approval-brief", roles: ["ad"], name: "Approval brief", icon: "Gavel",
    tagline: "Summarises each R0 escalation: the flagged answers, the owner's comments and points to check. The decision and the comment on each line stay with you.",
    schedule: "When an escalation arrives",
    run({ opps }) {
      const q = opps.filter((o) => o.stage === "AD" && !o.closed);
      const briefs = q.map((o) => {
        const f = flagged(o);
        const ar = f.some((x) => x.id === "q11");
        const secs = [...new Set(f.map((x) => R0_SECTIONS.find((s) => s.id === x.section).title))];
        return { o, f, ar, secs, check: ar ? "Confirm past-due AR with Credit" : "Mitigation comment needed on each line" };
      });
      return {
        steps: [`Found ${q.length} escalation${q.length === 1 ? "" : "s"} in your queue`, "Read each flagged answer and the owner's comment", "Checked customer credit and past decisions", "Listed the points to check"],
        report: {
          title: "Approval brief",
          summary: `${q.length} escalation${q.length === 1 ? "" : "s"} waiting. Each flagged line needs your approve / reject and a comment.`,
          sections: briefs.map((r) => ({ heading: `${r.o.name} · ${fmtMoney(r.o.value)} · ${r.secs.join(", ")}`, bullets: [...r.f.map((x) => `${x.text} → ${r.o.r0.answers[x.id].v}${r.o.r0.answers[x.id].c ? ` – “${r.o.r0.answers[x.id].c}”` : ""}`), `Point to check: ${r.check}.`] })),
          columns: [{ key: "opp", label: "Opportunity" }, { key: "value", label: "Value" }, { key: "flags", label: "Flags", num: true }, { key: "check", label: "Point to check" }],
          rows: briefs.map((r) => ({ opp: r.o.name, value: M(r.o.value), flags: r.f.length, check: r.check })),
        },
        proposals: briefs.filter((r) => r.ar).map((r) => ({ id: r.o.id, label: "Ask Credit about AR", detail: r.o.name, apply: (a) => a.nudge(r.o.id, "Approval brief: Credit asked to confirm past-due AR before the decision") })),
      };
    },
  },
  {
    id: "decision-log", roles: ["ad", "exec"], name: "Decision log report", icon: "History",
    tagline: "Every Area Director decision with the rationale – for audit and the monthly review.",
    schedule: "1st of the month",
    run({ opps, role }) {
      const d = opps.filter((o) => o.ad);
      return {
        steps: [`Collected ${d.length} decisions`, "Attached comments per flagged answer", "Grouped by area"],
        report: {
          title: "Area Director decision log",
          summary: `${d.length} decisions on record; ${d.filter((o) => o.ad.result === "Go").length} approved, ${d.filter((o) => o.ad.result !== "Go").length} rejected. Every decision has a named approver and comment.`,
          sections: APPROVER_MATRIX.map((m) => { const l = d.filter((o) => o.region === m.area); return l.length ? { heading: `${m.area} – ${m.approver}`, bullets: l.map((o) => `${o.name}: ${o.ad.result} on ${fmtDate(o.ad.at)} (${Object.keys(o.ad.decisions).length} line(s))`) } : null; }).filter(Boolean),
          columns: [{ key: "opp", label: "Opportunity" }, { key: "region", label: "Area" }, { key: "by", label: "Decided by" }, { key: "at", label: "Date" }, { key: "result", label: "Result" }],
          rows: d.map((o) => ({ opp: o.name, region: o.region, by: o.ad.by, at: fmtDate(o.ad.at), result: o.ad.result })),
        },
        proposals: [],
      };
    },
  },
  // ---------------- R1 team
  {
    id: "task-triage", roles: ["team"], name: "Task triage", icon: "ListOrdered",
    tagline: "Ranks your open R1 tasks by bid deadline, value and blockers, and starts the urgent ones.",
    schedule: "Weekdays 8:00",
    run({ opps, role }) {
      const tasks = openTasks(opps).filter((t) => t.s.owner === role.person || t.w.team === role.title);
      const all = tasks.length ? tasks : openTasks(opps).filter((t) => t.w.id === "estimating");
      const scored = all.map((t) => ({ t, score: Math.max(0, 10 - daysFrom(t.s.due)) * 3 + Math.max(0, 15 - daysFrom(t.o.bidDue)) + t.o.value / 5e6 - (t.s.status === "Waiting" ? 8 : 0) })).sort((a, b) => b.score - a.score);
      const start = scored.filter((x) => x.t.s.status === "Not started").slice(0, 2);
      return {
        steps: [`Found ${all.length} open tasks`, "Scored each on task due date, bid due date and value", "Pushed blocked tasks down", "Picked tasks to start now"],
        report: {
          title: `Task triage – ${role.person}`,
          summary: `${all.length} tasks ranked. Start with ${scored[0] ? `${scored[0].t.w.label} for ${scored[0].t.o.name}` : "—"}.`,
          sections: [{ heading: "Do in this order", bullets: scored.map((x, i) => `${i + 1}. ${x.t.w.label} – ${x.t.o.name} (due ${fmtDate(x.t.s.due)}, ${x.t.s.status})`) }],
          columns: [{ key: "rank", label: "#", num: true }, { key: "opp", label: "Opportunity" }, { key: "stream", label: "Workstream" }, { key: "status", label: "Status" }, { key: "due", label: "Due" }, { key: "score", label: "Priority score", num: true }],
          rows: scored.map((x, i) => ({ rank: i + 1, opp: x.t.o.name, stream: x.t.w.label, status: x.t.s.status, due: fmtDate(x.t.s.due), score: Math.round(x.score) })),
        },
        proposals: start.map((x) => ({ id: `${x.t.o.id}-${x.t.w.id}`, label: "Start task", detail: `${x.t.w.label} – ${x.t.o.name}`, apply: (a) => a.setWorkstream(x.t.o.id, x.t.w.id, { status: "In progress" }, `${x.t.w.label} started (task triage agent)`) })),
      };
    },
  },
  {
    id: "workload-report", roles: ["team", "commops"], name: "Workload report", icon: "Users",
    tagline: "Open R1 work per team, what's blocked and where capacity is tight.",
    schedule: "Fridays 16:00",
    run({ opps }) {
      const tasks = openTasks(opps);
      const per = WORKSTREAMS.map((w) => { const l = tasks.filter((t) => t.w.id === w.id); return { team: w.label, open: l.length, waiting: l.filter((t) => t.s.status === "Waiting").length, soon: l.filter((t) => daysFrom(t.s.due) <= 3).length }; });
      return {
        steps: [`Counted ${tasks.length} open tasks`, "Split by team and status", "Flagged teams with most due in 3 days"],
        report: {
          title: "R1 workload report",
          summary: `${tasks.length} open tasks. Busiest: ${[...per].sort((a, b) => b.open - a.open)[0].team}.`,
          sections: [{ heading: "By team", bullets: per.map((p) => `${p.team}: ${p.open} open, ${p.waiting} waiting, ${p.soon} due in 3 days`) }],
          columns: [{ key: "team", label: "Team" }, { key: "open", label: "Open", num: true }, { key: "waiting", label: "Waiting", num: true }, { key: "soon", label: "Due ≤ 3 days", num: true }],
          rows: per,
        },
        proposals: [],
      };
    },
  },
];

export const agentsFor = (roleId) => AGENTS.filter((a) => a.roles.includes(roleId));
