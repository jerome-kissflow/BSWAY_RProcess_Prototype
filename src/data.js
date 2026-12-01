// Demo data for the R-Process prototype. All people, customers and figures are fictional.

export const TODAY = new Date("2026-12-01T09:00:00");

export const ROLES = [
  { id: "exec", label: "Leadership", person: "Dana Whitfield", title: "SVP Commercial" },
  { id: "commops", label: "CommOps", person: "Priya Raman", title: "Commercial Operations Lead" },
  { id: "sales", label: "Sales Rep", person: "Marcus Hale", title: "Opportunity Owner" },
  { id: "ad", label: "Area Director", person: "Laura Bennett", title: "Area Director, Gulf" },
  { id: "team", label: "R1 Team", person: "Omar Vance", title: "Central Estimating" },
];

export const STAGES = [
  { id: "R0", label: "Opportunity Evaluation", short: "R0" },
  { id: "AD", label: "Area Director Review", short: "R0 · AD" },
  { id: "R1", label: "Bid Preparation", short: "R1" },
  { id: "R1G", label: "Approval to Submit", short: "R1 Gate" },
  { id: "R2", label: "Contract Review", short: "R2" },
  { id: "R3", label: "Internal Handover", short: "R3" },
  { id: "R4", label: "Internal Kickoff", short: "R4" },
  { id: "R5", label: "Customer Kickoff", short: "R5" },
];
export const CLOSED = { NOGO: "No-Go", LOST: "Lost", DONE: "Complete" };

// R0 questionnaire. `flag` is the answer that needs attention (Yes for four of them).
export const R0_SECTIONS = [
  {
    id: "bid", title: "Can We Bid It?", sub: "Bidability", rule: "stop",
    rule_text: "Any flagged answer stops the opportunity (No-Go).",
    questions: [
      { id: "q1", text: "Do we have the estimating capacity?", help: "Is there an available estimator?", flag: "No" },
      { id: "q2", text: "Do we have sufficient time?", help: "Do we have enough time to produce an accurate bid?", flag: "No" },
      { id: "q3", text: "Do we have sufficient information?", help: "Do we have complete scope information?", flag: "No" },
    ],
  },
  {
    id: "win", title: "Can We Win It?", sub: "Winability", rule: "ad", context: "winProb",
    rule_text: "Flagged answers go to the Area Director.",
    questions: [
      { id: "q4", text: "Does the customer typically self-perform the total project?", help: "Customers who self-perform often use our bid only as a price check.", flag: "Yes" },
      { id: "q5", text: "Can we submit a competitive price based on labor, materials and fleet needs?", help: "Is the customer purely price-driven, outside our brand strategy?", flag: "No" },
      { id: "q6", text: "Is the project timeline well established?", help: "", flag: "No" },
    ],
  },
  {
    id: "exec", title: "Can We Execute It?", sub: "Execution Ability", rule: "ad", context: "serviceLines",
    rule_text: "Flagged answers go to the Area Director.",
    questions: [
      { id: "q7", text: "Do we have the labor capacity in the market?", help: "", flag: "No" },
      { id: "q8", text: "Do we have the technical expertise in the market?", help: "Check the service lines on this opportunity.", flag: "No" },
      { id: "q9", text: "Do we have the product / solution in the market?", help: "Includes fleet availability. Is this a product we want to keep offering here?", flag: "No" },
    ],
  },
  {
    id: "profit", title: "Can We Profit From It?", sub: "Profitability", rule: "ad",
    rule_text: "Flagged answers go to the Area Director.",
    questions: [
      { id: "q10", text: "Does the customer have good credit?", help: "", flag: "No" },
      { id: "q11", text: "Is there any past due AR?", help: "", flag: "Yes" },
      { id: "q12", text: "Can we price this at a sufficient margin?", help: "Is the customer's price point in line with our cost structure and margin targets?", flag: "No" },
      { id: "q13", text: "Are there significant execution risks to profitability?", help: "Overtime, rework, scope ambiguity.", flag: "Yes" },
      { id: "q14", text: "Are there significant terms risks to profitability?", help: "Indemnity, pay-when-paid, audit rights.", flag: "Yes" },
      { id: "q15", text: "Will this scope allow for change orders / modifications?", help: "Scope additions, price escalation.", flag: "No" },
      { id: "q16", text: "Do we have the administrative capacity to manage this project?", help: "Billing complexity, PM system admin, branch admin capacity.", flag: "No" },
    ],
  },
];
export const ALL_QUESTIONS = R0_SECTIONS.flatMap((s) => s.questions.map((q) => ({ ...q, section: s.id, rule: s.rule })));

