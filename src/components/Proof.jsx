import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useApp } from "../context.js";
import { niceDay } from "../lib/time.js";
import { titleOf } from "../lib/records.js";
import DocViewer from "./DocViewer.jsx";

/* The source behind a piece of evidence, shown in place so the provider can read it before signing. */
function Source({ e }) {
  const { t, s } = useApp();
  const line = { margin: 0, fontSize: 14, lineHeight: "20px", color: t.text };
  if (e.type === "doc") {
    const fax = s.queue.find((q) => q.id === e.id);
    return fax ? <div style={{ maxWidth: 420 }}><DocViewer item={fax} start={e.page || 1} /></div> : <p style={line}>This fax is no longer on file.</p>;
  }
  const r = s.records[e.id];
  if (!r || r.removed) return <p style={line}>This record was removed from the chart.</p>;
  const rows = {
    med: [["Medication", r.name], ["Sig", r.sig], ["Quantity", r.qty], ["Status", r.status], ...(r.fills || []).map(([day, n]) => ["Filled", `${niceDay(day)}, ${n} days`])],
    test: [["Result", `${r.name} ${r.value}`], ["Collected", r.date && niceDay(r.date)], ["Flag", r.flag], ["Source", r.source]],
    condition: [["Problem", r.name], ["ICD-10-CM", r.code], ["Status", r.status]],
    visit: [["Encounter", titleOf(r)], ["Date", r.date && niceDay(r.date)], ["Note", r.note]],
    coverage: [["Plan", r.name], ["Member ID", r.member], ["Status", r.status]],
  }[r.type] || [["Record", titleOf(r)]];
  return <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: 16, rowGap: 2, fontSize: 14, lineHeight: "20px" }}>{rows.filter(([, v]) => v).map(([k, v]) => [<dt key={k + v} style={{ color: t.text2 }}>{k}</dt>, <dd key={`${k}${v}v`} style={{ margin: 0, color: t.text }}>{v}</dd>])}</dl>;
}

export default function Proof({ list }) {
  const { t } = useApp();
  const [open, setOpen] = useState(null);
  const shown = list.find((e) => e.id === open);
  return <>
    <span className="flex flex-wrap gap-2" style={{ marginTop: 6 }}>{list.map((e) => (
      <button type="button" key={e.id} aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)} className="ac-press inline-flex items-center gap-1 rounded-md font-medium text-left" style={{ fontSize: 13, lineHeight: "18px", padding: "4px 8px", color: t.accent, backgroundColor: t.panel, border: `1px solid ${t.border}` }}>
        {open === e.id ? "Hide" : "View"} {e.label}<ChevronDown size={14} className="shrink-0" aria-hidden="true" style={{ transform: open === e.id ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
      </button>
    ))}</span>
    {shown && <div role="region" aria-label={`Source: ${shown.label}`} className="ac-fade" style={{ marginTop: 8, padding: 12, borderRadius: 6, backgroundColor: t.sub }}><Source e={shown} /></div>}
  </>;
}
