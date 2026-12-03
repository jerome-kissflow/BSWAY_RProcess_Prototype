// A card that holds a chart and opens it full screen with filters, a data table and CSV / PDF export.
// render(rows, { expanded, height }) draws the chart from whatever rows survive the filters.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, X, Download, FileText, RotateCcw, Filter, Table2, Loader2 } from "lucide-react";
import { Card, cx } from "./ui";
import { downloadCSV, downloadPDF } from "../lib/export";

const uniq = (rows, key) => [...new Set(rows.map((r) => r[key]).flat().filter((v) => v !== undefined && v !== null && v !== ""))];

export function applyFilters(rows, filters, sel) {
  return rows.filter((r) => filters.every((f) => {
    const s = sel[f.key];
    if (f.type === "range") {
      if (!s) return true;
      const opts = f.options || uniq(rows, f.key);
      const i = opts.indexOf(r[f.key]);
      return i >= s[0] && i <= s[1];
    }
    if (!s || !s.length) return true;
    const v = r[f.key];
    return Array.isArray(v) ? v.some((x) => s.includes(x)) : s.includes(v);
  }));
}

function describe(filters, sel, allRows) {
  const parts = filters.map((f) => {
    const s = sel[f.key];
    if (f.type === "range") { if (!s) return null; const o = f.options || uniq(allRows, f.key); return `${f.label} ${o[s[0]]}–${o[s[1]]}`; }
    return s && s.length ? `${f.label}: ${s.join(", ")}` : null;
  }).filter(Boolean);
  return parts.length ? parts.join(" · ") : "None (all data)";
}

