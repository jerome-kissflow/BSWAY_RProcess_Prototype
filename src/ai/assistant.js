// R-Process assistant: a small in-browser language engine. It finds the intent and entities in a question and
// looks the answer up in the live data or the FAQ. Reworded questions go through the on-device model (llm.js).
import { STAGES, APPROVER_MATRIX, DOA_TIERS, MONTHLY, NOGO_BREAKDOWN, WORKSTREAMS, ROLES, daysFrom, fmtMoney, fmtDate } from "../data";
import { stageShort, stageName, openTasks, flagged, approverFor, gateReady } from "./engine";

// ---------------------------------------------------------------- text basics
const STOP = new Set("a an the is are was were be been of to in on for at by with and or what whats which who whom how do does did can could i me my we our you your it its this that these those there their them please show tell give list about any all have has get much many".split(" "));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, (m) => (w.length > 4 ? "" : m));
export const tokens = (s) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9$.\s-]/g, " ").split(/\s+/).filter(Boolean);
const terms = (s) => tokens(s).filter((t) => !STOP.has(t)).map(stem);

// ---------------------------------------------------------------- FAQ (retrieval by TF-IDF cosine)
export const FAQ = [
  { q: "What is R0?", k: "r0 opportunity evaluation questionnaire yes no", a: "R0 is the Opportunity Evaluation. The bid owner answers **16 Yes/No questions** in four sections – Can we bid it, win it, execute it and profit from it. It takes about 2 minutes and has no weighted score." },
  { q: "What happens if Can We Bid It is answered No?", k: "can we bid it no stop nogo capacity time information", a: "Any flagged answer in **Can We Bid It?** stops the opportunity: it closes as **No-Go** straight away, so no estimating time is spent." },
  { q: "When does a bid go to the Area Director?", k: "area director escalate flagged win execute profit approve reject", a: "Flagged answers in **Can We Win / Execute / Profit From It?** go to the Area Director for the region. They approve or reject each flagged line with a comment. Any rejection closes the bid as No-Go; approval opens R1." },
  { q: "What happens in R1?", k: "r1 bid preparation workstream parallel team estimating engineering fleet credit legal", a: "R1 is Bid Preparation. The rulebook pre-selects the teams – **Estimating and Credit are always required**, Engineering, Fleet and Legal join by rule. The bid owner confirms, and every team gets its task at the same time." },
  { q: "What is the R1 Gate?", k: "r1 gate approval submit doa approvers", a: "The **R1 Gate** is the approval to submit the bid. It opens when all selected workstreams are complete, and goes to the approvers from the **DOA matrix** based on bid value and terms." },
  { q: "What triggers R2?", k: "r2 trigger negotiation salesforce proposal issued", a: "R2 (Approval to Sign) opens when the opportunity reaches **Negotiation** in Salesforce. Proposal issued on its own does not open R2. Closed Lost ends the R-Process." },
  { q: "What is checked in R2?", k: "r2 legal risk sov schedule values contract compare worse better", a: "R2 has three steps: **Legal** compares the contract with the bid (Same / Better / Worse per clause), **Risk** acceptance for anything worse, and the **as-sold Schedule of Values**, which must match the contract value. Then the same DOA approves signing." },
  { q: "What is R3?", k: "r3 handover operations kickoff project manager job number after win won", a: "R3 is the **handover to operations**. CommOps runs the internal kickoff, the project manager acknowledges, and job numbers are set up from the as-sold SoV (with a CSV for J&E)." },
  { q: "What is the difference between R4 and R5?", k: "r4 r5 planning client customer kickoff operational", a: "**R4** is operational planning – each team attaches its plan (labour, fleet, safety, logistics…). **R5** records the **client kickoff**: date, attendees and alignment items. Changes after signature are change orders." },
  { q: "How are approvers chosen?", k: "approver doa matrix tier value delegate board lump sum uncapped liability", a: "Approvers come from the **DOA matrix**, and **R1 and R2 use the same DOA**. From the DOA document: lump sum / unit rate over $5M goes to the executive approvers; T&M from $20M has three levels; rental-only work has its own higher limits. Agreed on top: **lump sum over $25M and uncapped liability over $75M go to the Board**, with evidence on record. The value tiers shown in Configuration are illustrative." },
  { q: "Can an Area Director override a No-Go?", k: "override nogo area director reject", a: "Area Directors decide only on flagged **Win / Execute / Profit** answers. A flagged **Can We Bid It?** answer is a hard stop and can't be overridden." },
  { q: "Who is mandatory in R1?", k: "mandatory required locked estimating credit", a: "**Estimating** and **Credit** are mandatory on every bid and can't be removed. Other teams join by rulebook rule." },
  { q: "What is ERR?", k: "err equipment rental rate fleet balance", a: "ERR is the equipment rental rate – monthly rental revenue over fleet value. The SoV checks that rental, ERR and the fleet curve tie out (around 2.8% a month)." },
  { q: "Where are contracts signed?", k: "sign contract docusign salesforce closed won", a: "Signing happens after the R2 approval. Approval sets the opportunity to **Closed Won** in Salesforce and opens R3. Contract negotiation itself stays in Salesforce." },
  { q: "How is a new rule added to the rulebook?", k: "rulebook rule add configuration team join", a: "A rule is one row in **Configuration → Rulebook**: when it applies, which team joins, whether it blocks the gate, and guidance. It's configuration, not a development request." },
  { q: "What is a DOA split?", k: "split doa project id breach", a: "Splitting one job into smaller bids to stay under a DOA level is a **breach of DOA**. CommOps checks for it using the Salesforce project ID." },
  { q: "What do the AI agents do?", k: "agent agents ai automate report task", a: "Agents read the R-Process data, write reports (CSV / PDF) and **propose** actions such as reminders or gate requests. Nothing changes until you approve, and every action goes to the audit trail. They never answer R0 or decide an approval." },
  { q: "Does AI answer R0?", k: "ai prefill pre-fill answer r0 automatic blank", a: "No. **R0 is answered by people** – every answer starts blank and the opportunity owner answers each question. Where a system holds real data (e.g. credit), it is shown to be confirmed, but the accountable person answers." },
  { q: "What starts an R-Process?", k: "start trigger threshold 500k qualify salesforce manual entry contract update", a: "A qualifying **Salesforce opportunity** (usually over $500K; smaller jobs can be put through by ticking a box), or a **manual entry** for contract updates and renegotiations that have no opportunity. Bad data blocks the start – e.g. a project start date in the past." },
  { q: "Is the Bid Plan mandatory?", k: "bid plan optional mandatory handover sales estimating", a: "No. The **Bid Plan is optional** – it is the sales → estimating handover, kept as guidance. It never blocks the R1 Gate." },
  { q: "Can R0 be changed after Go?", k: "edit change r0 frozen after go retriage", a: "No. **R0 is frozen after Go** – no editing or re-triage. If the Area Director rejects, the opportunity is closed as No-Go; there is no send-back." },
  { q: "How do offerings, opportunities and contracts relate?", k: "offering opportunity contract project partial award sum", a: "Many **offerings** sit on one **opportunity**; one opportunity becomes **one contract**. The DOA is based on the sum of all offerings. A partial award is handled in R2, which records which offerings were won." },
  { q: "Where are documents kept?", k: "document repository sharepoint folder contract link", a: "In **SharePoint** – one folder per opportunity, created when the R-Process starts, with sub-folders by gate and team. Kissflow holds the links." },
  { q: "What is in the MVP?", k: "mvp scope phase timeline pilot freeze build r6 r7", a: "The MVP covers **R0 to R3**, with light placeholders for R4 and R5. Design freeze is targeted for end of December, the first working build in January with weekly increments after that. R6 and R7 come later." },
  { q: "How does Fleet answer in R1?", k: "fleet committed transfer re-rent buy position soft commit", a: "Fleet answers in **four positions: committed, transfer, re-rent or buy**, against the demand curve from the Schedule of Values. Shortfalls are resolved before the contract is signed." },
  { q: "Are clarifications generated?", k: "clarification library generate proposal record", a: "No. The estimator writes clarifications into the proposal; Kissflow **records or attaches** what was sent. A clarifications library is not part of the MVP." },
  { q: "Is my data sent anywhere?", k: "privacy data sent server cloud browser local", a: "No. This assistant runs **in your browser**. It reads the same demo data you see and doesn't call a server. The optional on-device model also runs locally after a one-time download." },
];
const DOCS = FAQ.map((f) => terms(`${f.q} ${f.k}`));
const DF = {};
DOCS.forEach((d) => new Set(d).forEach((t) => { DF[t] = (DF[t] || 0) + 1; }));
const idf = (t) => Math.log((FAQ.length + 1) / ((DF[t] || 0) + 1)) + 1;
const vec = (ts) => { const v = {}; ts.forEach((t) => { v[t] = (v[t] || 0) + idf(t); }); return v; };
const DOC_V = DOCS.map(vec);
const cos = (a, b) => { let d = 0, na = 0, nb = 0; for (const k in a) { na += a[k] ** 2; if (b[k]) d += a[k] * b[k]; } for (const k in b) nb += b[k] ** 2; return d / (Math.sqrt(na * nb) || 1); };
export function searchFAQ(q) {
  const v = vec(terms(q));
  return FAQ.map((f, i) => ({ f, score: cos(v, DOC_V[i]) })).sort((a, b) => b.score - a.score);
}

