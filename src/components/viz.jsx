// Modern data-display components (plain SVG + a shared hover tooltip).
// Palette validated with the dataviz validator (light surface): all six checks pass.
import { useId, useRef, useState } from "react";
import { cx, CountUp } from "./ui";

export const SERIES = ["#a8383b", "#2f6fde", "#c98316", "#0b9e8c"]; // maroon, blue, gold, teal – fixed order
export const SEQ = ["#f3dcdc", "#e6b9b9", "#d49494", "#bf6e6f", "#a8383b", "#8c2b2d", "#6f2224", "#561a1c", "#3f1315"]; // one hue, light → dark
export const fmtM = (v) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v / 1e3)}K`);
export const STATUS = { ok: "#1f8a4c", warn: "#c97a10", bad: "#c0392b" };
const INK = "#101517", MUTED = "#6b6560", LINE = "#ebe6e1";

/* ---------- shared hover tooltip ---------- */
function useTip() {
  const ref = useRef(null);
  const [t, setT] = useState(null);
  const show = (e, content) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setT({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, content });
  };
  const node = t && (
    <div className="pointer-events-none absolute z-20 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs shadow-lg fade-in"
      style={{ left: Math.min(Math.max(t.x, 70), t.w - 70), top: t.y - 12, transform: "translate(-50%, -100%)" }}>{t.content}</div>
  );
  return { ref, show, hide: () => setT(null), node };
}
const TipRow = ({ color, label, value }) => (
  <div className="flex items-center gap-2 whitespace-nowrap"><span className="h-2 w-2 rounded-full" style={{ background: color }} /><span className="text-muted">{label}</span><b className="ml-auto pl-3 tabular-nums text-ink">{value}</b></div>
);

/* ---------- sparkline ---------- */
export function Spark({ data, color = SERIES[0], height = 36, width = 120, fmt = (v) => v, labels }) {
  const id = useId().replace(/:/g, "");
  const [h, setH] = useState(null);
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * (width - 6) + 3, height - 4 - ((v - min) / span) * (height - 10)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
  const last = pts[pts.length - 1];
  const hi = h ?? data.length - 1;
  return (
    <div className="relative">
      <svg width={width} height={height} className="block overflow-visible"
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setH(Math.round(((e.clientX - r.left) / r.width) * (data.length - 1))); }} onMouseLeave={() => setH(null)}>
        <defs><linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.22" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <path d={`${d}L${last[0]},${height}L${pts[0][0]},${height}Z`} fill={`url(#g${id})`} />
        <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="draw" />
        {h != null && <line x1={pts[hi][0]} x2={pts[hi][0]} y1="0" y2={height} stroke={LINE} />}
        <circle cx={pts[hi][0]} cy={pts[hi][1]} r="4" fill={color} stroke="#fff" strokeWidth="2" />
      </svg>
      {h != null && <div className="pointer-events-none absolute -top-7 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-white" style={{ left: pts[hi][0], transform: "translateX(-50%)" }}>{labels ? `${labels[hi]} · ` : ""}{fmt(data[hi])}</div>}
    </div>
  );
}

/* ---------- KPI tile with trend ---------- */
export function KpiTile({ label, value, sub, series, labels, fmt, delta, good = true, color = SERIES[0], icon: Icon, delay = 0 }) {
  return (
    <div className="card lift rise relative overflow-hidden p-4" style={{ animationDelay: `${delay * 70}ms` }}>
      <div className="flex items-center gap-2 text-xs font-medium text-muted">{Icon && <Icon size={14} style={{ color }} />}{label}</div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div className="text-[28px] font-bold leading-none tracking-tight text-ink tabular-nums"><CountUp value={value} /></div>
        {series && <Spark data={series} labels={labels} fmt={fmt} color={color} width={96} height={34} />}
      </div>
      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted">
        {delta && <span className={cx("shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-semibold", good ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>{delta.startsWith("−") ? "▼" : "▲"} {delta.replace(/^[+−]/, "")}</span>}
        {sub && <span className="truncate">{sub}</span>}
      </div>
    </div>
  );
}

/* ---------- radial progress ---------- */
export function Ring({ value, max = 100, size = 84, stroke = 9, color = SERIES[0], label, sub }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, value / max));
  return (
    <div className="flex items-center gap-3">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1ece7" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1)" }} />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="rotate-90 origin-center" style={{ fontSize: size * 0.22, fontWeight: 700, fill: INK }}>{Math.round(p * 100)}%</text>
      </svg>
      {(label || sub) && <div><div className="text-sm font-semibold text-ink">{label}</div>{sub && <div className="text-xs text-muted">{sub}</div>}</div>}
    </div>
  );
}

