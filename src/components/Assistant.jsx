import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, X, Send, Trash2, Cpu, Database, BookOpen, ArrowUpRight, Loader2 } from "lucide-react";
import { useStore } from "../store";
import { answer, SUGGESTIONS, SEMANTIC_BANK, entityHint } from "../ai/assistant";
import { loadLLM, semanticMatch, llmReady } from "../ai/llm";
import { cx } from "./ui";

function Rich({ text }) {
  const inline = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <b key={i} className="font-semibold text-ink">{p.slice(2, -2)}</b> : p));
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((l, i) => (l.startsWith("• ") ? <div key={i} className="flex gap-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-muted" /><span>{inline(l.slice(2))}</span></div> : <p key={i}>{inline(l)}</p>))}
    </div>
  );
}

const SOURCE = { data: [Database, "From live R-Process data"], faq: [BookOpen, "From the R-Process FAQ"] };

function Msg({ m, onChip, onLink }) {
  if (m.role === "user") return <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2 text-sm text-white">{m.text}</div></div>;
  const src = SOURCE[m.source];
  return (
    <div className="flex gap-2">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-brand to-gold text-white"><Sparkles size={13} /></span>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-md border border-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#3a3330]">
          {m.understood && <div className="mb-1.5 flex items-center gap-1 text-[11px] text-muted"><Cpu size={11} /> Understood as “{m.understood}”</div>}
          <Rich text={m.text} />
          {m.table && (
            <div className="mt-2 overflow-x-auto rounded-lg border border-line scrollbar-thin">
              <table className="w-full text-xs">
                <thead className="bg-[#faf7f4]"><tr>{m.table.columns.map((c) => <th key={c.key} className="px-2 py-1.5 text-left font-semibold text-muted">{c.label}</th>)}</tr></thead>
                <tbody>{m.table.rows.map((r, i) => (
                  <tr key={i} onClick={() => r.to && onLink(r.to)} className={cx("border-t border-line", r.to && "cursor-pointer hover:bg-gold-soft")}>
                    {m.table.columns.map((c) => <td key={c.key} className="whitespace-nowrap px-2 py-1.5 text-ink">{r[c.key]}</td>)}
                  </tr>))}</tbody>
              </table>
            </div>
          )}
          {m.links?.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.links.map((l) => <button key={l.to} onClick={() => onLink(l.to)} className="flex items-center gap-1 rounded-md bg-brand-soft px-2 py-1 text-xs font-semibold text-brand hover:brightness-95">{l.label} <ArrowUpRight size={12} /></button>)}</div>}
        </div>
        {src && <div className="mt-1 flex items-center gap-1 pl-1 text-[10.5px] text-muted">{(() => { const I = src[0]; return <I size={11} />; })()} {src[1]}</div>}
        {m.chips?.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{m.chips.map((c) => <button key={c} onClick={() => onChip(c)} className="rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink hover:border-gold">{c}</button>)}</div>}
      </div>
    </div>
  );
}