export const APPROVER_MATRIX = [
  { area: "Gulf", level: "Area Director", approver: "Laura Bennett", delegate: "Kevin Ortiz" },
  { area: "East OS", level: "Area VP", approver: "Samuel Brooks", delegate: "Nina Patel" },
  { area: "East Union", level: "Area Manager", approver: "Grace Liu", delegate: "Tom Becker" },
  { area: "West OS", level: "Area Director", approver: "Daniel Reyes", delegate: "Hannah Cole" },
  { area: "West Union", level: "Area Manager", approver: "Isaac Turner", delegate: "Maya Singh" },
  { area: "Canada", level: "Area VP", approver: "Claire Dubois", delegate: "Ryan McKay" },
  { area: "Specialty Services", level: "Area Director", approver: "Victor Hughes", delegate: "Elena Ross" },
];

export const WORKSTREAMS = [
  { id: "estimating", label: "Estimating", team: "Central Estimating", output: "Priced scope + attachments", icon: "Calculator" },
  { id: "engineering", label: "Engineering", team: "Engineering", output: "Design / concept / BOM", icon: "DraftingCompass", optional: true },
  { id: "fleet", label: "Fleet (with Engineering)", team: "Fleet", output: "Fleet plan & verification", icon: "Truck" },
  { id: "credit", label: "Credit", team: "Finance – Credit", output: "Credit decision & limit", icon: "CreditCard" },
  { id: "legal", label: "Legal Disposition", team: "Legal", output: "T&C scorecard → legal risks", icon: "Scale" },
  { id: "bonding", label: "Bonding", team: "Finance – Credit", output: "Bonding capacity confirmed", icon: "ShieldCheck" },
];

export const CLARIFICATIONS = [
  { id: "C-101", group: "General", text: "This proposal is valid for 30 days from the date of submittal.", rule: "mandatory" },
  { id: "C-114", group: "Financial, Warranty, LDs", text: "No liquidated damages are included in this proposal.", rule: "mandatory" },
  { id: "C-120", group: "Financial, Warranty, LDs", text: "Payment is due thirty (30) days from the date of invoice.", rule: "mandatory" },
  { id: "C-133", group: "Bonding / LOC", text: "This proposal does not include a performance or payment bond.", rule: "suggested" },
  { id: "C-147", group: "Escalation", text: "Labor rates are subject to escalation for changes to statutory burdens.", rule: "suggested" },
  { id: "C-152", group: "Scaffold Rental", text: "Rental is billed from erection to the notice of dismantle (red tag).", rule: "suggested" },
  { id: "C-168", group: "Site Conditions", text: "Pricing assumes unrestricted access to the work area during normal working hours.", rule: "suggested" },
  { id: "C-175", group: "Insulation", text: "Removal and disposal of asbestos-containing material is excluded.", rule: "suggested" },
];

const people = ["Marcus Hale", "Jenna Cruz", "Tobias Reed", "Alicia Moreno", "Ben Carter", "Sofia Lind"];
const estimators = ["Omar Vance", "Rita Kim", "Paul Grant"];