function FilterBar({ filters, rows, sel, setSel }) {
  return (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
      {filters.map((f) => {
        const opts = f.options || uniq(rows, f.key);
        if (f.type === "range") {
          const s = sel[f.key] || [0, opts.length - 1];
          const set = (k, v) => { const n = [...s]; n[k] = Number(v); if (n[0] > n[1]) n[1 - k] = n[k]; setSel({ ...sel, [f.key]: n }); };
          return (
            <div key={f.key}>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{f.label}</div>
              <div className="flex items-center gap-2 text-sm">
                <select value={s[0]} onChange={(e) => set(0, e.target.value)} className="h-8 rounded-lg border border-line bg-white px-2">{opts.map((o, i) => <option key={o} value={i}>{o}</option>)}</select>
                <span className="text-muted">to</span>
                <select value={s[1]} onChange={(e) => set(1, e.target.value)} className="h-8 rounded-lg border border-line bg-white px-2">{opts.map((o, i) => <option key={o} value={i}>{o}</option>)}</select>
              </div>
            </div>
          );
        }
        const s = sel[f.key] || [];
        const toggle = (o) => setSel({ ...sel, [f.key]: s.includes(o) ? s.filter((x) => x !== o) : [...s, o] });
        return (
          <div key={f.key} className="min-w-0">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{f.label}</div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setSel({ ...sel, [f.key]: [] })} className={cx("h-7 rounded-full border px-2.5 text-xs font-semibold transition", !s.length ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink")}>All</button>
              {opts.map((o) => (
                <button key={o} onClick={() => toggle(o)} aria-pressed={s.includes(o)}
                  className={cx("h-7 rounded-full border px-2.5 text-xs font-semibold transition", s.includes(o) ? "border-brand bg-brand-soft text-brand" : "border-line bg-white text-ink hover:border-gold")}>{o}</button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DataTable({ columns, rows }) {
  return (
    <div className="overflow-auto rounded-xl border border-line scrollbar-thin">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="sticky top-0 bg-[#faf7f4]"><tr>{columns.map((c) => <th key={c.key} className={cx("px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted", c.num && "text-right")}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {columns.map((c) => <td key={c.key} className={cx("px-3 py-2 text-ink", c.num && "text-right tabular-nums")}>{c.fmt ? c.fmt(r[c.key], r) : r[c.key]}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-muted">No rows match these filters.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function ChartModal({ title, sub, rows, filters = [], columns, render, onClose, tableRows }) {
  const [sel, setSel] = useState({});
  const [view, setView] = useState("chart");
  const [busy, setBusy] = useState(false);
  const chartRef = useRef();
  const filtered = useMemo(() => applyFilters(rows, filters, sel), [rows, filters, sel]);
  const tRows = tableRows ? tableRows(filtered) : filtered;
  const cols = columns || Object.keys(rows[0] || {}).map((k) => ({ key: k, label: k }));
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);
  const pdf = async () => {
    setBusy(true);
    try { await downloadPDF({ title, sub, filters: describe(filters, sel, rows), node: view === "chart" ? chartRef.current : null, columns: cols, rows: tRows }); }
    finally { setBusy(false); }
  };
  const active = Object.values(sel).some((v) => v && v.length);
  return createPortal(
    <div className="backdrop-in fixed inset-0 z-[70] flex items-stretch justify-center bg-ink/50 p-0 sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="pop flex w-full max-w-[1500px] flex-col overflow-hidden bg-white shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold text-ink">{title}</h2>
            {sub && <p className="truncate text-xs text-muted">{sub}</p>}
          </div>
          <div className="order-last flex w-full items-center gap-2 sm:order-none sm:w-auto">
          <div className="flex rounded-lg border border-line p-0.5 text-xs font-semibold">
            {[["chart", "Chart", Maximize2], ["table", "Table", Table2]].map(([k, l, I]) => (
              <button key={k} onClick={() => setView(k)} className={cx("flex h-7 items-center gap-1.5 rounded-md px-2.5", view === k ? "bg-ink text-white" : "text-muted hover:text-ink")}><I size={13} />{l}</button>
            ))}
          </div>
          <button onClick={() => downloadCSV(title, cols, tRows)} className="press flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-ink hover:bg-[#f7f4f1]"><Download size={14} /> CSV</button>
          <button onClick={pdf} disabled={busy} className="press flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-dark">{busy ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} PDF</button>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-[#f1eeea] hover:text-ink"><X size={18} /></button>
        </div>
        {filters.length > 0 && (
          <div className="flex items-start gap-3 border-b border-line bg-[#fcfaf8] px-5 py-3">
            <Filter size={15} className="mt-5 shrink-0 text-muted" />
            <div className="min-w-0 flex-1"><FilterBar filters={filters} rows={rows} sel={sel} setSel={setSel} /></div>
            {active && <button onClick={() => setSel({})} className="mt-4 flex shrink-0 items-center gap-1 text-xs font-semibold text-brand"><RotateCcw size={12} /> Reset</button>}
          </div>
        )}
        <div className="flex-1 overflow-auto p-5 scrollbar-thin">
          <div className="mb-3 text-xs text-muted">{filtered.length} of {rows.length} records{active && <> · filtered by {describe(filters, sel, rows)}</>}</div>
          {view === "chart" ? (
            <>
              <div ref={chartRef} className="rounded-xl bg-white p-2">{filtered.length ? render(filtered, { expanded: true, height: 440 }) : <div className="grid h-60 place-items-center text-sm text-muted">No data for these filters.</div>}</div>
              <div className="mt-6"><DataTable columns={cols} rows={tRows.slice(0, 50)} /></div>
            </>
          ) : <DataTable columns={cols} rows={tRows} />}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function ChartCard({ title, sub, rows, filters, columns, render, tableRows, action, className, delay, height }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Card delay={delay} className={className} title={title} sub={sub}
        action={<div className="flex items-center gap-1.5">{action}
          <button onClick={() => setOpen(true)} title="Open full screen – filter and export" aria-label={`Open ${title} full screen`}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-line text-muted transition hover:border-gold hover:text-ink"><Maximize2 size={13} /></button></div>}>
        {render(rows, { expanded: false, height })}
      </Card>
      {open && <ChartModal title={title} sub={sub} rows={rows} filters={filters} columns={columns} render={render} tableRows={tableRows} onClose={() => setOpen(false)} />}
    </>
  );
}

// Full-screen button for a chart that already sits inside its own layout
export function ExpandChart({ title, sub, rows, filters, columns, render }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} title="Open full screen – filter and export" aria-label={`Open ${title} full screen`}
        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-line bg-white text-muted transition hover:border-gold hover:text-ink"><Maximize2 size={13} /></button>
      {open && <ChartModal title={title} sub={sub} rows={rows} filters={filters} columns={columns} render={render} onClose={() => setOpen(false)} />}
    </>
  );
}
