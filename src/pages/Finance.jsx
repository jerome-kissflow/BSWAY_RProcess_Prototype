import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ComposedChart, Bar, Line, ReferenceLine } from "recharts";
import { FlaskConical, Users, Truck, Scale, TrendingUp, Wallet, CheckCircle2, AlertTriangle } from "lucide-react";
import { curve, cashflow, fmtMoney, fmtPct } from "../data";
import { Badge, Card, Stat, cx } from "../components/ui";
import { Bullet } from "../components/viz";
import { ChartCard } from "../components/ChartCard";

// Wide month rows → long rows ({ month, [nameKey], [valueKey] }) so charts can be filtered by series
const toLong = (wide, keys, nameKey, valueKey) => wide.flatMap((r) => keys.map((k) => ({ month: r.month, [nameKey]: k, [valueKey]: r[k] })));
const toWide = (long, nameKey, valueKey) => {
  const out = [];
  long.forEach((r) => { let m = out.find((x) => x.month === r.month); if (!m) out.push((m = { month: r.month })); m[r[nameKey]] = r[valueKey]; });
  return out;
};

const PALETTE = ["#7d292b", "#eaa22e", "#d2873a", "#3a3330", "#2f6fde", "#1f8a4c"];
const axis = { fontSize: 11, fill: "#8a827b" };
const LABOR = ["Field direct", "Variable indirect", "Site management"];
const RATES = [["Field direct – journeyman", 48.5], ["Field direct – apprentice", 34.25], ["Variable indirect – foreman", 56], ["Site management", 72]];
const TYPES = ["Services", "Rental", "Product sales"];
const tip = { contentStyle: { borderRadius: 10, border: "1px solid #ebe6e1", fontSize: 12 } };