const BASE = [
  // name, customer, region, branch, value(M), contract, funding, job, lines, winProb, stage, extra
  ["Data Center Campus – Phase 2", "Northstar Data Centers", "Gulf", "Houston Industrial", 104.0, "Lump Sum", "Capital", "New Build", ["Scaffold", "Insulation", "Heat Tracing"], "High", "R1"],
  ["Refinery Turnaround 2027", "Coastal Petrochem", "Gulf", "Baton Rouge", 38.5, "T&M", "Turnaround", "Turnaround", ["Scaffold", "Insulation", "Coatings"], "High", "R1G"],
  ["LNG Train 3 Access", "Bayline LNG", "Gulf", "Lake Charles", 22.0, "Unit Rate", "Capital", "New Build", ["Scaffold", "Motorized Access"], "Medium", "AD"],
  ["Hospital Tower Facade", "Mercy Health Systems", "East OS", "Atlanta Commercial", 6.4, "Lump Sum", "Capital", "Commercial", ["Scaffold", "Motorized Access"], "Medium", "R0"],
  ["Paper Mill Boiler Rebuild", "Evergreen Paper Co.", "East Union", "Charlotte", 4.2, "T&M", "Maintenance", "Maintenance", ["Refractory", "Insulation"], "High", "R2"],
  ["Chemical Plant Maintenance MSA", "Riverbend Chemicals", "Gulf", "Freeport", 12.8, "T&M", "Maintenance", "Maintenance", ["Scaffold", "Insulation"], "High", "R3"],
  ["Stadium Renovation", "Metro Sports Authority", "West OS", "Phoenix Commercial", 9.1, "Lump Sum", "Capital", "Commercial", ["Scaffold"], "Low", "R0"],
  ["Pipeline Station Coatings", "Prairie Midstream", "Canada", "Edmonton", 3.6, "Unit Rate", "Maintenance", "Maintenance", ["Coatings"], "Medium", "R1"],
  ["Power Plant Outage", "Summit Power", "West Union", "Salt Lake City", 7.9, "T&M", "Turnaround", "Turnaround", ["Scaffold", "Insulation", "Refractory"], "High", "R4"],
  ["Battery Plant Fit-out", "Volta Cell Manufacturing", "East OS", "Nashville", 18.3, "Lump Sum", "Capital", "New Build", ["Scaffold", "Fireproofing"], "Medium", "NOGO"],
  ["Bridge Rehabilitation", "State DOT District 4", "East Union", "Pittsburgh", 5.5, "Unit Rate", "Capital", "Infrastructure", ["Scaffold", "Coatings"], "Low", "AD"],
  ["Oil Sands Upgrader Turnaround", "Northern Bitumen", "Canada", "Fort McMurray", 27.4, "T&M", "Turnaround", "Turnaround", ["Scaffold", "Insulation", "Heat Tracing"], "Medium", "R1"],
  ["Pharma Cleanroom Expansion", "Helix BioPharma", "East OS", "Raleigh", 2.9, "Lump Sum", "Capital", "Commercial", ["Scaffold"], "High", "R5"],
  ["Aluminium Smelter Relining", "Granite Metals", "Specialty Services", "Specialty – Refractory", 11.2, "Lump Sum", "Maintenance", "Maintenance", ["Refractory"], "Medium", "R1"],
  ["Airport Terminal Expansion", "Skyport Authority", "West OS", "Denver Commercial", 15.7, "Lump Sum", "Capital", "Commercial", ["Scaffold", "Motorized Access"], "Medium", "R0"],
  ["Ethylene Cracker Insulation", "Coastal Petrochem", "Gulf", "Baytown", 8.8, "T&M", "Capital", "New Build", ["Insulation", "Heat Tracing"], "High", "LOST"],
];

const NOGO_REASONS = ["No estimating capacity", "Customer self-performs", "Insufficient margin", "Incomplete scope", "Past due AR"];

function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
const iso = (d) => d.toISOString().slice(0, 10);

function answersFor(kind, seed) {
  // kind: "clean" | "flagged" | "nobid" | "partial"
  const a = {};
  ALL_QUESTIONS.forEach((q, i) => {
    const good = q.flag === "Yes" ? "No" : "Yes";
    a[q.id] = { v: good, c: "" };
    if (kind === "partial" && i > 6) delete a[q.id];
  });
  if (kind === "flagged") {
    a.q5 = { v: "No", c: "Customer asked for a price at least 12% under our last award on this site." };
    a.q13 = { v: "Yes", c: "Winter work in an elevated area – productivity risk and possible overtime." };
    if (seed % 2) a.q11 = { v: "Yes", c: "$184K past due over 60 days on the previous project." };
  }
  if (kind === "nobid") a.q1 = { v: "No", c: "Both central estimators are committed to the Q1 turnarounds." };
  return a;
}

function stageIndex(s) { return STAGES.findIndex((x) => x.id === s); }

function workstreamsFor(stage, seed) {
  const idx = stageIndex(stage);
  const ws = {};
  WORKSTREAMS.forEach((w, i) => {
    let status = "Not started";
    if (idx > 2) status = "Complete";
    else if (idx === 2) status = ["Complete", "In progress", "In progress", "Complete", "Waiting", "Not started"][(i + seed) % 6];
    if (w.id === "engineering" && seed % 3 === 0) status = "Not required";
    ws[w.id] = {
      status,
      owner: { estimating: estimators[seed % 3], engineering: "Ana Ruiz", fleet: "Fleet Desk", credit: "Credit Team", legal: "Legal Team", bonding: "Credit Team" }[w.id],
      due: iso(addDays(TODAY, 2 + ((i + seed) % 6))),
      note: status === "Complete" ? w.output : status === "Waiting" ? "Waiting on customer documents" : "",
    };
  });
  return ws;
}

