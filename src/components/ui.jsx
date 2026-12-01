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
  return <button className={cx("inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition", v, s, className)} {...p}>{children}</button>;
}

export function Card({ className, children, title, action, sub }) {
  return (
    <div className={cx("card", className)}>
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

export function Stat({ label, value, sub, icon: Icon, tone = "brand", trend }) {
  const ring = { brand: "bg-brand-soft text-brand", gold: "bg-gold-soft text-[#9a6510]", ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", info: "bg-info-soft text-info", bad: "bg-bad-soft text-bad" }[tone];
  return (
    <div className="card flex items-start gap-4 p-4">
      {Icon && <div className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", ring)}><Icon size={19} /></div>}
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted">{label}</div>
        <div className="mt-0.5 text-2xl font-bold tracking-tight text-ink">{value}</div>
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
              <div className={cx("grid h-7 w-7 place-items-center rounded-full border-2 text-[11px] font-bold",
                done && "border-ok bg-ok text-white",
                active && "border-gold bg-gold text-ink ring-4 ring-gold/20",
                stopped && "border-bad bg-bad text-white",
                !done && !active && !stopped && "border-line bg-white text-muted")}>
                {done ? <Check size={14} /> : stopped ? <X size={14} /> : active ? <Circle size={8} fill="currentColor" /> : i + 1}
              </div>
              {!compact && <div className={cx("mt-1.5 text-[11px] font-semibold", active ? "text-ink" : "text-muted")}>{s.short}</div>}
              {!compact && <div className="text-[10px] leading-tight text-muted">{s.label}</div>}
            </div>
            {i < STAGES.length - 1 && <div className={cx("mx-1 h-0.5 flex-1 rounded", i < cur ? "bg-ok" : "bg-line")} />}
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
