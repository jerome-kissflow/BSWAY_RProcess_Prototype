import { Link, useNavigate } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ComposedChart, Line, Cell, PieChart, Pie, Legend } from "recharts";
import { BriefcaseBusiness, DollarSign, ShieldCheck, Timer, CalendarClock, CheckCircle2, AlertTriangle, ArrowRight, ClipboardList, Gauge, Ban, Sparkles } from "lucide-react";
import { useStore, stageOf, flaggedOf, dataCheck, gateReadiness } from "../store";
import { STAGES, MONTHLY, NOGO_BREAKDOWN, WORKSTREAMS, fmtMoney, fmtDate, daysFrom, APPROVER_MATRIX } from "../data";
import { Card, Stat, Badge, PageHeader, Avatar, Button, cx } from "../components/ui";
import { KpiTile, StageFlow, Treemap, Waffle, DeadlineTimeline, Ring, SERIES, STATUS } from "../components/viz";

const C = { brand: "#7d292b", gold: "#eaa22e", amber: "#d2873a", ink: "#3a3330", info: "#2f6fde", ok: "#1f8a4c", line: "#ebe6e1", muted: "#8a827b" };
const axis = { fontSize: 11, fill: C.muted };
const tip = { contentStyle: { borderRadius: 10, border: `1px solid ${C.line}`, fontSize: 12 }, cursor: { fill: "#f6f2ee" } };

function usePortfolio() {
  const { opps } = useStore();
  const open = opps.filter((o) => !o.closed);
  const byStage = STAGES.map((s) => {
    const list = open.filter((o) => o.stage === s.id);
    return { stage: s.short, label: s.label, count: list.length, value: list.reduce((a, o) => a + o.value, 0) / 1e6 };
  });
  const regions = [...new Set(opps.map((o) => o.region))].map((r) => ({ region: r, value: open.filter((o) => o.region === r).reduce((a, o) => a + o.value, 0) / 1e6 })).sort((a, b) => b.value - a.value);
  return { opps, open, byStage, regions };
}