function makeFinancials(valueM, months, seed) {
  const rev = valueM * 1e6;
  const mix = { rental: 0.28, labor: 0.46, materials: 0.12, equipment: 0.06, subcontract: 0.08 };
  const gp = { rental: 0.42, labor: 0.17, materials: 0.2, equipment: 0.22, subcontract: 0.06 };
  const lines = Object.keys(mix).map((k) => ({ key: k, revenue: rev * mix[k], gpPct: gp[k] + ((seed % 5) - 2) * 0.006 }));
  lines.forEach((l) => { l.gp = l.revenue * l.gpPct; l.cost = l.revenue - l.gp; });
  const cgp = lines.reduce((s, l) => s + l.gp, 0);
  const oh = rev * 0.068;
  return {
    lines, revenue: rev, cgp, cgpPct: cgp / rev, ebitda: cgp - oh, ebitdaPct: (cgp - oh) / rev,
    dso: 62 + (seed % 4) * 7, dsoTarget: 65, retention: 0.05, mobilization: 0.1,
    kpis: [
      { k: "CGP %", contract: cgp / rev, target: 0.24 },
      { k: "LGP %", contract: gp.labor, target: 0.155 },
      { k: "EBITDA %", contract: (cgp - oh) / rev, target: 0.15 },
      { k: "ERR %", contract: 0.031 + (seed % 3) * 0.002, target: 0.028 },
    ],
    months,
  };
}

// Curves for the Schedule of Values concept: ramp up, plateau, ramp down (not flat averages)
export function curve(months, peak, shape = "bell") {
  return Array.from({ length: months }, (_, i) => {
    const t = (i + 0.5) / months;
    const v = shape === "bell" ? Math.sin(Math.PI * t) ** 1.4 : Math.min(1, t * 3, (1 - t) * 3);
    return Math.round(peak * v);
  });
}

export function cashflow(fin) {
  const m = fin.months;
  const cost = curve(m, 1000, "bell").map((v) => v + 120); // never fully idle mid-job
  const sum = cost.reduce((a, b) => a + b, 0) || 1;
  const totalCost = fin.revenue - fin.cgp;
  const lag = Math.max(1, Math.round(fin.dso / 30));
  let cum = 0;
  const rows = [];
  for (let i = 0; i < m + lag; i++) {
    const c = i < m ? (cost[i] / sum) * totalCost : 0;
    const billedIdx = i - lag;
    let p = billedIdx >= 0 && billedIdx < m ? (cost[billedIdx] / sum) * fin.revenue * (1 - fin.retention) : 0;
    if (i === 0) p += fin.revenue * fin.mobilization * 0;
    if (i === m + lag - 1) p += fin.revenue * fin.retention; // retention released at the end
    cum += p - c;
    rows.push({ month: `M${i + 1}`, cost: -Math.round(c), payment: Math.round(p), net: Math.round(p - c), cumulative: Math.round(cum) });
  }
  return rows;
}