// ---------------------------------------------------------------- entities
const STAGE_WORDS = [
  [/\br1 ?gate\b|\bgate\b|approval to submit/, "R1G"], [/\bbid out\b|\bsubmitted\b/, "SUB"], [/\barea director review\b|\bwith (the )?area director/, "AD"],
  [/\br0\b|evaluation/, "R0"], [/\br1\b|bid prep/, "R1"], [/\br2\b|negotiation|approval to sign/, "R2"], [/\br3\b|handover/, "R3"], [/\br4\b|ops planning/, "R4"], [/\br5\b|client kickoff|customer kickoff/, "R5"],
];
function entities(text, { opps, role }) {
  const t = ` ${text.toLowerCase()} `;
  const e = {};
  e.region = APPROVER_MATRIX.map((m) => m.area).find((a) => t.includes(a.toLowerCase())) || [...new Set(opps.map((o) => o.region))].find((r) => t.includes(r.toLowerCase()));
  e.stage = STAGE_WORDS.find(([re]) => re.test(t))?.[1];
  if (/no-?go/.test(t)) e.status = "No-Go"; else if (/\blost\b/.test(t)) e.status = "Lost"; else if (/\bcomplete[d]?\b|\bwon\b/.test(t)) e.status = "Complete"; else if (/\bclosed\b/.test(t)) e.status = "closed";
  if (/\b(my|mine|i own|me)\b/.test(t) && ["sales"].includes(role.id)) e.owner = role.person;
  const people = [...new Set(opps.map((o) => o.owner))];
  const p = people.find((n) => t.includes(n.toLowerCase()) || t.includes(` ${n.split(" ")[0].toLowerCase()} `));
  if (p) e.owner = p;
  const id = t.match(/rp-?\d{4}/);
  if (id) e.opp = opps.find((o) => o.id.toLowerCase() === id[0].replace(/rp-?/, "rp-"));
  if (!e.opp) {
    const qt = new Set(terms(text));
    let best = null;
    opps.forEach((o) => {
      const nt = [...new Set(terms(`${o.name}`))].filter((w) => w.length > 2);
      const ct = [...new Set(terms(o.customer))].filter((w) => w.length > 2);
      const hit = nt.filter((w) => qt.has(w)).length + 0.6 * ct.filter((w) => qt.has(w)).length;
      const need = Math.min(2, nt.length);
      if (hit >= need && (!best || hit > best.hit)) best = { o, hit };
    });
    e.opp = best?.o;
  }
  const amt = t.match(/\$?\s?(\d+(?:\.\d+)?)\s?(m|mm|million|k)\b/);
  if (amt) e.amount = parseFloat(amt[1]) * (amt[2] === "k" ? 1e3 : 1e6);
  const days = t.match(/(\d+)\s*days?/);
  e.days = days ? Number(days[1]) : /next week/.test(t) ? 14 : /this week|week/.test(t) ? 7 : /today|tomorrow/.test(t) ? 1 : null;
  return e;
}
const describe = (e) => [e.region, e.stage && stageShort(e.stage), e.owner, e.status].filter(Boolean).join(" · ");
function scope(opps, e) {
  return opps.filter((o) => (!e.region || o.region === e.region) && (!e.stage || o.stage === e.stage) && (!e.owner || o.owner === e.owner)
    && (e.status ? (e.status === "closed" ? !!o.closed : o.closed === e.status) : e.stage ? !o.closed : true));
}
const OPP_TABLE = (list) => ({
  columns: [{ key: "name", label: "Opportunity" }, { key: "stage", label: "Stage" }, { key: "value", label: "Value" }, { key: "due", label: "Bid due" }],
  rows: list.map((o) => ({ name: o.name, stage: o.closed || stageShort(o.stage), value: fmtMoney(o.value), due: fmtDate(o.bidDue), to: `/opportunity/${o.id}` })),
});
const sum = (l) => l.reduce((a, o) => a + o.value, 0);

