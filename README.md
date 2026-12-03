# BrandSafway R-Process – Clickable Prototype

A clickable prototype of the BrandSafway **R-Process** (bid governance and handover, R0 → R5) on Kissflow. It's built to walk the customer through the design decisions agreed in design calls 1–3 and the 1 and 2 December workshops.

All people, customers and figures are **fictional demo data**. Changes you make are saved in your browser. Use **Reset demo** in the top bar to start again.

## What's in it

| Area | What it shows |
|---|---|
| **Role dashboards** | Switch role in the top-right menu: **Leadership** (pipeline, R0 Go/No-Go trend, No-Go reasons, value by region, bid deadlines), **CommOps** (R1 workstream board, items needing attention), **Sales Rep** (my opportunities, R0 to complete), **Area Director** (approval queue, recent decisions), **R1 Team** (workload by team, tasks due) |
| **R0 Opportunity Evaluation** | 16 Yes/No questions in 4 sections, answers blank by default, Salesforce context (win probability, service lines), mandatory comment on flagged answers, live outcome preview, submit blocked until complete |
| **Routing** | A flagged *Can We Bid It* answer → No-Go and the record closes. Flagged Win / Execute / Profit answers → the Area Director for that area (from the approver matrix). All clear → Go, and R1 opens on team selection |
| **System data in R0** | The Profit section shows credit limit, exposure and past-due AR (Snowflake) to help answer the credit questions |
| **Area Director approval** | Approve or reject each flagged line with a mandatory rationale. Any rejection → No-Go, with no rework loop. Delegate shown |
| **R1 team selection** | The rulebook pre-selects teams and shows the rule behind each. Estimating and Credit are on every bid. Add a team with a reason, remove one with a justification, then launch all in parallel |
| **R1 stream tasks** | Five streams, each with its own task form: Estimating (validated bid value), Engineering (hand-off and returned output; own workflow), Fleet (system preference, committed / transfer / re-rent / buy, soft commit), Credit (Credit App: customer no., DUNS ID, personal guarantee, decision vs bid), Legal (clause & terms checklist incl. bonding) |
| **R1 Gate** | Readiness from the selected streams, DOA approvers from the DOA matrix (value tier plus escalating criteria), request and approve |
| **Configuration** | CommOps maintains the rulebook (a rule is a row), the DOA matrix and the R0 approvers |
| **Manual entry** | New R-Process for a pricing exercise or a reopened contract; source shown as Manual |
| **Risk register / Responsibilities** | Risks by category with likelihood × consequence and owner team; division of responsibility BSW / Client / N/A |
| **DOA (2 Dec)** | Same DOA for R1 and R2. LS / UR over $5M → executive approvers; T&M from $20M → three levels; LS over $25M and uncapped liability over $75M → Board with evidence; rental-only table; bid splitting to dodge a level is a breach. Many offerings → one opportunity → one contract; DOA on the sum. Project ID placeholder |
| **Bid submitted** | New stage after the R1 Gate. Proposal issued doesn't start R2; Salesforce Negotiation does (demo buttons simulate it, or Closed Lost) |
| **R2 · Approval to sign** | Legal records each term as bid vs as sold (Same / Better / Worse), bonding (priced in?), COI limit, scorecard upload → P&L owner accepts the risk or renegotiates → as-sold SoV conformed to the contract value (lines not won zeroed, delta shown) → R2 summary → same DOA approves signing → Closed Won |
| **R3 · Handover to Ops** | CommOps orchestrates. SharePoint folder per opportunity, kickoff meeting recorded (date, attendees, notes), ops acknowledgement, PM assigned, J&E job set-up form (FP&A type / subtype / job account / cost type / hours) with export, job number(s) required before R3 closes |
| **R4 / R5** *(MVP placeholders)* | R4 board of plan tasks per team with links, then site kickoff; R5 client kickoff with attendees and alignment items |
| **Bid Plan** | Optional sales → estimating handover. Never blocks the gate |
| **Schedule of Values** | Built in the app: headcount and fleet curves, labor hours by month by class, rate profiles (ST / OT / DT, per diem, travel) and the FP&A roll-up. Layout to be finalised against BSW's workbook |
| **Financials & Cash Flow** | Revenue and GP by category (including Subcontract), KPIs vs branch AOP, as-bid cash flow with retention release |
| **Clarifications** | Recorded with the proposal: attach what was sent, tick library items, add project-specific ones |
| **Workflow** | Per-opportunity diagram: "you are here" and who acts next, plus the full process map |
| **Opportunity record** | Salesforce header (read-only), data-quality block, stage tracker, gate summary, changes since R0, R1 review deck preview, audit trail |