export function buildOpportunities() {
  return BASE.map((b, i) => {
    const [name, customer, region, branch, valueM, contract, funding, job, lines, winProb, stageRaw] = b;
    const closed = ["NOGO", "LOST"].includes(stageRaw);
    const stage = closed ? (stageRaw === "NOGO" ? "R0" : "R1G") : stageRaw;
    const months = 9 + ((i * 5) % 16);
    const start = addDays(TODAY, stageRaw === "R0" || stageRaw === "AD" ? 25 + i * 6 : -60 + i * 9);
    const created = addDays(TODAY, -12 - i * 3);
    const idx = stageIndex(stage);
    const opp = {
      id: `RP-${1040 + i}`,
      oppNo: String(1290793 + i * 137),
      sfId: `0065g00000${(184213 + i * 7919).toString(36).toUpperCase().padStart(5, "X")}AAB`.slice(0, 18),
      name, customer, region, branch, value: valueM * 1e6, contractType: contract, fundingType: funding, jobType: job,
      serviceLines: lines, winProb, months,
      startDate: iso(i === 6 ? addDays(TODAY, -9) : start),
      bidDue: iso(addDays(TODAY, 3 + ((i * 4) % 20))),
      created: iso(created),
      owner: people[i % people.length],
      estimator: estimators[i % 3],
      stage,
      closed: closed ? (stageRaw === "NOGO" ? CLOSED.NOGO : CLOSED.LOST) : null,
      noGoReason: stageRaw === "NOGO" ? "No estimating capacity" : null,
      r0: { answers: {}, submitted: null, outcome: null },
      ad: null,
      r1: { workstreams: workstreamsFor(stage, i), bidPlan: {} },
      fin: makeFinancials(valueM, months, i),
      audit: [{ at: iso(created), who: "Salesforce", what: "R-Process created from qualifying opportunity" }],
    };
    if (stage === "R0" && !closed) opp.r0.answers = answersFor(i === 3 ? "partial" : "partial", i);
    if (i === 6) opp.r0.answers = {};
    if (stageRaw === "NOGO") {
      opp.r0 = { answers: answersFor("nobid", i), submitted: iso(addDays(created, 2)), outcome: "No-Go" };
      opp.audit.push({ at: opp.r0.submitted, who: opp.owner, what: "R0 submitted – Can We Bid It: No → No-Go" });
    }
    if (stage === "AD") {
      opp.r0 = { answers: answersFor("flagged", i), submitted: iso(addDays(TODAY, -1)), outcome: "Pending Area Director" };
      opp.audit.push({ at: opp.r0.submitted, who: opp.owner, what: "R0 submitted – sent to Area Director" });
    }
    if (idx >= 2 || stageRaw === "LOST") {
      const flagged = i % 2 === 0;
      opp.r0 = { answers: answersFor(flagged ? "flagged" : "clean", i), submitted: iso(addDays(created, 2)), outcome: "Go" };
      opp.audit.push({ at: opp.r0.submitted, who: opp.owner, what: "R0 submitted" });
      if (flagged) {
        const dec = {};
        ALL_QUESTIONS.forEach((q) => {
          const a = opp.r0.answers[q.id];
          if (a && a.v === q.flag) dec[q.id] = { d: "Approve", c: "Accepted – mitigate through pricing and staffing plan." };
        });
        opp.ad = { by: APPROVER_MATRIX.find((m) => m.area === region)?.approver || "Area Director", at: iso(addDays(created, 3)), decisions: dec, result: "Go" };
        opp.audit.push({ at: opp.ad.at, who: opp.ad.by, what: "Area Director approved flagged answers → Go" });
      }
      opp.audit.push({ at: iso(addDays(created, 3)), who: "System", what: "R1 started – 6 workstreams launched in parallel" });
    }
    if (idx >= 4) opp.audit.push({ at: iso(addDays(created, 9)), who: "DOA Approvers", what: "R1 Gate approved – bid submitted" });
    if (stageRaw === "LOST") opp.audit.push({ at: iso(addDays(created, 12)), who: opp.owner, what: "Marked Lost – awarded to competitor" });
    return opp;
  });
}

// Small history series for the dashboards
export const MONTHLY = [
  { m: "Jun", created: 21, go: 15, nogo: 4, overrides: 3, cycle: 14.2 },
  { m: "Jul", created: 24, go: 17, nogo: 5, overrides: 4, cycle: 13.6 },
  { m: "Aug", created: 27, go: 18, nogo: 7, overrides: 5, cycle: 12.9 },
  { m: "Sep", created: 30, go: 20, nogo: 8, overrides: 4, cycle: 11.8 },
  { m: "Oct", created: 33, go: 21, nogo: 9, overrides: 6, cycle: 10.9 },
  { m: "Nov", created: 31, go: 20, nogo: 9, overrides: 5, cycle: 10.1 },
];
export const NOGO_BREAKDOWN = NOGO_REASONS.map((r, i) => ({ reason: r, count: [11, 9, 7, 6, 4][i] }));

export const fmtMoney = (v) => (v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : `$${Math.round(v / 1e3)}K`);
export const fmtPct = (v) => `${(v * 100).toFixed(1)}%`;
export const fmtDate = (s) => new Date(s + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const daysFrom = (s) => Math.round((new Date(s + "T00:00:00") - TODAY) / 86400000);
