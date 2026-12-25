import { Compass, History, Moon, RotateCcw, Stethoscope, Sun } from "lucide-react";
import { useApp } from "../context.js";
import { CASES } from "../data/fixtures.js";
import TrustChips from "./TrustChips.jsx";
import { HeadBtn, Segmented } from "./ui.jsx";

/* Header for phones and narrow embeds, where the sidebar does not fit. */
export default function MobileBar({ width }) {
  const { t, caseId, switchCase, mode, setMode, setModal, setAuditOpen, guide, setGuide, isDark, setDark, onReset } = useApp();
  return (
    <header className="shrink-0 relative" style={{ backgroundColor: t.panel, zIndex: 30 }}>
      <div className="ac-dark flex items-center" style={{ height: 52, padding: "0 6px 0 12px", backgroundColor: t.nav, color: t.navText }}>
        <svg width="24" height="24" viewBox="0 0 28 28" className="shrink-0" aria-hidden="true"><rect width="28" height="28" rx="7" fill={t.navAccent} /><path d="M7 14.5l4.5 4.5L21 9" fill="none" stroke="#1B1822" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span className="font-bold flex-1" style={{ fontSize: 16, marginLeft: 8 }}>AuthCare</span>
        <HeadBtn icon={Stethoscope} label="Prescriber View" onClick={() => setModal(true)} />
        <HeadBtn icon={History} label="Audit Log" onClick={() => setAuditOpen(true)} />
        {!guide && <HeadBtn icon={Compass} label="Show guide" onClick={() => setGuide(true)} />}
        <HeadBtn icon={isDark ? Sun : Moon} label={isDark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setDark(!isDark)} />
        <HeadBtn icon={RotateCcw} label="Reset Demo" onClick={onReset} />
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: width >= 560 ? "1fr 1.2fr" : "minmax(0, 1fr)", padding: "8px 12px", borderBottom: `1px solid ${t.border}` }}>
        <Segmented full oneLine={width < 560} label="Demo case" value={caseId} onChange={switchCase} options={Object.values(CASES).map((c) => [c.id, c.name, c.short])} />
        <Segmented full oneLine={width < 560} label="Integration mode" value={mode} onChange={setMode} options={[["p1", "Phase 1", "Sidecar Wrapper"], ["p2", "Phase 2", "Direct FHIR PAS API"]]} />
        <TrustChips align="left" />
      </div>
    </header>
  );
}