// ---------------------------------------------------------------- intents
function brief(o) {
  const ad = approverFor(o.region);
  const ws = o.stage === "R1" ? WORKSTREAMS.map((w) => `${w.label}: ${o.r1.workstreams[w.id].status}`).join(" · ") : null;
  const next = o.closed ? `Closed – ${o.closed}${o.noGoReason ? ` (${o.noGoReason})` : ""}.`
    : { R0: "Next: the owner completes R0.", AD: `Next: ${ad?.approver || "the Area Director"} decides on ${flagged(o).length} flagged answer(s).`, R1: gateReady(o) ? "All selected workstreams are done – ready to request the R1 Gate." : "Next: finish the open workstreams, then request the R1 Gate.", R1G: "Next: the DOA approvers approve submission.", SUB: "Bid is out – R2 opens when Salesforce reaches Negotiation.", R2: "Next: legal, risk and as-sold SoV, then approval to sign.", R3: "Next: R3 kickoff, PM acknowledgement and job numbers.", R4: "Next: teams attach their R4 plans.", R5: "Next: record the client kickoff." }[o.stage];
  return {
    text: `**${o.name}** (${o.id}) – ${o.customer}, ${o.region}.\n• Stage: **${o.closed || stageName(o.stage)}**\n• Value: **${fmtMoney(o.value)}** · ${o.contractType}\n• Owner: ${o.owner} · bid due **${fmtDate(o.bidDue)}** (${daysFrom(o.bidDue)} days)\n${ws ? `• ${ws}\n` : ""}${next}`,
    links: [{ label: "Open record", to: `/opportunity/${o.id}` }],
    chips: [`Who approves in ${o.region}?`, "What's due this week?"],
  };
}