## AI layer (runs in the browser)
- **AI insights** at the top of every persona's dashboard – risks, trends and next actions worked out from the live demo data. Each card can act: nudge owners, request the R1 Gate, chase teams, open a record or ask the assistant.
- **AI agents** (top nav → AI Agents) – two or three per persona (pipeline report, deal risk scanner, gate chaser, data quality, R0 fact pack, approval brief, decision log, task triage, workload). An agent shows its steps, writes a report (CSV / PDF) and proposes actions that run only after approval; every action goes to the record's audit trail. Agents never answer R0 or decide an approval – those stay with the named person, as agreed in the design sessions.
- **Assistant** (Ask AI button, ⌘/Ctrl J) – looks up bids, deadlines, approvals, tasks and pipeline, and answers process FAQs. A lookup engine handles intents and entities; a small on-device language model (MiniLM, ~23 MB, loaded once from the CDN) maps reworded questions onto them, so answers always come from the data or the FAQ.
- **Every chart opens full screen** – filter by region, stage, owner, offering, month range and more; the chart and data table follow the filters; download the filtered data as CSV or the chart plus data as PDF.

## Built for a smooth demo

- **Guided demo**: a 17-step tour (top bar, or the welcome screen on first visit). It switches role and page automatically and explains each screen.
- **⌘/Ctrl + K search**: jump to any opportunity, customer or page.
- **Outcome screens**: animated confirmation after R0 submit, Area Director decisions and the R1 Gate.
- **Motion**: count-up KPIs, staggered card entrances, an animated stage tracker and animated charts. Respects the "reduce motion" setting.
- **R0 auto-advance**: after each answer the form glides to the next unanswered question, and each section shows its own progress.

## Suggested demo path

Click **Guided demo**, or follow these steps yourself:


1. **Leadership → Dashboard**: the portfolio view.
2. Switch to **Sales Rep**, open an R0 that's ready to complete (e.g. *Hospital Tower Facade*), answer, flag one item, add a comment, and submit.
3. Switch to **Area Director → Approvals**, approve with a rationale.
4. As **Sales Rep**, open *Aluminium Smelter Relining → R1* and confirm the teams the rulebook picked.
5. Switch to **R1 Team**: open each stream's task and complete it. Then as **CommOps**, **Request R1 Gate**.
6. Switch to **Leadership** to approve the bid submission.
7. Open *Pipeline Station Coatings* (bid out) and, as **Sales Rep**, move it to Negotiation – R2 opens.
8. As **CommOps**, open *Paper Mill Boiler Rebuild → R2 Contract*: complete legal, accept the risk, fill the as-sold SoV, request approval to sign. Switch to **Leadership** to approve – R3 opens.
9. Open *Chemical Plant Maintenance MSA → R3 Handover*: record the kickoff, acknowledge, assign the PM, add a J&E job number and complete.
10. Open *Stadium Renovation* to see the Salesforce data-check block.

## Run locally

```bash
npm install
npm run dev
```

## Publish with GitHub Pages

The production build is committed in `/docs`. In the repository go to **Settings → Pages → Build and deployment → Deploy from a branch**, choose branch `main` and folder `/docs`.

To rebuild after changes: `npm run build` (output goes to `/docs`), then commit.

Built with React, Vite, Tailwind CSS and Recharts. Powered by Kissflow.
