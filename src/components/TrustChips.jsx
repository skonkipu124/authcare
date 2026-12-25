import { useState } from "react";
import { Info } from "lucide-react";
import { useApp } from "../context.js";

/* Always on screen: this is a demo with no patient data, plus the regulatory context. */
export default function TrustChips({ short, align = "right" }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const base = { fontSize: 11, lineHeight: "18px", borderRadius: 4 };
  return (
    <div className="flex items-center gap-2 shrink-0">
      <span className="font-semibold text-center" style={{ ...base, lineHeight: short ? "13px" : "18px", width: short ? 118 : "auto", padding: short ? "3px 6px" : "2px 8px", whiteSpace: short ? "normal" : "nowrap", color: "#FFFFFF", backgroundColor: t.fill.ok }}>SYNTHETIC DEMO • ZERO PHI</span>
      <span className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
        <button type="button" aria-expanded={open} aria-label="Regulatory context" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} className="inline-flex items-center gap-1 font-medium" style={{ ...base, minHeight: 28, padding: "4px 8px", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.border}` }}><Info size={13} color={t.accent} />CMS</button>
        {open && <span role="tooltip" className="ac-fade absolute" style={{ top: "100%", [align]: 0, marginTop: 8, width: 250, padding: 12, zIndex: 40, borderRadius: 8, fontSize: 12, lineHeight: "18px", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>CMS-0057-F non-drug APIs: Jan 1, 2027 • CMS-0062-P drug ePA: Proposed (not final)</span>}
      </span>
    </div>
  );
}