function r0Said(o) {
  const f = flagged(o);
  if (!o.r0.submitted) return { text: `R0 for **${o.name}** hasn't been submitted yet – ${Object.keys(o.r0.answers).length} of 16 questions are answered.`, links: [{ label: "Open R0", to: `/opportunity/${o.id}/r0` }] };
  const lines = f.map((q) => { const a = o.r0.answers[q.id]; const d = o.ad?.decisions?.[q.id]; return `• ${q.text} **${a.v}**${a.c ? ` – “${a.c}”` : ""}${d ? ` → Area Director: ${d.d}${d.c ? ` (“${d.c}”)` : ""}` : ""}`; });
  return {
    text: `R0 for **${o.name}** was submitted on ${fmtDate(o.r0.submitted)}; outcome **${o.r0.outcome}**. ${f.length ? `${f.length} of 16 answers were flagged:` : "All 16 answers were clear – nothing was flagged."}${f.length ? `\n${lines.join("\n")}` : ""}${o.ad ? `\nDecided by ${o.ad.by} on ${fmtDate(o.ad.at)}.` : ""}`,
    links: [{ label: "Open R0", to: `/opportunity/${o.id}/r0` }],
  };
}

const INTENTS = [
  { id: "help", test: (t) => /^(hi|hello|hey|help|what can you do|\?)\b/.test(t.trim()), run: (_, __, ctx) => ({
    text: `Hi ${ctx.role.person.split(" ")[0]} – I can look up R-Process data and answer process questions. Try:`,
    chips: ["What's due this week?", "Pipeline by region", "Which bids are waiting for approval?", "What triggers R2?"] }) },
  { id: "approver", test: (t, e) => /who (approves|signs)|approver|delegate/.test(t) && (e.region || !e.amount), run: (t, e, ctx) => {
    if (e.region || e.opp) { const r = e.region || e.opp.region; const m = approverFor(r); return { text: `R0 escalations in **${r}** go to **${m.approver}** (${m.level}). Delegate: ${m.delegate}.` }; }
    return { text: "R0 approvers by area:", table: { columns: [{ key: "area", label: "Area" }, { key: "approver", label: "Approver" }, { key: "level", label: "Level" }, { key: "delegate", label: "Delegate" }], rows: APPROVER_MATRIX } };
  } },
  { id: "doa", test: (t, e) => /\bdoa\b|tier|approval limit|who approves .*\$|\$\d/.test(t) || (e.amount && /approv/.test(t)), run: (t, e) => {
    if (e.amount) { const tier = DOA_TIERS.find((d) => e.amount >= d.min && (d.max === null || e.amount < d.max)); return { text: `A **${fmtMoney(e.amount)}** bid is DOA tier **${tier.tier}** – approved by **${tier.role}** on the illustrative value tiers. The agreed DOA criteria apply on top: lump sum / unit rate over $5M goes to the executive approvers, T&M from $20M has three levels, and lump sum over $25M or uncapped liability over $75M goes to the Board. R1 and R2 use the same DOA.`, links: [{ label: "DOA matrix", to: "/config" }] }; }
    return { text: "Illustrative DOA tiers on bid / contract value (R1 and R2 use the same DOA; lump sum over $25M and uncapped liability over $75M go to the Board):", table: { columns: [{ key: "tier", label: "Tier" }, { key: "role", label: "Approver" }, { key: "range", label: "Value" }], rows: DOA_TIERS.map((d) => ({ tier: d.tier, role: d.role, range: d.max ? `${fmtMoney(d.min || 0)} – ${fmtMoney(d.max)}` : `over ${fmtMoney(d.min)}` })) }, links: [{ label: "DOA matrix", to: "/config" }] };
  } },
  { id: "nogo", test: (t) => /why .*(stop|no-?go)|no-?go reason|reasons?/.test(t), run: () => ({
    text: `Top No-Go reasons over the last 6 months – **${NOGO_BREAKDOWN[0].reason}** leads:`,
    table: { columns: [{ key: "reason", label: "Reason" }, { key: "count", label: "Bids" }], rows: NOGO_BREAKDOWN } }) },
  { id: "trend", test: (t) => /trend|go rate|per month|monthly|cycle time|days to/.test(t), run: () => { const n = MONTHLY.at(-1); return {
    text: `In November ${n.created} opportunities were evaluated: **${n.go} Go**, **${n.nogo} No-Go**, ${n.overrides} Area Director overrides. Days to the R1 gate: **${n.cycle}** (was ${MONTHLY[0].cycle} in June).`,
    table: { columns: [{ key: "m", label: "Month" }, { key: "created", label: "Evaluated" }, { key: "go", label: "Go" }, { key: "nogo", label: "No-Go" }, { key: "cycle", label: "Days to gate" }], rows: MONTHLY } }; } },
  { id: "tasks", test: (t) => /task|workstream|stream|estimating|engineering|fleet|credit|legal/.test(t) && !/\b(what is|what are|how)\b/.test(t), run: (t, e, ctx) => {
    let l = openTasks(ctx.opps);
    if (e.opp) l = l.filter((x) => x.o.id === e.opp.id);
    const team = WORKSTREAMS.find((w) => t.includes(w.id));
    if (team) l = l.filter((x) => x.w.id === team.id);
    if (/\bmy\b/.test(t)) l = l.filter((x) => x.s.owner === ctx.role.person) .length ? l.filter((x) => x.s.owner === ctx.role.person) : l;
    if (/waiting|blocked/.test(t)) l = l.filter((x) => x.s.status === "Waiting");
    l.sort((a, b) => a.s.due.localeCompare(b.s.due));
    return { text: l.length ? `**${l.length}** open R1 task${l.length === 1 ? "" : "s"}${team ? ` for ${team.label}` : ""}${e.opp ? ` on ${e.opp.name}` : ""}:` : "No open R1 tasks match that.",
      table: l.length ? { columns: [{ key: "opp", label: "Opportunity" }, { key: "stream", label: "Workstream" }, { key: "status", label: "Status" }, { key: "due", label: "Due" }], rows: l.slice(0, 12).map((x) => ({ opp: x.o.name, stream: x.w.label, status: x.s.status, due: fmtDate(x.s.due), to: `/opportunity/${x.o.id}/r1` })) } : null };
  } },
  { id: "approvals", test: (t) => /approv|waiting|pending|queue|escalat/.test(t), run: (t, e, ctx) => {
    const l = scope(ctx.opps, { ...e, stage: undefined }).filter((o) => !o.closed && (o.stage === "AD" || o.stage === "R1G" || (o.stage === "R2" && o.r2?.approval.requested && !o.r2.approval.approved)));
    return { text: l.length ? `**${l.length}** waiting for a decision${e.region ? ` in ${e.region}` : ""}:` : "Nothing is waiting for approval.",
      table: l.length ? { columns: [{ key: "name", label: "Opportunity" }, { key: "what", label: "Waiting on" }, { key: "value", label: "Value" }], rows: l.map((o) => ({ name: o.name, what: o.stage === "AD" ? `${approverFor(o.region)?.approver} (R0)` : o.stage === "R1G" ? "DOA approvers (R1 Gate)" : "DOA approvers (sign)", value: fmtMoney(o.value), to: `/opportunity/${o.id}` })) } : null,
      links: [{ label: "Approvals", to: "/approvals" }] };
  } },
  { id: "due", test: (t) => /due|deadline|overdue|this week|next week|soon|urgent/.test(t), run: (t, e, ctx) => {
    const d = e.days || 7;
    const l = scope(ctx.opps, e).filter((o) => !o.closed && ["R0", "AD", "R1", "R1G"].includes(o.stage) && daysFrom(o.bidDue) <= d).sort((a, b) => a.bidDue.localeCompare(b.bidDue));
    return { text: l.length ? `**${l.length}** bid${l.length === 1 ? "" : "s"} due in the next ${d} days${describe(e) ? ` (${describe(e)})` : ""}:` : `No bids due in the next ${d} days${describe(e) ? ` for ${describe(e)}` : ""}.`, table: l.length ? OPP_TABLE(l) : null };
  } },
  { id: "top", test: (t) => /largest|biggest|top|highest/.test(t), run: (t, e, ctx) => {
    const l = scope(ctx.opps, e).filter((o) => !o.closed).sort((a, b) => b.value - a.value).slice(0, 5);
    return { text: `Largest open opportunities${describe(e) ? ` (${describe(e)})` : ""}:`, table: OPP_TABLE(l) };
  } },
  { id: "value", test: (t) => /pipeline|value|worth|total|revenue|\bby (region|stage)\b/.test(t), run: (t, e, ctx) => {
    const l = scope(ctx.opps, e).filter((o) => !o.closed);
    if (/by region|per region|regions?\b/.test(t) && !e.region) {
      const rows = [...new Set(l.map((o) => o.region))].map((r) => { const x = l.filter((o) => o.region === r); return { region: r, count: x.length, value: sum(x) }; }).sort((a, b) => b.value - a.value);
      return { text: `Open pipeline **${fmtMoney(sum(l))}** by region – **${rows[0].region}** is largest at ${Math.round((rows[0].value / sum(l)) * 100)}%:`, table: { columns: [{ key: "region", label: "Region" }, { key: "count", label: "Bids" }, { key: "v", label: "Value" }], rows: rows.map((r) => ({ ...r, v: fmtMoney(r.value) })) } };
    }
    if (/by stage|per stage|stages?\b/.test(t) && !e.stage) {
      const rows = STAGES.map((s) => { const x = l.filter((o) => o.stage === s.id); return { stage: s.short, label: s.label, count: x.length, v: fmtMoney(sum(x)) }; }).filter((r) => r.count);
      return { text: `Open pipeline **${fmtMoney(sum(l))}** by stage:`, table: { columns: [{ key: "stage", label: "Stage" }, { key: "label", label: "" }, { key: "count", label: "Bids" }, { key: "v", label: "Value" }], rows } };
    }
    return { text: `Open pipeline${describe(e) ? ` for ${describe(e)}` : ""}: **${fmtMoney(sum(l))}** across **${l.length}** R-Process${l.length === 1 ? "" : "es"}.`, chips: ["Pipeline by region", "Pipeline by stage"] };
  } },
  { id: "count", test: (t, e) => /how many|count|number of|list|show|which|what are/.test(t) && (e.region || e.stage || e.owner || e.status || /bids?|opportunit|r-?process/.test(t)), run: (t, e, ctx) => {
    const l = scope(ctx.opps, e);
    return { text: `**${l.length}** R-Process${l.length === 1 ? "" : "es"}${describe(e) ? ` for ${describe(e)}` : ""}, worth ${fmtMoney(sum(l))}${l.length ? ":" : "."}`, table: l.length ? OPP_TABLE(l.slice(0, 15)) : null };
  } },
];

