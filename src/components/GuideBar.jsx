import { Compass, X } from "lucide-react";
import { mono } from "../theme.js";
import { useApp } from "../context.js";
import { GUIDE_STEPS, guideStep } from "../lib/guide.js";
import { Btn, IconBtn } from "./ui.jsx";

/* One line of story plus a pointer to the next action. It never performs the action itself. */
export default function GuideBar({ width }) {
  const { t, s, caseId, switchCase, goCriterion, setGuide } = useApp();
  const step = guideStep(s, caseId);
  const label = step.other ? "Finished case" : step.end ? "Story complete" : `Step ${step.n} of ${GUIDE_STEPS}`;
  const small = width < 560;
  return (
    <section aria-label="Guide" className="shrink-0 flex items-center" style={{ minHeight: 44, padding: small ? "8px 10px" : "4px 12px", gap: small ? 8 : 12, backgroundColor: t.accentBg, borderBottom: `1px solid ${t.border}`, zIndex: 20 }}>
      {!small && <Compass size={16} color={t.accent} className="shrink-0" aria-hidden="true" />}
      <p className={`flex-1 min-w-0 ${small ? "" : "flex items-baseline gap-3"}`} aria-live="polite" style={{ margin: 0, fontSize: 13, lineHeight: "18px", color: t.text }}>
        <span className={`font-bold whitespace-nowrap ${small ? "block" : ""}`} style={{ ...mono, fontSize: 12, color: t.accent }}>{label}</span>
        <span>{step.text}</span>
      </p>
      {step.other && <Btn small onClick={() => switchCase("case-glp1")}>Open Maya&apos;s case</Btn>}
      {step.target && <Btn small onClick={() => goCriterion(step.target)}>Show me</Btn>}
      <IconBtn icon={X} label="Hide guide" onClick={() => setGuide(false)} style={{ width: 28, height: 28, backgroundColor: "transparent", border: "1px solid transparent" }} />
    </section>
  );
}