/* ---------- stage flow: one segmented bar of open value + per-stage rows ---------- */
export function StageFlow({ data, onPick, hideEmpty }) {
  const tip = useTip();
  const live = data.filter((d) => d.value > 0);
  const total = live.reduce((a, d) => a + d.value, 0) || 1;
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  return (
    <div ref={tip.ref} className="relative">
      <div className="flex h-11 w-full gap-[2px] overflow-hidden rounded-xl">
        {live.map((d) => {
          const i = data.indexOf(d);
          return (
            <button key={d.stage} onClick={() => onPick?.(d)} onMouseMove={(e) => tip.show(e, <><div className="mb-1 font-semibold text-ink">{d.label}</div><TipRow color={SEQ[i]} label="Open value" value={`$${d.value.toFixed(1)}M`} /><TipRow color={SEQ[i]} label="Opportunities" value={d.count} /></>)} onMouseLeave={tip.hide}
              className="grow-x relative h-full min-w-[6px] transition hover:brightness-110" style={{ width: `${(d.value / total) * 100}%`, background: SEQ[i], animationDelay: `${i * 60}ms` }}>
              {d.value / total > 0.08 && <span className={cx("absolute inset-0 grid place-items-center text-[11px] font-bold", i >= 4 ? "text-white" : "text-ink")}>{d.stage}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {data.map((d, i) => (hideEmpty && !d.count ? null :
          <button key={d.stage} onClick={() => onPick?.(d)} className="group flex items-center gap-3 rounded-lg px-1 py-1 text-left hover:bg-[#faf7f4]">
            <span className="h-3 w-3 shrink-0 rounded-[4px]" style={{ background: SEQ[i] }} />
            <span className={cx("w-40 shrink-0 truncate text-xs font-semibold", d.count ? "text-ink" : "text-muted")}>{d.label}</span>
            <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#f1ece7]"><span className="grow-x absolute inset-y-0 left-0 rounded-full" style={{ width: `${(d.count / maxCount) * 100}%`, background: SEQ[i] }} /></span>
            <span className="w-6 text-right text-xs tabular-nums text-muted">{d.count}</span>
            <span className={cx("w-14 text-right text-xs font-semibold tabular-nums", d.count ? "text-ink" : "text-muted")}>{d.count ? `$${d.value.toFixed(1)}M` : "—"}</span>
          </button>
        ))}
      </div>
      {tip.node}
    </div>
  );
}

/* ---------- waterfall bridge (as bid → deltas → as sold) ---------- */
export function Waterfall({ start, steps, endLabel = "As sold", startLabel = "As bid", height = 220, fmt = (v) => v }) {
  const tip = useTip();
  let run = start;
  const bars = [{ label: startLabel, from: 0, to: start, kind: "total" }];
  steps.forEach((s) => { bars.push({ label: s.label, from: run, to: run + s.value, kind: s.value >= 0 ? "up" : "down", v: s.value }); run += s.value; });
  bars.push({ label: endLabel, from: 0, to: run, kind: "total" });
  const hi = Math.max(...bars.map((b) => Math.max(b.from, b.to)));
  const minV = Math.min(...bars.map((b) => Math.min(b.kind === "total" ? b.to : b.from, b.to)));
  const broken = minV > 0 && (hi - minV) / hi < 0.35; // small deltas: zoom in and show an axis break
  const lo = broken ? minV - (hi - minV) * 1.2 : Math.min(0, minV);
  const W = 100 / bars.length, pad = 28, H = height - pad - 18;
  const y = (v) => 18 + H - ((v - lo) / (hi - lo || 1)) * H;
  const color = { total: "#3a3330", up: STATUS.ok, down: STATUS.bad };
  return (
    <div ref={tip.ref} className="relative">
      <svg width="100%" height={height} className="block">
        <line x1="0" x2="100%" y1={y(lo)} y2={y(lo)} stroke={LINE} />
        {broken && <g>{bars.map((b, i) => b.kind === "total" ? <path key={i} d={`M0,0 l6,-4 l6,4 l6,-4 l6,4`} transform={`translate(0, ${y(lo) - 8})`} style={{ transform: `translate(calc(${i * W + W / 2}% - 12px), ${y(lo) - 8}px)` }} fill="none" stroke="#fff" strokeWidth="2.5" /> : null)}<text x="100%" y="10" textAnchor="end" style={{ fontSize: 10, fill: MUTED }}>Zoomed – axis starts at {fmt(lo)}</text></g>}
        {bars.map((b, i) => {
          const top = y(Math.max(b.from, b.to)), bot = Math.min(y(lo), y(Math.max(lo, Math.min(b.from, b.to))));
          return (
            <g key={i} onMouseMove={(e) => tip.show(e, <><div className="mb-1 font-semibold text-ink">{b.label}</div><TipRow color={color[b.kind]} label={b.kind === "total" ? "Value" : "Change"} value={b.kind === "total" ? fmt(b.to) : `${b.v >= 0 ? "+" : "−"}${fmt(Math.abs(b.v))}`} /></>)} onMouseLeave={tip.hide}>
              <rect x={`${i * W + W * 0.18}%`} y={0} width={`${W * 0.64}%`} height={height} fill="transparent" />
              <rect className="grow-y" x={`${i * W + W * 0.22}%`} y={top} width={`${W * 0.56}%`} height={Math.max(2, bot - top)} rx="4" fill={color[b.kind]} style={{ animationDelay: `${i * 80}ms` }} />
              {i < bars.length - 1 && <line x1={`${i * W + W * 0.78}%`} x2={`${(i + 1) * W + W * 0.22}%`} y1={y(b.to)} y2={y(b.to)} stroke={MUTED} strokeDasharray="3 3" strokeWidth="1" />}
              <text x={`${i * W + W / 2}%`} y={top - 5} textAnchor="middle" style={{ fontSize: 11, fontWeight: 600, fill: INK }}>{b.kind === "total" ? fmt(b.to) : `${b.v >= 0 ? "+" : "−"}${fmt(Math.abs(b.v))}`}</text>
              <text x={`${i * W + W / 2}%`} y={height - 8} textAnchor="middle" style={{ fontSize: 11, fill: MUTED }}>{b.label.length > 14 ? b.label.slice(0, 13) + "…" : b.label}</text>
            </g>
          );
        })}
      </svg>
      {tip.node}
    </div>
  );
}

/* ---------- bullet chart (actual vs target) ---------- */
export function Bullet({ label, value, target, max, fmt = (v) => v, lowerIsBetter }) {
  const good = lowerIsBetter ? value <= target : value >= target;
  const m = max || Math.max(value, target) * 1.3;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm"><span className="font-semibold text-ink">{label}</span>
        <span className="tabular-nums"><b className="text-ink">{fmt(value)}</b><span className="ml-1.5 text-[11px] text-muted">target {fmt(target)}</span></span></div>
      <div className="relative mt-1.5 h-3 rounded-full bg-[#f1ece7]">
        <div className="absolute inset-y-0 left-0 rounded-full bg-[#e5ded7]" style={{ width: `${(target / m) * 100}%` }} />
        <div className="grow-x absolute left-0 top-[3px] h-1.5 rounded-full" style={{ width: `${Math.min(100, (value / m) * 100)}%`, background: good ? STATUS.ok : STATUS.warn }} />
        <div className="absolute -top-1 h-5 w-[3px] rounded-full bg-ink" style={{ left: `calc(${(target / m) * 100}% - 1px)` }} title="Target" />
      </div>
      <div className={cx("mt-1 text-[11px] font-semibold", good ? "text-ok" : "text-warn")}>{good ? "✓ On or better than target" : "! Below target – shown to approvers"}</div>
    </div>
  );
}

/* ---------- waffle (100 squares = proportions) ---------- */
export function Waffle({ parts, cols = 20 }) {
  const tip = useTip();
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  let cells = [];
  parts.forEach((p, pi) => { const n = Math.round((p.value / total) * cols * 5); for (let k = 0; k < n; k++) cells.push(pi); });
  cells = cells.slice(0, cols * 5);
  while (cells.length < cols * 5) cells.push(parts.length - 1);
  return (
    <div ref={tip.ref} className="relative">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {cells.map((pi, i) => <div key={i} className="pop aspect-square rounded-[4px]" style={{ background: parts[pi].color, animationDelay: `${i * 12}ms` }}
          onMouseMove={(e) => tip.show(e, <TipRow color={parts[pi].color} label={parts[pi].name} value={`${parts[pi].value} · ${Math.round((parts[pi].value / total) * 100)}%`} />)} onMouseLeave={tip.hide} />)}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {parts.map((p) => <span key={p.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: p.color }} /><span className="text-muted">{p.name}</span><b className="tabular-nums text-ink">{p.value}</b></span>)}
      </div>
      {tip.node}
    </div>
  );
}

/* ---------- deadline timeline: one lane per item, dot at days-to-due ---------- */
export function DeadlineTimeline({ items, days = 21, onPick }) {
  const ticks = [0, 7, 14, 21].filter((d) => d <= days);
  return (
    <div>
      <div className="grid grid-cols-[minmax(140px,38%)_1fr_40px] gap-2 px-1"><span />
        <div className="relative h-4">
          {ticks.map((d) => <span key={d} className="absolute -translate-x-1/2 text-[10px] text-muted" style={{ left: `${(d / days) * 100}%` }}>{d === 0 ? "Today" : `+${d}d`}</span>)}
        </div>
      </div>
      <div className="space-y-1">
        {items.map((it, i) => {
          const x = (Math.max(0, Math.min(days, it.days)) / days) * 100;
          const col = it.days <= 5 ? STATUS.bad : it.days <= 14 ? STATUS.warn : SERIES[1];
          return (
            <button key={it.id} onClick={() => onPick?.(it)} className="group grid w-full grid-cols-[minmax(140px,38%)_1fr_40px] items-center gap-2 rounded-lg px-1 py-1.5 text-left hover:bg-[#faf7f4]">
              <span className="min-w-0"><span className="block truncate text-xs font-semibold text-ink">{it.name}</span><span className="block truncate text-[10px] text-muted">{it.sub}</span></span>
              <span className="relative h-5">
                {ticks.map((d) => <span key={d} className="absolute inset-y-0 w-px bg-line" style={{ left: `${(d / days) * 100}%` }} />)}
                <span className="grow-x absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full" style={{ width: `${x}%`, background: col, opacity: 0.35, animationDelay: `${i * 70}ms` }} />
                <span className="pop absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow" style={{ left: `${x}%`, background: col, animationDelay: `${i * 70 + 300}ms` }} />
              </span>
              <span className="text-right text-xs font-bold tabular-nums" style={{ color: col }}>{it.days}d</span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-4 text-[11px] text-muted">
        {[["≤ 5 days", STATUS.bad], ["≤ 14 days", STATUS.warn], ["Later", SERIES[1]]].map(([l, c]) => <span key={l} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span>)}
      </div>
    </div>
  );
}

/* ---------- squarified-ish treemap (slice & dice by value) ---------- */
export function Treemap({ data, height = 220, fmt = (v) => v }) {
  const tip = useTip();
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const sorted = [...data].sort((a, b) => b.value - a.value);
  // two rows: biggest items fill the first row until ~60%
  const rows = [[], []]; let acc = 0;
  sorted.forEach((d) => { (acc / total < 0.6 ? rows[0] : rows[1]).push(d); acc += d.value; });
  const rowTotals = rows.map((r) => r.reduce((a, d) => a + d.value, 0));
  return (
    <div ref={tip.ref} className="relative flex flex-col gap-[2px] overflow-hidden rounded-xl" style={{ height }}>
      {rows.filter((r) => r.length).map((r, ri) => (
        <div key={ri} className="flex gap-[2px]" style={{ height: `${(rowTotals[ri] / total) * 100}%` }}>
          {r.map((d) => {
            const i = sorted.indexOf(d);
            const bg = SEQ[Math.max(1, 7 - i)];
            return (
              <div key={d.name} className="pop relative flex flex-col justify-end p-2.5 transition hover:brightness-110" style={{ width: `${(d.value / rowTotals[ri]) * 100}%`, background: bg, animationDelay: `${i * 70}ms` }}
                onMouseMove={(e) => tip.show(e, <><div className="mb-1 font-semibold text-ink">{d.name}</div><TipRow color={bg} label="Open value" value={fmt(d.value)} /><TipRow color={bg} label="Share" value={`${Math.round((d.value / total) * 100)}%`} /></>)} onMouseLeave={tip.hide}>
                {d.value / rowTotals[ri] >= 0.12 && <>
                <div className={cx("truncate text-xs font-semibold", i < 4 ? "text-white" : "text-ink")}>{d.name}</div>
                <div className={cx("text-sm font-bold tabular-nums", i < 4 ? "text-white" : "text-ink")}>{fmt(d.value)}</div></>}
              </div>
            );
          })}
        </div>
      ))}
      {tip.node}
    </div>
  );
}