export function Assistant() {
  const { opps, role, roleId, tour } = useStore();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [llm, setLlm] = useState({ on: false, pct: 0, state: llmReady() ? "ready" : "off" });
  const end = useRef();
  const input = useRef();
  const ctx = { opps, role, roleId };

  const send = async (text) => {
    const t = text.trim();
    if (!t || busy) return;
    setQ("");
    setMsgs((m) => [...m, { role: "user", text: t }]);
    setBusy(true);
    await new Promise((r) => setTimeout(r, 450 + Math.random() * 350));
    let a = answer(t, ctx);
    if ((a.source === "none" || a.weak) && llmReady()) {
      try {
        const m = await semanticMatch(t, SEMANTIC_BANK);
        if (m.score > (a.weak ? 0.6 : 0.5)) { const b = answer(`${m.item.canonical} ${entityHint(t, ctx)}`.trim(), ctx); if (b.source !== "none") a = { ...b, understood: m.item.canonical }; }
      } catch {}
    }
    setMsgs((m) => [...m, { role: "ai", ...a }]);
    setBusy(false);
  };

  useEffect(() => {
    const h = (e) => { setOpen(true); setTimeout(() => send(e.detail), 120); };
    window.addEventListener("rp-ask", h);
    return () => window.removeEventListener("rp-ask", h);
  });
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs, busy]);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 60); }, [open]);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") setOpen(false); if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); setOpen((v) => !v); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  // The on-device model is small (~23 MB); load it the first time the assistant opens
  useEffect(() => { if (open && llm.state === "off") enableLLM(); }, [open]);
  const enableLLM = async () => {
    if (llm.state === "ready" || llm.state === "loading") return;
    setLlm({ on: true, pct: 0, state: "loading" });
    try { await loadLLM((pct) => setLlm((s) => ({ ...s, pct }))); setLlm({ on: true, pct: 100, state: "ready" }); }
    catch { setLlm({ on: false, pct: 0, state: "error" }); }
  };

  return (
    <>
      {!open && tour === null && (
        <button onClick={() => setOpen(true)} aria-label="Open the R-Process assistant (Ctrl/⌘ J)" title="Ask the R-Process assistant (⌘J)"
          className="press group fixed bottom-4 right-4 z-[55] flex h-12 items-center gap-2 rounded-full bg-ink px-2.5 text-sm sm:bottom-5 sm:right-5 sm:pl-3 sm:pr-4 font-semibold text-white shadow-[0_10px_30px_rgba(16,21,23,0.35)] hover:bg-ink-2">
          <span className="ai-shimmer grid h-7 w-7 place-items-center rounded-full"><Sparkles size={15} /></span><span className="hidden sm:inline">Ask AI</span>
        </button>
      )}
      {open && (
        <div role="dialog" aria-label="R-Process assistant" className="rise fixed inset-0 z-[65] flex flex-col overflow-hidden bg-canvas shadow-2xl sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(640px,calc(100vh-110px))] sm:w-[410px] sm:rounded-2xl sm:border sm:border-line">
          <div className="flex items-center gap-2.5 bg-ink px-4 py-3 text-white">
            <span className="ai-shimmer grid h-8 w-8 place-items-center rounded-lg"><Sparkles size={16} /></span>
            <div className="min-w-0 flex-1 leading-tight"><div className="text-sm font-semibold">R-Process assistant</div><div className="text-[11px] text-[#b9b0a6]">Runs in your browser · {opps.length} records</div></div>
            <button onClick={() => setMsgs([])} title="Clear chat" aria-label="Clear chat" className="rounded-lg p-1.5 text-[#b9b0a6] hover:bg-white/10 hover:text-white"><Trash2 size={15} /></button>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded-lg p-1.5 text-[#b9b0a6] hover:bg-white/10 hover:text-white"><X size={17} /></button>
          </div>
          <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-2 text-[11.5px]">
            <Cpu size={13} className="text-muted" />
            <span className="flex-1 text-muted">
              {llm.state === "ready" ? <><b className="text-ok">On-device model ready</b> · MiniLM understands reworded questions</>
                : llm.state === "loading" ? <>Loading on-device model (23 MB, once)… {llm.pct}%</>
                : llm.state === "error" ? <span className="text-bad">On-device model unavailable – lookup engine only</span>
                : <>Lookup engine on · on-device model off</>}
            </span>
            {llm.state === "loading" ? <Loader2 size={14} className="animate-spin text-gold" />
              : llm.state !== "ready" && <button onClick={enableLLM} className="rounded-md border border-line px-2 py-0.5 font-semibold text-ink hover:border-gold" title="Downloads about 23 MB once, then runs locally">{llm.state === "error" ? "Retry" : "Enable"}</button>}
          </div>
          {llm.state === "loading" && <div className="h-0.5 bg-line"><div className="h-full bg-gold transition-all" style={{ width: `${llm.pct}%` }} /></div>}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 scrollbar-thin">
            {msgs.length === 0 && (
              <div className="pt-4 text-center">
                <span className="ai-shimmer mx-auto grid h-12 w-12 place-items-center rounded-2xl text-white"><Sparkles size={22} /></span>
                <h3 className="mt-3 font-semibold text-ink">Hi {role.person.split(" ")[0]}, what do you need?</h3>
                <p className="mx-auto mt-1 max-w-[280px] text-xs text-muted">Look up bids, deadlines, approvals and tasks, or ask how the R-Process works.</p>
                <div className="mt-4 flex flex-col gap-1.5">
                  {(SUGGESTIONS[roleId] || SUGGESTIONS.exec).map((s) => <button key={s} onClick={() => send(s)} className="rounded-xl border border-line bg-white px-3 py-2 text-left text-sm text-ink hover:border-gold">{s}</button>)}
                </div>
              </div>
            )}
            {msgs.map((m, i) => <Msg key={i} m={m} onChip={send} onLink={(to) => { nav(to); if (window.innerWidth < 640) setOpen(false); }} />)}
            {busy && <div className="flex items-center gap-2 pl-9 text-muted"><span className="typing flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-muted" />)}</span><span className="text-xs">Looking it up…</span></div>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex items-center gap-2 border-t border-line bg-white p-3">
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about a bid, a region, deadlines…" aria-label="Message"
              className="h-10 flex-1 rounded-xl border border-line bg-[#faf8f6] px-3 text-sm outline-none focus:border-gold focus:bg-white" />
            <button type="submit" disabled={!q.trim() || busy} aria-label="Send" className="press grid h-10 w-10 place-items-center rounded-xl bg-brand text-white disabled:bg-[#d8c9c9]"><Send size={16} /></button>
          </form>
        </div>
      )}
    </>
  );
}
