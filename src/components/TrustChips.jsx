import { useState } from "react";
import { Info } from "lucide-react";
import { useApp } from "../context.js";

/* Always on screen. The regulatory context opens from the same chip. */
export default function TrustChips({ dark }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-label="SYNTHETIC DEMO • ZERO PHI. Regulatory context" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        className="inline-flex items-center gap-1 font-medium whitespace-nowrap" style={{ minHeight: 28, padding: "0 8px", borderRadius: 6, fontSize: 11, color: dark ? t.navText : t.text2, backgroundColor: dark ? t.navRaised : t.sub }}>
        <span>SYNTHETIC DEMO • ZERO PHI</span><Info size={13} className="shrink-0" aria-hidden="true" />
      </button>
      {open && <span role="tooltip" className="ac-fade absolute" style={{ top: "100%", right: 0, marginTop: 8, width: 260, padding: 12, zIndex: 40, borderRadius: 8, fontSize: 12, lineHeight: "18px", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>CMS-0057-F non-drug APIs: Jan 1, 2027 • CMS-0062-P drug ePA: Proposed (not final)</span>}
    </span>
  );
}
