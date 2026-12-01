# BrandSafway R-Process – Clickable Prototype

A clickable prototype of the BrandSafway **R-Process** (bid governance and handover, R0 → R5) on Kissflow. It's built to walk the customer through the design decisions agreed in design calls 1–3.

All people, customers and figures are **fictional demo data**. Changes you make are saved in your browser. Use **Reset demo** in the top bar to start again.

## What's in it

| Area | What it shows |
|---|---|
| **Role dashboards** | Switch role in the top-right menu: **Leadership** (pipeline, R0 Go/No-Go trend, No-Go reasons, value by region, bid deadlines), **CommOps** (R1 workstream board, items needing attention), **Sales Rep** (my opportunities, R0 to complete), **Area Director** (approval queue, recent decisions), **R1 Team** (workload by team, tasks due) |
| **R0 Opportunity Evaluation** | 16 Yes/No questions in 4 sections, answers blank by default, Salesforce context (win probability, service lines), mandatory comment on flagged answers, live outcome preview, submit blocked until complete |
| **Routing** | A flagged *Can We Bid It* answer → No-Go and the record closes. Flagged Win / Execute / Profit answers → the Area Director for that area (from the approver matrix). All clear → Go, and R1 launches |
| **Area Director approval** | Approve or reject each flagged line with a mandatory rationale. Any rejection → No-Go, with no rework loop. Delegate shown |
| **R1 workstreams** | Estimating, Engineering (can be triggered any time), Fleet (with Engineering), Credit, Legal disposition and Bonding, all launched in parallel. Gate readiness checklist, derived DOA approvers, request and approve the R1 Gate |
| **Bid Plan** | Optional sales → estimating handover. Never blocks the gate |
| **Schedule of Values** *(concept)* | Headcount curve by discipline and fleet curve by group instead of averages, with the rental / ERR / fleet tie-out |
| **Financials & Cash Flow** | Revenue and GP by category (including Subcontract), KPIs vs branch AOP, as-bid cash flow with retention release |
| **Clarifications** | Auto-suggested from contract type, service lines and duration. Mandatory items locked |
| **Workflow** | Per-opportunity diagram: "you are here" and who acts next, plus the full process map |
| **Opportunity record** | Salesforce header (read-only), data-quality block (start date in the past), stage tracker, gate summary, audit trail |

## Built for a smooth demo

- **Guided demo**: a 10-step tour (top bar, or the welcome screen on first visit). It switches role and page automatically and explains each screen.
- **⌘/Ctrl + K search**: jump to any opportunity, customer or page.
- **Outcome screens**: animated confirmation after R0 submit, Area Director decisions and the R1 Gate.
- **Motion**: count-up KPIs, staggered card entrances, an animated stage tracker and animated charts. Respects the "reduce motion" setting.
- **R0 auto-advance**: after each answer the form glides to the next unanswered question, and each section shows its own progress.

## Suggested demo path

Click **Guided demo**, or follow these steps yourself:


1. **Leadership → Dashboard**: the portfolio view.
2. Switch to **Sales Rep**, open an R0 that's ready to complete (e.g. *Hospital Tower Facade*), answer, flag one item, add a comment, and submit.
3. Switch to **Area Director → Approvals**, approve with a rationale. R1 launches.
4. Switch to **CommOps** or **R1 Team**: complete workstreams, then **Request R1 Gate**.
5. Switch to **Leadership** to approve the bid submission.
6. Open *Stadium Renovation* to see the Salesforce data-check block.

## Run locally

```bash
npm install
npm run dev
```

## Publish with GitHub Pages

The production build is committed in `/docs`. In the repository go to **Settings → Pages → Build and deployment → Deploy from a branch**, choose branch `main` and folder `/docs`.

To rebuild after changes: `npm run build` (output goes to `/docs`), then commit.

Built with React, Vite, Tailwind CSS and Recharts. Powered by Kissflow.
