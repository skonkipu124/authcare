import { X } from "lucide-react";
import { useApp } from "../context.js";
import { GUIDE_STEPS, guideStep } from "../lib/guide.js";
import TrustChips from "./TrustChips.jsx";
import { Btn, IconBtn } from "./ui.jsx";

/* Top strip: the next step in one sentence, a pointer to it, and the demo notice.
   It never performs the action itself. Hiding the guide leaves the notice in place. */
export default function GuideBar({ narrow }) {
  const { t, s, caseId, mode, setMode, switchCase, goCriterion, guide, setGuide } = useApp();
  const step = guideStep(s, caseId);
  const label = step.other ? "Finished case" : step.end ? "Story complete" : `Step ${step.n} of ${GUIDE_STEPS}`;
  return (
    <div className="shrink-0 flex items-center gap-4" style={{ minHeight: 60, padding: narrow ? "8px 12px 8px 16px" : "8px 16px 8px 24px", backgroundColor: t.panel, borderBottom: `1px solid ${t.border}`, position: "relative", zIndex: 20 }}>
      {guide ? (
        <section aria-label="Guide" className="flex-1 min-w-0 flex items-center gap-3">
          <p className="flex-1 min-w-0" aria-live="polite" style={{ margin: 0, fontSize: 13, lineHeight: "20px", color: t.text }}><b className="whitespace-nowrap" style={{ color: t.accent, marginRight: 8 }}>{label}</b>{step.text}</p>
          {step.other && <Btn small onClick={() => switchCase("case-glp1")}>Open Maya&apos;s case</Btn>}
          {step.target && <Btn small onClick={() => goCriterion(step.target)}>Show me</Btn>}
          {step.end && mode === "p1" && <Btn small onClick={() => setMode("p2")}>Try Phase 2</Btn>}
          <IconBtn icon={X} label="Hide guide" onClick={() => setGuide(false)} style={{ width: 28, height: 28, border: "1px solid transparent" }} />
        </section>
      ) : <span className="flex-1" />}
      {!narrow && <TrustChips />}
    </div>
  );
}