function DueList({ list }) {
  const nav = useNavigate();
  return (
    <div className="divide-y divide-line">
      {list.map((o) => {
        const d = daysFrom(o.bidDue);
        return (
          <button key={o.id} onClick={() => nav(`/opportunity/${o.id}`)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-[#faf7f4]">
            <div className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-lg text-center leading-none", d <= 5 ? "bg-bad-soft text-bad" : "bg-gold-soft text-[#9a6510]")}>
              <div><div className="text-sm font-bold">{d}</div><div className="text-[9px] font-semibold uppercase">days</div></div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">{o.name}</div>
              <div className="truncate text-xs text-muted">{o.customer} · {fmtMoney(o.value)}</div>
            </div>
            <Badge tone={stageOf(o).tone}>{stageOf(o).label.split(" · ")[0]}</Badge>
          </button>
        );
      })}
    </div>
  );
}

function PipelineByStage({ data }) {
  const nav = useNavigate();
  return <StageFlow data={data} onPick={() => nav("/opportunities")} />;
}

function LeadershipDash() {
  const { opps, open, byStage, regions } = usePortfolio();
  const due = [...open].filter((o) => ["R0", "AD", "R1", "R1G"].includes(o.stage)).sort((a, b) => daysFrom(a.bidDue) - daysFrom(b.bidDue)).slice(0, 6);
  const pending = open.filter((o) => o.stage === "AD" || o.stage === "R1G").length;
  const nov = MONTHLY[MONTHLY.length - 1];
  const outcome = [{ name: "Go", value: nov.go, color: SERIES[3] }, { name: "No-Go", value: nov.nogo, color: SERIES[0] }, { name: "Pending", value: nov.created - nov.go - nov.nogo, color: "#cfc6be" }];
  const months = MONTHLY.map((m) => m.m);
  const nav = useNavigate();
  const timeline = due.map((o) => ({ id: o.id, name: o.name, short: o.name.split(" ")[0], sub: `${o.customer} · ${fmtMoney(o.value)}`, days: daysFrom(o.bidDue) }));
  return (
    <>
      <PageHeader title="Leadership overview" sub="Bid pipeline, stage-gate flow and approvals across all regions" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile delay={0} icon={BriefcaseBusiness} label="Active R-Processes" value={open.length} sub={`${opps.length - open.length} closed this quarter · new per month`} series={MONTHLY.map((m) => m.created)} labels={months} delta="+48% since Jun" color={SERIES[0]} />
        <KpiTile delay={1} icon={DollarSign} label="Open pipeline value" value={fmtMoney(open.reduce((a, o) => a + o.value, 0))} sub="R0 to R5 · evaluated value per month" series={MONTHLY.map((m) => Math.round(m.created * 6.1))} labels={months} fmt={(v) => `$${v}M`} delta="+12% vs Oct" color={SERIES[1]} />
        <KpiTile delay={2} icon={Gauge} label="R0 Go rate (Nov)" value={`${Math.round((nov.go / (nov.go + nov.nogo)) * 100)}%`} sub="Bad bids now filtered at R0" series={MONTHLY.map((m) => Math.round((m.go / (m.go + m.nogo)) * 100))} labels={months} fmt={(v) => `${v}%`} delta="more No-Gos, earlier" good={false} color={SERIES[2]} />
        <KpiTile delay={3} icon={Timer} label="Avg days to R1 gate" value={`${nov.cycle}`} sub="Was 14.2 in Jun" series={MONTHLY.map((m) => m.cycle)} labels={months} fmt={(v) => `${v} d`} delta="29% faster" color={SERIES[3]} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card delay={4} className="xl:col-span-2" title="Pipeline by stage" sub="Open value by stage – hover a segment, click to drill in">
          <PipelineByStage data={byStage} />
        </Card>
        <Card delay={5} title="Bid deadlines" sub="Next due across the portfolio" action={<Badge tone="warn">{pending} awaiting approval</Badge>}>
          <DeadlineTimeline items={timeline} onPick={(it) => nav(`/opportunity/${it.id}`)} />
        </Card>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card delay={6} title="R0 decisions per month" sub="Go vs No-Go, and Area Director overrides">
          <ResponsiveContainer width="100%" height={230}>
            <ComposedChart data={MONTHLY} margin={{ left: -20, right: 6 }}>
              <CartesianGrid vertical={false} stroke={C.line} />
              <XAxis dataKey="m" tick={axis} axisLine={false} tickLine={false} />
              <YAxis tick={axis} axisLine={false} tickLine={false} />
              <Tooltip {...tip} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Bar animationDuration={900} animationEasing="ease-out" dataKey="go" name="Go" stackId="a" fill={SERIES[3]} stroke="#fff" strokeWidth={2} maxBarSize={26} />
              <Bar animationDuration={900} animationEasing="ease-out" dataKey="nogo" name="No-Go" stackId="a" fill={SERIES[0]} stroke="#fff" strokeWidth={2} radius={[5, 5, 0, 0]} maxBarSize={26} />
              <Line animationDuration={900} animationEasing="ease-out" dataKey="overrides" name="AD overrides" stroke={SERIES[2]} strokeWidth={2} dot={{ r: 4, fill: SERIES[2], stroke: "#fff", strokeWidth: 2 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
        <Card delay={7} title="Why opportunities stop" sub="No-Go reasons, last 6 months">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={NOGO_BREAKDOWN} layout="vertical" margin={{ left: 30, right: 16 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="reason" tick={{ ...axis, fontSize: 11 }} width={140} axisLine={false} tickLine={false} />
              <Tooltip {...tip} />
              <Bar animationDuration={900} animationEasing="ease-out" dataKey="count" fill={SERIES[0]} radius={[0, 4, 4, 0]} maxBarSize={18} label={{ position: "right", fontSize: 11, fill: C.ink }} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card delay={8} title="Open value by region" sub="Area = share of open pipeline">
          <Treemap data={regions.map((r) => ({ name: r.region, value: r.value }))} fmt={(v) => `$${v.toFixed(0)}M`} />
        </Card>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card delay={4} title="November R0 outcomes" sub={`${nov.created} opportunities evaluated · each square = 2%`}>
          <Waffle parts={outcome} />
        </Card>
        <Card delay={5} className="lg:col-span-2" title="What changed with the new R0" sub="Effect of the redesigned Opportunity Evaluation">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["2 min", "to complete R0", "16 Yes/No questions, no weighted score"],
              ["29%", "of opportunities stopped", "before any estimating time is spent"],
              ["100%", "of overrides signed", "named Area Director + comment on record"],
            ].map(([n, a, b]) => (
              <div key={a} className="rounded-xl bg-[#faf7f4] p-4">
                <div className="text-2xl font-bold text-brand">{n}</div>
                <div className="text-sm font-semibold text-ink">{a}</div>
                <div className="mt-1 text-xs text-muted">{b}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Illustrative figures for the prototype.</p>
        </Card>
      </div>
    </>
  );
}

function CommOpsDash() {
  const { open, byStage } = usePortfolio();
  const nav = useNavigate();
  const r1 = open.filter((o) => o.stage === "R1");
  const attention = [
    ...open.filter((o) => dataCheck(o).length).map((o) => ({ o, tone: "bad", text: "Salesforce data check failed – start date in the past" })),
    ...open.filter((o) => o.stage === "AD").map((o) => ({ o, tone: "warn", text: `Waiting on Area Director (${flaggedOf(o).length} flagged answers)` })),
    ...r1.filter((o) => gateReadiness(o).ready).map((o) => ({ o, tone: "ok", text: "All workstreams complete – ready to request the R1 Gate" })),
    ...r1.filter((o) => Object.values(o.r1.workstreams).some((w) => w.status === "Waiting")).map((o) => ({ o, tone: "warn", text: "A workstream is waiting on input" })),
  ];
  const tone = { Complete: "bg-ok text-white", "In progress": "bg-gold text-ink", Waiting: "bg-warn-soft text-warn ring-1 ring-warn/40", "Not started": "bg-[#f1eeea] text-muted", "Not required": "bg-white text-muted ring-1 ring-line" };
  return (
    <>
      <PageHeader title="CommOps control room" sub="Keep every opportunity moving through the stage gates" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat delay={0} icon={ClipboardList} label="In R0 evaluation" value={open.filter((o) => o.stage === "R0").length} sub="Owners completing R0" />
        <Stat delay={1} icon={ShieldCheck} tone="gold" label="With Area Directors" value={open.filter((o) => o.stage === "AD").length} sub="Flagged answers to approve" />
        <Stat delay={2} icon={BriefcaseBusiness} tone="info" label="In R1 bid prep" value={r1.length} sub="Workstreams in parallel" />
        <Stat delay={3} icon={CheckCircle2} tone="ok" label="Gate-ready" value={r1.filter((o) => gateReadiness(o).ready).length} sub="Can request R1 Gate" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card delay={6} className="xl:col-span-2" title="R1 workstream board" sub="Every R1 opportunity and the status of each parallel workstream">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="pb-2 font-semibold">Opportunity</th>
                  {WORKSTREAMS.map((w) => <th key={w.id} className="pb-2 text-center font-semibold">{w.label.split(" (")[0]}</th>)}
                </tr>
              </thead>
              <tbody>
                {r1.map((o) => (
                  <tr key={o.id} className="cursor-pointer border-t border-line hover:bg-[#faf7f4]" onClick={() => nav(`/opportunity/${o.id}/r1`)}>
                    <td className="py-2.5 pr-3"><div className="font-semibold text-ink">{o.name}</div><div className="text-xs text-muted">{o.id} · due {fmtDate(o.bidDue)}</div></td>
                    {WORKSTREAMS.map((w) => {
                      const s = o.r1.workstreams[w.id].status;
                      return <td key={w.id} className="px-1 text-center"><span className={cx("ws-pill inline-block w-full whitespace-nowrap rounded-md px-1.5 py-1 text-[10.5px] font-semibold", tone[s])}>{s}</span></td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card delay={7} title="Needs attention" sub={`${attention.length} items`}>
          <div className="space-y-2">
            {attention.slice(0, 7).map(({ o, tone, text }, i) => (
              <Link key={i} to={`/opportunity/${o.id}`} className="flex gap-3 rounded-lg border border-line p-3 hover:bg-[#faf7f4]">
                <span className={cx("mt-1 h-2 w-2 shrink-0 rounded-full", tone === "bad" ? "bg-bad" : tone === "warn" ? "bg-gold" : "bg-ok")} />
                <div className="min-w-0"><div className="truncate text-sm font-semibold text-ink">{o.name}</div><div className="text-xs text-muted">{text}</div></div>
              </Link>
            ))}
          </div>
        </Card>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card delay={8} className="xl:col-span-2" title="Pipeline by stage" sub="Open value by stage – hover a segment"><PipelineByStage data={byStage} /></Card>
        <Card delay={9} title="R1 gate readiness" sub="Selected workstreams complete, per bid">
          <div className="space-y-3">
            {r1.map((o, i) => { const g = gateReadiness(o); return (
              <button key={o.id} onClick={() => nav(`/opportunity/${o.id}/r1`)} className="block w-full rounded-lg p-1 text-left hover:bg-[#faf7f4]">
                <Ring size={58} stroke={7} value={g.done.length} max={g.required.length || 1} color={g.ready ? STATUS.ok : SERIES[i % 4]} label={o.name} sub={`${g.done.length} of ${g.required.length} streams · due ${fmtDate(o.bidDue)}`} />
              </button>); })}
          </div>
        </Card>
      </div>
    </>
  );
}

function SalesDash() {
  const { opps, role } = useStore();
  const mine = opps.filter((o) => o.owner === role.person);
  const todo = mine.filter((o) => o.stage === "R0" && !o.closed && !o.r0.submitted);
  return (
    <>
      <PageHeader title={`Good morning, ${role.person.split(" ")[0]}`} sub="Your opportunities in the R-Process" />
      {todo.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-gold/40 bg-gold-soft p-4">
          <Sparkles className="text-[#9a6510]" size={20} />
          <div className="flex-1"><div className="font-semibold text-ink">{todo.length} Opportunity Evaluation{todo.length > 1 ? "s" : ""} to complete</div><div className="text-sm text-muted">16 quick Yes/No questions – about 2 minutes each.</div></div>
          <Link to={`/opportunity/${todo[0].id}/r0`}><Button variant="primary">Start R0 <ArrowRight size={16} /></Button></Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat delay={0} icon={BriefcaseBusiness} label="My active opportunities" value={mine.filter((o) => !o.closed).length} />
        <Stat delay={1} icon={DollarSign} tone="gold" label="My pipeline" value={fmtMoney(mine.filter((o) => !o.closed).reduce((a, o) => a + o.value, 0))} />
        <Stat delay={2} icon={ShieldCheck} tone="info" label="Waiting on approval" value={mine.filter((o) => o.stage === "AD" || o.stage === "R1G").length} />
        <Stat delay={3} icon={Ban} tone="bad" label="Closed No-Go" value={mine.filter((o) => o.closed === "No-Go").length} />
      </div>
      <Card delay={4} className="mt-4" title="My opportunities">
        <div className="space-y-3">
          {mine.map((o) => (
            <Link key={o.id} to={`/opportunity/${o.id}`} className="lift block rounded-xl border border-line p-4 hover:border-gold/60 hover:bg-[#fffdf9]">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{o.name}</span><span className="text-sm text-muted">· {o.customer} · {fmtMoney(o.value)}</span>
                <span className="flex-1" /><Badge tone={stageOf(o).tone}>{stageOf(o).label}</Badge>
              </div>
              <StageTrackerMini o={o} />
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}

function StageTrackerMini({ o }) {
  const cur = STAGES.findIndex((s) => s.id === o.stage);
  return (
    <div className="flex gap-1">
      {STAGES.map((s, i) => (
        <div key={s.id} className="flex-1">
          <div className={cx("h-1.5 rounded-full", o.closed && i === cur ? "bg-bad" : i < cur ? "bg-ok" : i === cur ? "bg-gold" : "bg-line")} />
          <div className="mt-1 text-center text-[10px] text-muted">{s.short}</div>
        </div>
      ))}
    </div>
  );
}

function ADDash() {
  const { opps, role } = useStore();
  const area = APPROVER_MATRIX.find((m) => m.approver === role.person)?.area || "Gulf";
  const queue = opps.filter((o) => o.stage === "AD" && !o.closed);
  const decided = opps.filter((o) => o.ad).slice(0, 6);
  return (
    <>
      <PageHeader title="Area Director approvals" sub={`${area} area · R0 escalations that need your decision`} />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat delay={0} icon={ShieldCheck} tone="gold" label="Waiting for you" value={queue.length} sub="Oldest: 1 day" />
        <Stat delay={1} icon={CheckCircle2} tone="ok" label="Approved (90 days)" value={14} sub="With mitigation notes" />
        <Stat delay={2} icon={Ban} tone="bad" label="Rejected (90 days)" value={3} sub="Closed as No-Go" />
        <Stat delay={3} icon={Timer} tone="info" label="Avg decision time" value="0.8 d" sub="Target < 2 days" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card delay={5} className="xl:col-span-2" title="Your queue">
          {queue.length === 0 ? <div className="py-8 text-center text-sm text-muted">Nothing waiting. 🎉</div> : (
            <div className="space-y-3">
              {queue.map((o) => (
                <div key={o.id} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{o.name}</span><span className="text-sm text-muted">· {o.customer} · {fmtMoney(o.value)}</span>
                    <span className="flex-1" /><Badge tone="warn"><AlertTriangle size={11} /> {flaggedOf(o).length} flagged</Badge>
                  </div>
                  <ul className="mt-2 space-y-1 text-sm text-muted">
                    {flaggedOf(o).map((q) => <li key={q.id}>• {q.text} <b className="text-ink">{o.r0.answers[q.id].v}</b></li>)}
                  </ul>
                  <div className="mt-3 flex justify-end"><Link to={`/opportunity/${o.id}/approval`}><Button size="sm">Review & decide <ArrowRight size={14} /></Button></Link></div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card delay={6} title="Recent decisions">
          <div className="space-y-3">
            {decided.map((o) => (
              <Link key={o.id} to={`/opportunity/${o.id}`} className="flex items-center gap-3">
                <Avatar name={o.ad.by} size={28} />
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-ink">{o.name}</div><div className="text-xs text-muted">{fmtDate(o.ad.at)} · {Object.keys(o.ad.decisions).length} line(s)</div></div>
                <Badge tone={o.ad.result === "Go" ? "ok" : "bad"}>{o.ad.result}</Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function TeamDash() {
  const { opps } = useStore();
  const tasks = opps.filter((o) => o.stage === "R1" && !o.closed).flatMap((o) => WORKSTREAMS.map((w) => ({ o, w, s: o.r1.workstreams[w.id] }))).filter((t) => !["Complete", "Not required"].includes(t.s.status));
  const byTeam = WORKSTREAMS.map((w) => { const l = tasks.filter((t) => t.w.id === w.id); return { team: w.label.split(" (")[0], open: l.length, by: l.reduce((a, t) => ({ ...a, [t.s.status]: (a[t.s.status] || 0) + 1 }), {}) }; });
  const statusOrder = [["In progress", SERIES[1]], ["Waiting", SERIES[2]], ["Not started", "#a39a92"]];
  return (
    <>
      <PageHeader title="R1 team workload" sub="Parallel workstreams launched after each R0 Go" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat delay={0} icon={ClipboardList} label="Open R1 tasks" value={tasks.length} />
        <Stat delay={1} icon={CalendarClock} tone="bad" label="Due in 3 days" value={tasks.filter((t) => daysFrom(t.s.due) <= 3).length} />
        <Stat delay={2} icon={AlertTriangle} tone="gold" label="Waiting on input" value={tasks.filter((t) => t.s.status === "Waiting").length} />
        <Stat delay={3} icon={CheckCircle2} tone="ok" label="Completed this week" value={11} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card delay={7} className="xl:col-span-2" title="Open tasks by team" sub="Split by status">
          <div className="space-y-4">
            {byTeam.map((t, ti) => {
              const max = Math.max(...byTeam.map((x) => x.open), 1);
              return (
                <div key={t.team} className="grid grid-cols-[110px_1fr_28px] items-center gap-3">
                  <span className="truncate text-sm font-semibold text-ink">{t.team}</span>
                  <div className="flex h-6 gap-[2px]">
                    {statusOrder.map(([st, col]) => { const n = t.by[st] || 0; return n ? <div key={st} title={`${st}: ${n}`} className="grow-x grid place-items-center rounded-[4px] text-[10px] font-bold text-white" style={{ width: `${(n / max) * 100}%`, background: col, animationDelay: `${ti * 80}ms` }}>{n}</div> : null; })}
                  </div>
                  <span className="text-right text-sm font-bold tabular-nums text-ink">{t.open}</span>
                </div>
              );
            })}
            <div className="flex gap-4 pt-1 text-xs">{statusOrder.map(([st, col]) => <span key={st} className="flex items-center gap-1.5 text-muted"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: col }} />{st}</span>)}</div>
          </div>
        </Card>
        <Card delay={8} title="Due next" action={<Link to="/tasks" className="text-xs font-semibold text-brand">All tasks →</Link>}>
          <div className="space-y-2">
            {[...tasks].sort((a, b) => a.s.due.localeCompare(b.s.due)).slice(0, 6).map((t, i) => (
              <Link key={i} to={`/opportunity/${t.o.id}/r1`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-[#faf7f4]">
                <Badge tone="brand">{t.w.label.split(" (")[0]}</Badge>
                <div className="min-w-0 flex-1 truncate text-sm text-ink">{t.o.name}</div>
                <span className="text-xs text-muted">{fmtDate(t.s.due)}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

export default function Dashboard() {
  const { roleId } = useStore();
  if (roleId === "commops") return <CommOpsDash />;
  if (roleId === "sales") return <SalesDash />;
  if (roleId === "ad") return <ADDash />;
  if (roleId === "team") return <TeamDash />;
  return <LeadershipDash />;
}