export function ScheduleOfValues({ o }) {
  const m = o.months;
  const disciplines = o.serviceLines.filter((l) => l !== "Motorized Access");
  const peaks = { Scaffold: 120, Insulation: 70, Coatings: 40, Refractory: 55, "Heat Tracing": 30, Fireproofing: 45 };
  const scale = Math.max(0.15, Math.min(1.6, o.value / 30e6));
  const series = disciplines.map((d, i) => ({ d, v: curve(m, Math.round((peaks[d] || 40) * scale), i % 2 ? "plateau" : "bell") }));
  const headcount = Array.from({ length: m }, (_, i) => Object.fromEntries([["month", `M${i + 1}`], ...series.map((s) => [s.d, s.v[i]])]));
  const rentalRev = o.fin.lines.find((l) => l.key === "rental").revenue;
  // Size the scaffold curve from rental revenue at a ~2.9% ERR, so rental, ERR and fleet tie out
  const avgTonsNeeded = rentalRev / m / 0.029 / 3150;
  const shape = curve(m, 1000, "bell");
  const shapeAvg = shape.reduce((a, b) => a + b, 0) / m / 1000;
  const tons = curve(m, Math.round(avgTonsNeeded / shapeAvg), "bell");
  const motor = curve(m, Math.max(2, Math.round(14 * scale)), "plateau");
  const fleet = tons.map((t, i) => ({ month: `M${i + 1}`, "Scaffold (tons)": t, "Motorized (units)": motor[i] }));
  const total = headcount.map((h) => series.reduce((a, s) => a + h[s.d], 0));
  const peak = Math.max(...total);
  const avg = Math.round(total.reduce((a, b) => a + b, 0) / m);
  const rental = rentalRev;
  const fleetValue = (tons.reduce((a, b) => a + b, 0) / m) * 3150;
  const err = rental / m / fleetValue;
  const balanced = Math.abs(err - 0.028) < 0.012;
  const months = headcount.map((h) => h.month);
  const hours = total.map((t, i) => ({ month: `M${i + 1}`, "Field direct": Math.round(t * 173 * 0.8), "Variable indirect": Math.round(t * 173 * 0.12), "Site management": Math.round(Math.max(2, t * 0.08) * 173) }));
  const rev = (k) => o.fin.lines.find((l) => l.key === k).revenue;
  const rollup = [
    { type: "Services", sub: "Labor", gl: "4100-100", job: "JA-01 · Field labor", amt: rev("labor") * 0.82, first: true },
    { type: "Services", sub: "Labor", gl: "4100-200", job: "JA-02 · Site management", amt: rev("labor") * 0.18 },
    { type: "Services", sub: "Subcontract", gl: "4150-000", job: "JA-09 · Subcontract", amt: rev("subcontract") },
    { type: "Rental", sub: "Scaffold rental", gl: "4200-100", job: "JA-20 · Rental", amt: rev("rental") },
    { type: "Rental", sub: "Equipment rental", gl: "4200-300", job: "JA-21 · Equipment", amt: rev("equipment") },
    { type: "Product sales", sub: "Materials", gl: "4300-000", job: "JA-30 · Materials", amt: rev("materials"), first: true },
  ];
  rollup[3].first = true;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gold/40 bg-gold-soft p-4">
        <FlaskConical className="text-[#9a6510]" size={20} />
        <div className="flex-1">
          <div className="font-semibold text-ink">Schedule of Values – built in the app</div>
          <div className="text-sm text-muted">Hours and fleet are entered by month, priced from rate profiles, and rolled up to the FP&amp;A view. Layout to be finalised against BrandSafway's estimating workbook.</div>
        </div>
        <Badge tone="gold">Awaiting BSW workbook</Badge>
      </div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat delay={0} icon={Users} label="Peak headcount" value={peak} sub={`Average ${avg} – what the old form captured`} />
        <Stat delay={1} icon={Truck} tone="gold" label="Peak scaffold on site" value={`${Math.max(...tons)} t`} sub="Parabolic, not flat" />
        <Stat delay={2} icon={Scale} tone={balanced ? "ok" : "warn"} label="ERR check" value={fmtPct(err)} sub={balanced ? "Rental, ERR and fleet tie out" : "Out of balance – review rental vs fleet"} />
        <Stat delay={3} icon={TrendingUp} tone="info" label="Duration" value={`${m} months`} sub={`${o.contractType} contract`} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard delay={4} title="Headcount curve by discipline" sub="Workers on site per month"
          rows={toLong(headcount, series.map((x) => x.d), "discipline", "workers")} filters={[{ key: "month", label: "Months", type: "range", options: months }, { key: "discipline", label: "Discipline" }]}
          columns={[{ key: "month", label: "Month" }, { key: "discipline", label: "Discipline" }, { key: "workers", label: "Workers", num: true }]}
          render={(rows, x) => { const shown = series.filter((sr) => rows.some((r) => r.discipline === sr.d)); return (
          <ResponsiveContainer width="100%" height={x.expanded ? x.height : 260}>
            <AreaChart data={toWide(rows, "discipline", "workers")} margin={{ left: -20, right: 8 }}>
              <CartesianGrid vertical={false} stroke="#ebe6e1" />
              <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} interval={Math.ceil(m / 8)} />
              <YAxis tick={axis} axisLine={false} tickLine={false} />
              <Tooltip {...tip} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine y={avg} stroke="#8a827b" strokeDasharray="4 4" label={{ value: `avg ${avg}`, position: "insideTopRight", fontSize: 10, fill: "#8a827b" }} />
              {shown.map((sr) => { const i = series.indexOf(sr); return <Area animationDuration={900} animationEasing="ease-out" key={sr.d} type="monotone" dataKey={sr.d} stackId="1" stroke={PALETTE[i]} fill={PALETTE[i]} fillOpacity={0.75} />; })}
            </AreaChart>
          </ResponsiveContainer>); }} />
        <ChartCard delay={5} title="Fleet curve by major group" sub="What is on rent, and when"
          rows={fleet} filters={[{ key: "month", label: "Months", type: "range", options: months }]}
          columns={[{ key: "month", label: "Month" }, { key: "Scaffold (tons)", label: "Scaffold (tons)", num: true }, { key: "Motorized (units)", label: "Motorized (units)", num: true }]}
          render={(rows, x) => (
          <ResponsiveContainer width="100%" height={x.expanded ? x.height : 260}>
            <ComposedChart data={rows} margin={{ left: -10, right: 0 }}>
              <CartesianGrid vertical={false} stroke="#ebe6e1" />
              <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} interval={Math.ceil(m / 8)} />
              <YAxis yAxisId="t" tick={axis} axisLine={false} tickLine={false} />
              <YAxis yAxisId="u" orientation="right" tick={axis} axisLine={false} tickLine={false} />
              <Tooltip {...tip} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Area animationDuration={900} animationEasing="ease-out" yAxisId="t" type="monotone" dataKey="Scaffold (tons)" stroke="#7d292b" fill="#7d292b" fillOpacity={0.18} strokeWidth={2} />
              <Line animationDuration={900} animationEasing="ease-out" yAxisId="u" type="stepAfter" dataKey="Motorized (units)" stroke="#eaa22e" strokeWidth={2.5} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>)} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <ChartCard delay={6} title="Labor hours by month" sub="Split by labor class – each class is priced with its own rate profile"
          rows={toLong(hours, LABOR, "class", "hours")} filters={[{ key: "month", label: "Months", type: "range", options: months }, { key: "class", label: "Labor class" }]}
          columns={[{ key: "month", label: "Month" }, { key: "class", label: "Labor class" }, { key: "hours", label: "Hours", num: true, fmt: (v) => v.toLocaleString() }]}
          render={(rows, x) => { const shown = LABOR.filter((l) => rows.some((r) => r.class === l)); return (
          <ResponsiveContainer width="100%" height={x.expanded ? x.height : 260}>
            <ComposedChart data={toWide(rows, "class", "hours")} margin={{ left: -6, right: 8 }}>
              <CartesianGrid vertical={false} stroke="#ebe6e1" />
              <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} interval={Math.ceil(m / 8)} />
              <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip {...tip} formatter={(v) => `${v.toLocaleString()} h`} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              {shown.map((l, k) => <Bar key={l} animationDuration={900} dataKey={l} stackId="h" fill={PALETTE[LABOR.indexOf(l)]} radius={k === shown.length - 1 ? [3, 3, 0, 0] : 0} />)}
            </ComposedChart>
          </ResponsiveContainer>); }} />
        <Card delay={7} title="Parameters" sub="Rate profiles and allowances used to price the hours">
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wide text-muted"><tr><th className="pb-2 font-semibold">Profile</th><th className="pb-2 text-right font-semibold">ST</th><th className="pb-2 text-right font-semibold">OT</th><th className="pb-2 text-right font-semibold">DT</th></tr></thead>
            <tbody>
              {RATES.map(([k, st]) => (
                <tr key={k} className="border-t border-line"><td className="py-2 text-ink">{k}</td>
                  {[1, 1.5, 2].map((x) => <td key={x} className="py-2 text-right font-medium text-ink">${(st * x).toFixed(2)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-[#faf7f4] p-2.5"><div className="text-[11px] text-muted">Per diem</div><div className="font-semibold text-ink">$85 / day</div></div>
            <div className="rounded-lg bg-[#faf7f4] p-2.5"><div className="text-[11px] text-muted">Travel</div><div className="font-semibold text-ink">$450 / trip</div></div>
            <div className="rounded-lg bg-[#faf7f4] p-2.5"><div className="text-[11px] text-muted">OT share</div><div className="font-semibold text-ink">12%</div></div>
            <div className="rounded-lg bg-[#faf7f4] p-2.5"><div className="text-[11px] text-muted">DT share</div><div className="font-semibold text-ink">2%</div></div>
          </div>
        </Card>
      </div>
      <Card delay={8} title="FP&A roll-up" sub="Job account + cost type → GL account → subtype → type">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wide text-muted"><tr>{["Type", "Subtype", "GL account", "Job account · cost type", "Amount"].map((h) => <th key={h} className={cx("pb-3 font-semibold", h === "Amount" && "text-right")}>{h}</th>)}</tr></thead>
            <tbody>
              {rollup.map((r, i) => (
                <tr key={i} className={cx("border-t border-line", r.first && "border-t-2 border-t-ink/10")}>
                  <td className="py-2 font-semibold text-ink">{r.first ? r.type : ""}</td>
                  <td className="py-2 text-ink">{r.sub}</td>
                  <td className="py-2 font-mono text-xs text-muted">{r.gl}</td>
                  <td className="py-2 text-muted">{r.job}</td>
                  <td className="py-2 text-right font-semibold text-ink">{fmtMoney(r.amt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">{TYPES.map((t) => <Badge key={t} tone="brand">{t}: {fmtMoney(rollup.filter((r) => r.type === t).reduce((a, r) => a + r.amt, 0))}</Badge>)}</div>
      </Card>
    </div>
  );
}

export function FinancialSummary({ o }) {
  const f = o.fin;
  const cf = cashflow(f);
  const firstPositive = cf.findIndex((r) => r.cumulative > 0);
  const trough = Math.min(...cf.map((r) => r.cumulative));
  const labels = { rental: "Scaffold rental", labor: "Labor", materials: "Materials", equipment: "Equipment", subcontract: "Subcontract" };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat delay={0} icon={Wallet} label="Total revenue" value={fmtMoney(f.revenue)} sub={`${o.months}-month contract`} />
        <Stat delay={1} icon={TrendingUp} tone="gold" label="Contract GP (CGP)" value={fmtPct(f.cgpPct)} sub={fmtMoney(f.cgp)} />
        <Stat delay={2} icon={TrendingUp} tone="info" label="EBITDA" value={fmtPct(f.ebitdaPct)} sub={fmtMoney(f.ebitda)} />
        <Stat delay={3} icon={Wallet} tone={trough < -0.15 * f.revenue ? "bad" : "ok"} label="Peak cash exposure" value={fmtMoney(Math.abs(trough))} sub={`Cash positive from M${firstPositive + 1}`} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card delay={7} className="xl:col-span-3" title="Financial summary" sub="Revenue and gross profit by category">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wide text-muted"><th className="pb-2">Category</th><th className="pb-2 text-right">Revenue</th><th className="pb-2 text-right">Cost</th><th className="pb-2 text-right">GP $</th><th className="pb-2 text-right">GP %</th></tr></thead>
            <tbody>
              {f.lines.map((l) => (
                <tr key={l.key} className="border-t border-line">
                  <td className="py-2.5 font-medium text-ink">{labels[l.key]} {l.key === "subcontract" && <Badge tone="gold" className="ml-1">New</Badge>}</td>
                  <td className="py-2.5 text-right">{fmtMoney(l.revenue)}</td><td className="py-2.5 text-right text-muted">{fmtMoney(l.cost)}</td>
                  <td className="py-2.5 text-right">{fmtMoney(l.gp)}</td><td className="py-2.5 text-right font-semibold">{fmtPct(l.gpPct)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-ink/20 font-bold"><td className="py-2.5">Total</td><td className="py-2.5 text-right">{fmtMoney(f.revenue)}</td><td className="py-2.5 text-right">{fmtMoney(f.revenue - f.cgp)}</td><td className="py-2.5 text-right">{fmtMoney(f.cgp)}</td><td className="py-2.5 text-right">{fmtPct(f.cgpPct)}</td></tr>
            </tbody>
          </table>
        </Card>
        <ChartCard delay={8} className="xl:col-span-2" title="KPIs vs branch AOP" sub={`${o.branch} targets`}
          rows={[...f.kpis, { k: "DSO (days)", contract: f.dso, target: f.dsoTarget, days: true }]} filters={[{ key: "k", label: "KPI" }]}
          columns={[{ key: "k", label: "KPI" }, { key: "contract", label: "Contract", num: true, fmt: (v, r) => (r.days ? `${Math.round(v)} d` : fmtPct(v)) }, { key: "target", label: "AOP target", num: true, fmt: (v, r) => (r.days ? `${Math.round(v)} d` : fmtPct(v)) }]}
          render={(rows) => (<>
          <div className="space-y-5">
            {rows.map((k) => (
              <Bullet key={k.k} label={k.k} value={k.contract} target={k.target} lowerIsBetter={k.days} fmt={k.days ? (v) => `${Math.round(v)} d` : fmtPct} />
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Variances are shown to approvers, not blocked.</p></>)} />
      </div>
      <ChartCard delay={4} title="As-bid cash flow" sub="Monthly net cash flow (bars) and cumulative position (line). Retention is held back and released at the end."
        action={<div className="hidden gap-1.5 md:flex"><Badge tone="muted">Manual monthly %</Badge><Badge tone="gold">Subcontract & retention rows</Badge></div>}
        rows={cf} filters={[{ key: "month", label: "Months", type: "range", options: cf.map((r) => r.month) }]}
        columns={[{ key: "month", label: "Month" }, { key: "net", label: "Monthly net", num: true, fmt: (v) => fmtMoney(Math.abs(v)).replace("$", v < 0 ? "-$" : "$"), csv: (r) => Math.round(r.net) }, { key: "cumulative", label: "Cumulative", num: true, fmt: (v) => fmtMoney(Math.abs(v)).replace("$", v < 0 ? "-$" : "$"), csv: (r) => Math.round(r.cumulative) }]}
        render={(rows, x) => (<>
        <ResponsiveContainer width="100%" height={x.expanded ? x.height : 300}>
          <ComposedChart data={rows} margin={{ left: 10, right: 8 }}>
            <CartesianGrid vertical={false} stroke="#ebe6e1" />
            <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} interval={Math.ceil(rows.length / 12)} />
            <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={(v) => fmtMoney(Math.abs(v)).replace("$", v < 0 ? "-$" : "$")} />
            <Tooltip {...tip} formatter={(v) => fmtMoney(Math.abs(v)).replace("$", v < 0 ? "-$" : "$")} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine y={0} stroke="#3a3330" />
            <Bar animationDuration={900} animationEasing="ease-out" dataKey="net" name="Monthly net" maxBarSize={22} fill="#eaa22e" radius={[3, 3, 0, 0]} />
            <Line animationDuration={900} animationEasing="ease-out" dataKey="cumulative" name="Cumulative" stroke="#7d292b" strokeWidth={2.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg bg-[#faf7f4] p-3"><div className="text-xs text-muted">Contractual DSO</div><div className="font-bold text-ink">{f.dso} days</div></div>
          <div className="rounded-lg bg-[#faf7f4] p-3"><div className="text-xs text-muted">Retention</div><div className="font-bold text-ink">{fmtPct(f.retention)} · released final month</div></div>
          <div className={cx("rounded-lg p-3", trough < 0 ? "bg-warn-soft" : "bg-ok-soft")}><div className="text-xs text-muted">Lowest cumulative position</div><div className="font-bold text-ink">{fmtMoney(Math.abs(trough))} {trough < 0 ? "out" : "in"}</div></div>
        </div></>)} />
    </div>
  );
}
