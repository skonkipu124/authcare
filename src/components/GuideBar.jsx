import { X } from "lucide-react";
import { useApp } from "../context.js";
import { GUIDE_STEPS, guideStep } from "../lib/guide.js";
import TrustChips from "./TrustChips.jsx";
import { Btn, IconBtn } from "./ui.jsx";

/* Top strip: one line of story, a pointer to the next action, and the demo notice.
   It never performs the action itself. Hiding the guide leaves the notice in place. */
export default function GuideBar({ width, narrow }) {
  const { t, s, caseId, switchCase, goCriterion, guide, setGuide } = useApp();
  const step = guideStep(s, caseId);
  const label = step.other ? "Finished case" : step.end ? "Story complete" : `Step ${step.n} of ${GUIDE_STEPS}`;
  const progress = step.other || step.end ? GUIDE_STEPS : step.n;
  return (
    <div className="shrink-0 flex flex-wrap items-center" style={{ minHeight: 60, padding: narrow ? "8px 12px" : "8px 16px", columnGap: 16, rowGap: 8, backgroundColor: t.panel, borderBottom: `1px solid ${t.border}`, position: "relative", zIndex: 20 }}>
      {guide ? (
        <section aria-label="Guide" className="flex-1 min-w-0 flex items-center gap-3">
          <div className="flex-1 min-w-0" aria-live="polite">
            <div className="flex items-center gap-2 font-semibold" style={{ fontSize: 12, lineHeight: "18px", color: t.accent }}>{label}
              <span aria-hidden="true" className="flex" style={{ gap: 3 }}>{Array.from({ length: GUIDE_STEPS }, (_, i) => <span key={i} className="rounded-full" style={{ width: 14, height: 4, backgroundColor: i < progress ? t.accent : t.border }} />)}</span>
            </div>
            <p className="font-medium" style={{ margin: 0, fontSize: 13, lineHeight: "18px", color: t.text }}>{step.text}</p>
          </div>
          {step.other && <Btn small onClick={() => switchCase("case-glp1")}>Open Maya&apos;s case</Btn>}
          {step.target && <Btn small onClick={() => goCriterion(step.target)}>Show me</Btn>}
          <IconBtn icon={X} label="Hide guide" onClick={() => setGuide(false)} style={{ width: 28, height: 28, border: "1px solid transparent" }} />
        </section>
      ) : <span className="flex-1" />}
      {!narrow && <TrustChips short={width < 1000} />}
    </div>
  );
}
