import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ComposedChart, Bar, Line, ReferenceLine } from "recharts";
import { FlaskConical, Users, Truck, Scale, TrendingUp, Wallet, CheckCircle2, AlertTriangle } from "lucide-react";
import { curve, cashflow, fmtMoney, fmtPct } from "../data";
import { Badge, Card, Stat, cx } from "../components/ui";

const PALETTE = ["#7d292b", "#eaa22e", "#d2873a", "#3a3330", "#2f6fde", "#1f8a4c"];
const axis = { fontSize: 11, fill: "#8a827b" };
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gold/40 bg-gold-soft p-4">
        <FlaskConical className="text-[#9a6510]" size={20} />
        <div className="flex-1">
          <div className="font-semibold text-ink">Concept – Schedule of Values (being designed with BrandSafway)</div>
          <div className="text-sm text-muted">Agreed on design call 3: load real curves instead of averages. The SoV comes before the Financial Summary and feeds it. For T&amp;M it produces most of the summary from rates.</div>
        </div>
        <Badge tone="gold">New module</Badge>
      </div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat delay={0} icon={Users} label="Peak headcount" value={peak} sub={`Average ${avg} – what the old form captured`} />
        <Stat delay={1} icon={Truck} tone="gold" label="Peak scaffold on site" value={`${Math.max(...tons)} t`} sub="Parabolic, not flat" />
        <Stat delay={2} icon={Scale} tone={balanced ? "ok" : "warn"} label="ERR check" value={fmtPct(err)} sub={balanced ? "Rental, ERR and fleet tie out" : "Out of balance – review rental vs fleet"} />
        <Stat delay={3} icon={TrendingUp} tone="info" label="Duration" value={`${m} months`} sub={`${o.contractType} contract`} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card delay={4} title="Headcount curve by discipline" sub="Workers on site per month">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={headcount} margin={{ left: -20, right: 8 }}>
              <CartesianGrid vertical={false} stroke="#ebe6e1" />
              <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} interval={Math.ceil(m / 8)} />
              <YAxis tick={axis} axisLine={false} tickLine={false} />
              <Tooltip {...tip} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine y={avg} stroke="#8a827b" strokeDasharray="4 4" label={{ value: `avg ${avg}`, position: "insideTopRight", fontSize: 10, fill: "#8a827b" }} />
              {series.map((s, i) => <Area animationDuration={900} animationEasing="ease-out" key={s.d} type="monotone" dataKey={s.d} stackId="1" stroke={PALETTE[i]} fill={PALETTE[i]} fillOpacity={0.75} />)}
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card delay={5} title="Fleet curve by major group" sub="What is on rent, and when">
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={fleet} margin={{ left: -10, right: 0 }}>
              <CartesianGrid vertical={false} stroke="#ebe6e1" />
              <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} interval={Math.ceil(m / 8)} />
              <YAxis yAxisId="t" tick={axis} axisLine={false} tickLine={false} />
              <YAxis yAxisId="u" orientation="right" tick={axis} axisLine={false} tickLine={false} />
              <Tooltip {...tip} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Area animationDuration={900} animationEasing="ease-out" yAxisId="t" type="monotone" dataKey="Scaffold (tons)" stroke="#7d292b" fill="#7d292b" fillOpacity={0.18} strokeWidth={2} />
              <Line animationDuration={900} animationEasing="ease-out" yAxisId="u" type="stepAfter" dataKey="Motorized (units)" stroke="#eaa22e" strokeWidth={2.5} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <Card delay={6} title="Open design points (for the BrandSafway working session)">
        <ul className="grid gap-2 text-sm text-muted md:grid-cols-2">
          <li>• Fleet groups: scaffold and motorized only, or also hoists and others?</li>
          <li>• Headcount disciplines: tied to service lines, or a separate craft list?</li>
          <li>• Utilization assumption used to check rental vs fleet needed.</li>
          <li>• T&amp;M: which rates turn the SoV into the Financial Summary automatically?</li>
        </ul>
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
        <Card delay={8} className="xl:col-span-2" title="KPIs vs branch AOP" sub={`${o.branch} targets`}>
          <div className="space-y-3">
            {[...f.kpis, { k: "DSO (days)", contract: f.dso, target: f.dsoTarget, days: true }].map((k) => {
              const good = k.days ? k.contract <= k.target : k.contract >= k.target;
              return (
                <div key={k.k} className="flex items-center gap-3 rounded-lg border border-line p-3">
                  {good ? <CheckCircle2 size={17} className="text-ok" /> : <AlertTriangle size={17} className="text-warn" />}
                  <div className="flex-1 text-sm font-semibold text-ink">{k.k}</div>
                  <div className="text-right text-sm"><div className="font-bold text-ink">{k.days ? k.contract : fmtPct(k.contract)}</div><div className="text-[11px] text-muted">target {k.days ? k.target : fmtPct(k.target)}</div></div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">Variances are shown to approvers, not blocked.</p>
        </Card>
      </div>
      <Card delay={4} title="As-bid cash flow" sub="Monthly net cash flow (bars) and cumulative position (line). Retention is held back and released at the end."
        action={<div className="flex gap-1.5"><Badge tone="muted">Manual monthly %</Badge><Badge tone="gold">Subcontract & retention rows</Badge></div>}>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={cf} margin={{ left: 10, right: 8 }}>
            <CartesianGrid vertical={false} stroke="#ebe6e1" />
            <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} interval={Math.ceil(cf.length / 12)} />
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
        </div>
      </Card>
    </div>
  );
}
