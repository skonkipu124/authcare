import { useState } from "react";
import { Compass, History, Info, RotateCcw, Stethoscope } from "lucide-react";
import { useApp } from "../context.js";
import { HOSPITAL } from "../data/fixtures.js";
import { tone } from "../lib/labels.js";
import { BarTheme, Btn, IconBtn } from "./ui.jsx";

/* Always on screen. The regulatory context opens from the same label. */
function DemoChip() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-label="Demo, synthetic data. More information" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        className="inline-flex items-center gap-1 font-medium whitespace-nowrap" style={{ minHeight: 24, padding: "0 8px", borderRadius: 6, fontSize: 11, ...tone(t, "ok") }}>
        <span>Demo, synthetic data</span><Info size={13} className="shrink-0" aria-hidden="true" />
      </button>
      {open && <span role="tooltip" className="ac-fade absolute" style={{ top: "100%", left: 0, marginTop: 8, width: 270, padding: 12, zIndex: 40, borderRadius: 8, fontSize: 11, lineHeight: "16px", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>All patients, faxes and payers are synthetic. Regulatory context: CMS-0057-F non-drug APIs: Jan 1, 2027 • CMS-0062-P drug ePA: Proposed (not final)</span>}
    </span>
  );
}

function Bar({ width, onReset }) {
  const { t, setModal, setAuditOpen, guide, setGuide } = useApp();
  const roomy = width >= 960;
  const action = (Icon, label, onClick) => (roomy
    ? <Btn small icon={Icon} onClick={onClick} style={{ height: 28, border: "1px solid transparent" }}>{label}</Btn>
    : <IconBtn icon={Icon} label={label} onClick={onClick} style={{ border: "1px solid transparent" }} />);
  return (
    <header className="shrink-0 relative flex items-center" style={{ height: 48, padding: roomy ? "0 16px" : "0 8px 0 12px", gap: roomy ? 12 : 4, color: t.text, backgroundColor: t.panel, zIndex: 30 }}>
      <svg width="24" height="24" viewBox="0 0 28 28" className="shrink-0" role="img" aria-label="AuthCare"><rect width="28" height="28" rx="7" fill={t.accent} /><path d="M7 14.5l4.5 4.5L21 9" fill="none" stroke={t.accentInk} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {width >= 520 && <span className="font-bold" style={{ fontSize: 15, letterSpacing: "-.01em" }}>AuthCare</span>}
      {width >= 1120 && <span className="whitespace-nowrap" style={{ fontSize: 12, color: t.text2 }}>{HOSPITAL}, Prior Authorization</span>}
      <DemoChip />
      <div className="flex items-center ml-auto" style={{ gap: 4 }}>
        {!guide && action(Compass, "Show guide", () => setGuide(true))}
        {action(Stethoscope, "Provider review", () => setModal(true))}
        {action(History, "Audit log", () => setAuditOpen(true))}
        {action(RotateCcw, "Reset demo", onReset)}
      </div>
    </header>
  );
}

export default function TopBar(props) {
  return <BarTheme><Bar {...props} /></BarTheme>;
}
