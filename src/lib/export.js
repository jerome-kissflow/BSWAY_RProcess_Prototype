// CSV and PDF export for charts, tables and agent reports. The PDF libraries load on first use.

const cell = (v) => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const stamp = () => new Date().toISOString().slice(0, 10);

export function toCSV(columns, rows) {
  const head = columns.map((c) => cell(c.label)).join(",");
  const body = rows.map((r) => columns.map((c) => cell(c.csv ? c.csv(r) : r[c.key])).join(","));
  return [head, ...body].join("\n");
}

function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

export function downloadCSV(title, columns, rows) {
  save(new Blob(["﻿" + toCSV(columns, rows)], { type: "text/csv;charset=utf-8" }), `${slug(title)}-${stamp()}.csv`);
}

// node: a DOM element to snapshot (chart or report). columns/rows: the data table printed under it.
export async function downloadPDF({ title, sub, filters, node, columns = [], rows = [], sections = [] }) {
  const [{ toPng }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 36;
  let y = 0;
  const header = () => {
    pdf.setFillColor(16, 21, 23); pdf.rect(0, 0, W, 54, "F");
    pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(13); pdf.text("BrandSafway · R-Process", M, 33);
    pdf.setTextColor(234, 162, 46); pdf.setFontSize(9); pdf.text(`Exported ${new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`, W - M, 33, { align: "right" });
    y = 84;
  };
  const footer = () => {
    pdf.setFontSize(8); pdf.setTextColor(138, 130, 123); pdf.setFont("helvetica", "normal");
    pdf.text("Prototype with demo data", M, H - 18);
    pdf.text(`Page ${pdf.getNumberOfPages()}`, W - M, H - 18, { align: "right" });
  };
  const need = (h) => { if (y + h > H - 40) { footer(); pdf.addPage(); header(); } };
  header();
  pdf.setTextColor(16, 21, 23); pdf.setFont("helvetica", "bold"); pdf.setFontSize(18); pdf.text(title, M, y); y += 18;
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(10); pdf.setTextColor(110, 104, 98);
  if (sub) { pdf.splitTextToSize(sub, W - 2 * M).forEach((l) => { pdf.text(l, M, y); y += 13; }); }
  if (filters) { pdf.setTextColor(125, 41, 43); pdf.text(`Filters: ${filters}`, M, y); y += 13; }
  y += 6;
  if (node) {
    const png = await toPng(node, { pixelRatio: 2, backgroundColor: "#ffffff", cacheBust: true, skipFonts: true });
    const img = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = png; });
    let w = W - 2 * M;
    let h = (img.height / img.width) * w;
    const maxH = H - y - 50;
    if (h > maxH) { w = w * (maxH / h); h = maxH; }
    pdf.addImage(png, "PNG", M, y, w, h);
    y += h + 18;
  }
  sections.forEach((s) => {
    need(40);
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.setTextColor(16, 21, 23); pdf.text(s.heading, M, y); y += 16;
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(10); pdf.setTextColor(58, 51, 48);
    (s.bullets || []).forEach((b) => pdf.splitTextToSize(`•  ${b}`, W - 2 * M - 10).forEach((l, k) => { need(14); pdf.text(k ? `   ${l}` : l, M + 4, y); y += 13; }));
    y += 8;
  });
  if (columns.length && rows.length) {
    if (node) { footer(); pdf.addPage(); header(); }
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.setTextColor(16, 21, 23); pdf.text(`Data (${rows.length} rows)`, M, y); y += 14;
    const cw = (W - 2 * M) / columns.length;
    const row = (vals, bold) => {
      need(18);
      pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(8.5); pdf.setTextColor(bold ? 110 : 40, bold ? 104 : 36, bold ? 98 : 34);
      vals.forEach((v, i) => pdf.text(pdf.splitTextToSize(String(v ?? ""), cw - 6)[0] || "", M + i * cw, y));
      y += 6; pdf.setDrawColor(235, 230, 225); pdf.line(M, y, W - M, y); y += 11;
    };
    row(columns.map((c) => c.label.toUpperCase()), true);
    rows.forEach((r) => row(columns.map((c) => (c.fmt ? c.fmt(r[c.key], r) : r[c.key]))));
  }
  footer();
  pdf.save(`${slug(title)}-${stamp()}.pdf`);
}
