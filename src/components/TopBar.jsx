import { useState } from "react";
import { Compass, History, Info, Moon, RotateCcw, Stethoscope, Sun } from "lucide-react";
import { useApp } from "../context.js";
import { CASES } from "../data/fixtures.js";
import { tone } from "../lib/labels.js";
import { BarTheme, Btn, IconBtn, Segmented } from "./ui.jsx";

/* Top bar */
function RegChip({ tiny }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-label="Regulatory context" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} className="inline-flex items-center gap-1 rounded font-semibold" style={{ fontSize: 11, minHeight: 28, padding: "4px 8px", ...tone(t, "info"), border: `1px solid ${t.info}45` }}><Info size={tiny ? 14 : 12} />{tiny ? "" : "CMS"}</button>
      {open && <span role="tooltip" className="ac-fade absolute rounded-lg" style={{ top: "100%", left: "50%", transform: "translateX(-50%)", marginTop: 8, width: 250, padding: 12, zIndex: 40, fontSize: 12, lineHeight: "16px", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>CMS-0057-F non-drug APIs: Jan 1, 2027 • CMS-0062-P drug ePA: Proposed (not final)</span>}
    </span>
  );
}

function Bar({ width, narrow, isDark, setDark, onReset }) {
  const { t, s, caseId, switchCase, mode, setMode, setModal, setAuditOpen, guide, setGuide } = useApp();
  const roomy = width >= 1240;
  const tiny = width < 460;
  const cases = <Segmented full={narrow} label="Demo case" value={caseId} onChange={switchCase} options={Object.values(CASES).map((c) => [c.id, c.name, c.short])} />;
  const modes = <Segmented full={narrow} label="Integration mode" value={mode} onChange={setMode} options={[["p1", "Phase 1", "Sidecar Wrapper"], ["p2", "Phase 2", "Direct FHIR PAS API"]]} />;
  return (
    <header className="shrink-0 relative" style={{ color: t.text, backgroundColor: t.panel, zIndex: 30 }}>
      <div className="flex items-center" style={{ height: 52, padding: tiny ? "0 10px" : "0 12px", gap: tiny ? 4 : 8 }}>
        <svg width="28" height="28" viewBox="0 0 28 28" className="shrink-0" role="img" aria-label="AuthCare"><rect width="28" height="28" rx="6" fill={t.accent} /><path d="M7 14.5l4.5 4.5L21 9" fill="none" stroke={t.accentInk} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {(narrow ? width >= 460 : width >= 1000) && <span className="font-bold" style={{ fontSize: 16, color: t.text }}>AuthCare</span>}
        <span className="rounded font-semibold text-center shrink-0" style={{ fontSize: 11, lineHeight: width >= 1400 ? "16px" : "12px", padding: tiny ? "3px 4px" : "3px 10px", whiteSpace: width >= 1400 ? "nowrap" : "normal", width: width >= 1400 ? "auto" : tiny ? 112 : 126, ...tone(t, "ok"), border: `1px solid ${t.ok}55` }}>SYNTHETIC DEMO • ZERO PHI</span>
        <RegChip tiny={tiny} />
        {!narrow && cases}
        {!narrow && <div className="mx-auto">{modes}</div>}
        <div className={`flex items-center ${narrow ? "ml-auto" : ""}`} style={{ gap: tiny ? 4 : 8 }}>
          {roomy ? <Btn small icon={Stethoscope} onClick={() => setModal(true)} style={{ height: 32 }}>Prescriber View</Btn> : <IconBtn icon={Stethoscope} label="Prescriber View" onClick={() => setModal(true)} />}
          <IconBtn icon={History} label="Audit Log" badge={s.audit.length} onClick={() => setAuditOpen(true)} />
          {!guide && <IconBtn icon={Compass} label="Show guide" onClick={() => setGuide(true)} />}
          <IconBtn icon={isDark ? Sun : Moon} label={isDark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setDark(!isDark)} />
          <IconBtn icon={RotateCcw} label="Reset Demo" onClick={onReset} />
        </div>
      </div>
      {narrow && <div className="grid gap-2" style={{ gridTemplateColumns: width >= 560 ? "1fr 1.2fr" : "minmax(0, 1fr)", padding: "0 12px 8px" }}>{cases}{modes}</div>}
    </header>
  );
}

export default function TopBar(props) {
  return <BarTheme><Bar {...props} /></BarTheme>;
}
