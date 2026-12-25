import { Compass, X } from "lucide-react";
import { useApp } from "../context.js";
import { MAIN } from "../data/requests.js";
import { GUIDE_STEPS, guideStep } from "../lib/guide.js";
import { Btn, IconBtn } from "./ui.jsx";

/* One line of story plus a pointer to the next action. It never performs the action itself. */
export default function GuideBar({ width }) {
  const { t, s, patientId, requestId, openPatient, goCriterion, goToFax, pulse, setGuide, view, setView } = useApp();
  const step = guideStep(s, requestId, patientId, view);
  const label = step.other ? "Exploring" : step.end ? "Story complete" : `Step ${step.n} of ${GUIDE_STEPS}`;
  const small = width < 560;
  return (
    <section aria-label="Guide" className="shrink-0 flex items-center" style={{ minHeight: 40, padding: small ? "8px 10px 8px 16px" : "4px 12px 4px 18px", gap: small ? 8 : 12, backgroundColor: t.guide, borderBottom: `1px solid ${t.border}`, zIndex: 20 }}>
      {!small && <Compass size={16} color={t.accent} className="shrink-0" aria-hidden="true" />}
      <p className={`flex-1 min-w-0 ${small ? "" : "flex items-baseline gap-3"}`} aria-live="polite" style={{ margin: 0, fontSize: 14, lineHeight: "18px", color: t.text }}>
        <span className={`font-bold whitespace-nowrap ${small ? "block" : ""}`} style={{ fontSize: 14, color: t.accent }}>{label}</span>
        <span>{step.text}</span>
      </p>
      {(step.other || step.open) && !step.view && <Btn small onClick={() => openPatient(s.cases[MAIN].patient, MAIN)}>Open Maya</Btn>}
      {step.target && <Btn small onClick={() => goCriterion(step.target)}>Show me</Btn>}
      {step.fax && <Btn small onClick={() => { goToFax(step.fax); pulse("q:bench", 380); }}>Show me</Btn>}
      {step.view && <Btn small onClick={() => setView(step.view)}>{step.view === "provider" ? "Open provider view" : "Specialist view"}</Btn>}
      <IconBtn icon={X} label="Hide guide" onClick={() => setGuide(false)} style={{ width: 28, height: 28, backgroundColor: "transparent", border: "1px solid transparent" }} />
    </section>
  );
}
