import { useEffect, useRef, useState } from "react";
import { Check, Circle, X } from "lucide-react";
import { STAGES } from "../data";

export const cx = (...a) => a.filter(Boolean).join(" ");

const TONES = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  info: "bg-info-soft text-info",
  brand: "bg-brand-soft text-brand",
  gold: "bg-gold-soft text-[#9a6510]",
  muted: "bg-[#f1eeea] text-muted",
};

// Animated number: counts up from 0 to the value, keeping any prefix/suffix ("$271M", "69%", "0.8 d")
export function CountUp({ value, duration = 900 }) {
  const m = String(value).match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/);
  const target = m ? parseFloat(m[2].replace(/,/g, "")) : null;
  const decimals = m && m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const [n, setN] = useState(target === null ? value : 0);
  const raf = useRef();
  useEffect(() => {
    if (target === null) return;
    const start = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setN(target * e);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    // If the tab is hidden, rAF never fires; make sure the final value still shows
    const done = setTimeout(() => setN(target), duration + 400);
    return () => { cancelAnimationFrame(raf.current); clearTimeout(done); };
  }, [target]);
  if (target === null) return <>{value}</>;
  return <>{m[1]}{n.toFixed(decimals)}{m[3]}</>;
}

export function Badge({ tone = "muted", children, className }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap", TONES[tone], className)}>{children}</span>;
}

export function Button({ variant = "primary", size = "md", className, children, ...p }) {
  const v = {
    primary: "bg-brand text-white hover:bg-brand-dark disabled:bg-[#d8c9c9] disabled:cursor-not-allowed",
    gold: "bg-gold text-ink hover:brightness-95",
    ghost: "bg-white border border-line text-ink hover:bg-[#f7f4f1]",
    danger: "bg-white border border-bad/30 text-bad hover:bg-bad-soft",
    ok: "bg-ok text-white hover:brightness-95",
  }[variant];
  const s = size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm";
  return <button className={cx("press inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition", v, s, className)} {...p}>{children}</button>;
}

export function Card({ className, children, title, action, sub, delay = 0 }) {
  return (
    <div className={cx("card rise", className)} style={{ animationDelay: `${delay * 70}ms` }}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <div>
            {title && <h3 className="text-[15px] font-semibold text-ink">{title}</h3>}
            {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5 pt-3">{children}</div>
    </div>
  );
}

export function Stat({ label, value, sub, icon: Icon, tone = "brand", trend, delay = 0 }) {
  const ring = { brand: "bg-brand-soft text-brand", gold: "bg-gold-soft text-[#9a6510]", ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", info: "bg-info-soft text-info", bad: "bg-bad-soft text-bad" }[tone];
  return (
    <div className="card lift rise flex items-start gap-4 p-4" style={{ animationDelay: `${delay * 70}ms` }}>
      {Icon && <div className={cx("pop grid h-10 w-10 shrink-0 place-items-center rounded-xl", ring)} style={{ animationDelay: `${delay * 70 + 120}ms` }}><Icon size={19} /></div>}
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted">{label}</div>
        <div className="mt-0.5 text-2xl font-bold tracking-tight text-ink tabular-nums"><CountUp value={value} /></div>
        {sub && <div className="mt-0.5 text-xs text-muted">{sub}{trend && <span className={cx("ml-1 font-semibold", trend.startsWith("-") ? "text-ok" : "text-ok")}>{trend}</span>}</div>}
      </div>
    </div>
  );
}

export function Avatar({ name, size = 28 }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return <span style={{ width: size, height: size, fontSize: size * 0.38 }} className="inline-grid shrink-0 place-items-center rounded-full bg-ink-2 font-semibold text-gold">{initials}</span>;
}

export function PageHeader({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

// R0 → R5 breadcrumb tracker
export function StageTracker({ opp, compact }) {
  const cur = STAGES.findIndex((s) => s.id === opp.stage);
  return (
    <div className="flex w-full items-center overflow-x-auto scrollbar-thin">
      {STAGES.map((s, i) => {
        const done = i < cur || (i === cur && opp.closed === "Complete");
        const active = i === cur && !opp.closed;
        const stopped = i === cur && (opp.closed === "No-Go" || opp.closed === "Lost");
        return (
          <div key={s.id} className="flex flex-1 items-center">
            <div className="flex min-w-[78px] flex-col items-center text-center">
              <div style={{ animationDelay: `${i * 60}ms` }} className={cx("pop grid h-7 w-7 place-items-center rounded-full border-2 text-[11px] font-bold",
                done && "border-ok bg-ok text-white",
                active && "pulse-ring border-gold bg-gold text-ink",
                stopped && "border-bad bg-bad text-white",
                !done && !active && !stopped && "border-line bg-white text-muted")}>
                {done ? <Check size={14} /> : stopped ? <X size={14} /> : active ? <Circle size={8} fill="currentColor" /> : i + 1}
              </div>
              {!compact && <div className={cx("mt-1.5 text-[11px] font-semibold", active ? "text-ink" : "text-muted")}>{s.short}</div>}
              {!compact && <div className="text-[10px] leading-tight text-muted">{s.label}</div>}
            </div>
            {i < STAGES.length - 1 && <div className="relative mx-1 h-0.5 flex-1 overflow-hidden rounded bg-line">{i < cur && <div className="drawline absolute inset-0 bg-ok" style={{ animationDelay: `${150 + i * 90}ms` }} />}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function Empty({ icon: Icon, title, sub }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      {Icon && <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#f1eeea] text-muted"><Icon size={22} /></div>}
      <div className="font-semibold text-ink">{title}</div>
      {sub && <div className="mt-1 max-w-sm text-sm text-muted">{sub}</div>}
    </div>
  );
}

export function Field({ label, value }) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-ink">{value || "—"}</div>
    </div>
  );
}