const DATA_HINT = /how many|list|show|which|due|value|pipeline|status|waiting|largest|top|count|who/;

export function answer(text, ctx) {
  const t = text.toLowerCase();
  const e = entities(text, ctx);
  const faq = searchFAQ(text);
  const conceptual = /^(what is|what's|whats|what does|what happens|how (do|does|is|are|can)|why|when|can |is |where)/.test(t.trim());
  if (e.opp && /\br0\b|flag|evaluation/.test(t) && /say|said|answer|flag|comment|outcome|result/.test(t)) return { ...r0Said(e.opp), source: "data" };
  // A named opportunity with no other intent → a status brief
  if (e.opp && (/status|brief|tell me|about|where is|details|summary|how is/.test(t) || !DATA_HINT.test(t))) return { ...brief(e.opp), source: "data" };
  if (conceptual && faq[0].score > 0.3 && !e.opp && !(e.region && /who/.test(t))) return { text: faq[0].f.a, source: "faq", chips: faq.slice(1, 3).filter((x) => x.score > 0.12).map((x) => x.f.q) };
  for (const it of INTENTS) if (it.test(t, e)) return { ...it.run(t, e, ctx), source: it.id === "help" ? "help" : "data" };
  if (faq[0].score > 0.22) return { text: faq[0].f.a, source: "faq", weak: true, chips: faq.slice(1, 3).filter((x) => x.score > 0.12).map((x) => x.f.q) };
  return { text: "I couldn't match that to the R-Process data or FAQ. Try asking about a bid by name, a region, a stage, deadlines, approvals or the process.", source: "none", chips: ["What's due this week?", "Pipeline by stage", "What is the R1 Gate?"] };
}

export const SUGGESTIONS = {
  exec: ["Pipeline by region", "Which bids are due this week?", "Largest open opportunities", "Why do opportunities stop?"],
  commops: ["Which bids are waiting for approval?", "Show waiting workstreams", "How many bids in R1?", "What triggers R2?"],
  sales: ["Show my opportunities", "What's due this week?", "What is R0?", "Who approves in Gulf?"],
  ad: ["Which bids are waiting for approval?", "Can an Area Director override a No-Go?", "Who approves a $12M bid?", "Show No-Go bids"],
  team: ["Show my tasks", "Show waiting workstreams", "Who is mandatory in R1?", "What's due this week?"],
};
export const roleLabel = (id) => ROLES.find((r) => r.id === id)?.label;

// Paraphrases the on-device model maps onto questions the engine answers from data or the FAQ
const EX = {
  "What's due this week?": ["which deals close soon", "upcoming bid deadlines", "what should I worry about this week", "anything urgent coming up", "what bids are we about to miss"],
  "Pipeline value": ["how big is our pipeline", "total open value", "how much business is in flight", "what are we bidding in total"],
  "Pipeline by region": ["where is the money by area", "which region has the most work", "which area has the most bids", "split of open value across areas"],
  "Pipeline by stage": ["how many deals at each step", "where are bids in the process", "funnel by gate"],
  "Which bids are waiting for approval?": ["what is stuck waiting on someone", "pending decisions", "who is holding things up", "what needs sign off"],
  "Largest open opportunities": ["biggest deals", "most valuable bids", "our largest jobs right now"],
  "Show waiting workstreams": ["what is blocked", "which teams are behind", "where is R1 work stuck"],
  "Show my tasks": ["what should I work on", "my to do list", "what is on my plate"],
  "Why do opportunities stop?": ["why do we turn down work", "main reasons we decline bids", "why do bids get killed"],
  "go rate trend": ["how are we trending", "is the process getting faster", "are we getting quicker at bidding", "are bids moving faster than before", "is cycle time improving", "are we saying no more often"],
  "DOA tiers": ["who signs off big jobs", "who has to approve a large contract", "approval thresholds by value", "delegation of authority limits"],
  "Show No-Go bids": ["bids we decided not to pursue", "rejected opportunities"],
};
export const SEMANTIC_BANK = [
  ...FAQ.map((f) => ({ text: f.q, canonical: f.q })),
  ...Object.entries(EX).flatMap(([canonical, list]) => list.map((text) => ({ text, canonical }))),
];
// Keeps the region / opportunity / owner from the original question when re-asking the canonical one
export function entityHint(text, ctx) {
  const e = entities(text, ctx);
  return [e.opp && e.opp.name, e.region && `in ${e.region}`, e.owner && e.owner !== ctx.role.person && e.owner].filter(Boolean).join(" ");
}
