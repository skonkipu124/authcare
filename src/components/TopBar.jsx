import { useState } from "react";
import { ClipboardCheck, Compass, History, Info, LogOut, RotateCcw, Stethoscope } from "lucide-react";
import { useApp } from "../context.js";
import { HOSPITAL } from "../data/fixtures.js";
import { tone } from "../lib/labels.js";
import { signatures } from "../lib/appeal.js";
import { BarTheme, Btn, IconBtn } from "./ui.jsx";

/* Always on screen. The regulatory context opens from the same label. */
function DemoChip({ short }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-label="Demo, synthetic data. More information" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        className="inline-flex items-center gap-1 font-medium whitespace-nowrap" style={{ minHeight: 24, padding: "0 8px", borderRadius: 6, fontSize: 13, ...tone(t, "ok") }}>
        <span>{short ? "Demo" : "Demo, synthetic data"}</span><Info size={13} className="shrink-0" aria-hidden="true" />
      </button>
      {open && <span role="tooltip" className="ac-fade absolute" style={{ top: "100%", left: 0, marginTop: 8, width: 270, padding: 12, zIndex: 40, borderRadius: 8, fontSize: 13, lineHeight: "18px", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>All patients, faxes and payers are synthetic. Regulatory context: CMS-0057-F non-drug APIs: Jan 1, 2027 • CMS-0062-P drug ePA: Proposed (not final)</span>}
    </span>
  );
}

function Bar({ width, onReset, onSignOut }) {
  const { t, s, view, setView, setAuditOpen, guide, setGuide } = useApp();
  const n = signatures(s.cases).length;
  const roomy = width >= 960;
  const action = (Icon, label, onClick) => (roomy
    ? <Btn small icon={Icon} onClick={onClick} style={{ height: 28, border: "1px solid transparent" }}>{label}</Btn>
    : <IconBtn icon={Icon} label={label} onClick={onClick} style={{ border: "1px solid transparent" }} />);
  return (
    <header className="shrink-0 relative flex items-center" style={{ height: 48, padding: roomy ? "0 16px" : "0 8px 0 12px", gap: roomy ? 12 : 4, color: t.text, backgroundColor: t.panel, zIndex: 30 }}>
      <span className="font-bold shrink-0" style={{ fontSize: 16, letterSpacing: "-.01em" }}>AuthCare</span>
      {width >= 1120 && <span className="whitespace-nowrap" style={{ fontSize: 14, color: t.text2 }}>{HOSPITAL}, Prior Authorization</span>}
      <DemoChip short={width < 520} />
      <div className="flex items-center ml-auto" style={{ gap: 4 }}>
        {!guide && action(Compass, "Show guide", () => setGuide(true))}
        {view === "provider" ? action(ClipboardCheck, "Specialist view", () => setView("specialist")) : action(Stethoscope, `Provider view${n ? ` (${n})` : ""}`, () => setView("provider"))}
        {action(History, "Audit log", () => setAuditOpen(true))}
        {action(RotateCcw, "Reset demo", onReset)}
        {action(LogOut, "Sign out", onSignOut)}
      </div>
    </header>
  );
}

export default function TopBar(props) {
  return <BarTheme><Bar {...props} /></BarTheme>;
}
