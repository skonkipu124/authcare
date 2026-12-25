import { useState } from "react";
import { CheckCircle2, ChevronDown, FlaskConical, Info, PenLine, ShieldCheck, Stethoscope, X } from "lucide-react";
import { EASE } from "../theme.js";
import { useApp } from "../context.js";
import { isoDay, hhmm } from "../lib/time.js";
import { PRESCRIBER, RATIONALES } from "../data/fixtures.js";
import { isDone } from "../state/reducer.js";
import { bar } from "../lib/labels.js";
import { Btn, IconBtn } from "./ui.jsx";
import { useDialog } from "../hooks/useDialog.js";

export default function PrescriberModal() {
  const { t, pc, cs, caseId, act, setModal, goCriterion } = useApp();
  const ref = useDialog(() => setModal(false));
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState("");
  const [note, setNote] = useState("");
  const facts = cs.criteria.slice(0, 3).filter(isDone);
  const waiting = facts.length < 3;
  const signed = cs.attestation;
  const factSource = { c1: ["E11.65 + Z79.84 on the active problem list", "Verified in chart"], c2: [`Metformin 1000 mg, ${pc.fillNote}`, `Last fill ${pc.fills[0][0]}`], c3: [`HbA1c ${cs.criteria[2].lab.value}%`, `Collected ${cs.criteria[2].lab.date}`] };
  return (
    <div className="ac-fade absolute inset-0 flex items-center justify-center" style={{ zIndex: 50, padding: 16, backgroundColor: t.scrim }} onClick={(e) => { if (e.target === e.currentTarget) setModal(false); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Prescriber review and attest" className="ac-rise ac-scroll w-full" style={{ borderRadius: 10, maxWidth: 560, maxHeight: "100%", backgroundColor: t.panel, color: t.text, border: `1px solid ${t.border}`, boxShadow: t.shadow, outline: "none" }}>
        <header className="flex items-start gap-3" style={{ padding: "16px 20px 16px", borderBottom: `1px solid ${t.border}` }}>
          <Stethoscope size={20} color={t.accent} className="shrink-0" style={{ marginTop: 4 }} aria-hidden="true" />
          <div className="flex-1 min-w-0"><h2 className="font-bold" style={{ fontSize: 18, lineHeight: "24px" }}>Review &amp; Attest</h2><p style={{ margin: "4px 0 0", fontSize: 13, lineHeight: "20px", color: t.text2 }}>For {PRESCRIBER.name}. {pc.name}, {pc.order.brief}. {pc.order.sig}.</p></div>
          <IconBtn icon={X} label="Close" onClick={() => setModal(false)} />
        </header>
        <div className="flex flex-col gap-4" style={{ padding: 20 }}>
          <div style={{ borderBottom: `1px solid ${t.border}` }}>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-2 w-full text-left font-medium" style={{ padding: "0 0 12px", fontSize: 13, lineHeight: "20px", color: t.text }}>
              <CheckCircle2 size={16} color={t.ok} className="shrink-0" /><span className="flex-1">{facts.length} Verified Facts Auto-Matched (Expand to inspect evidence)</span><ChevronDown size={16} className="shrink-0" style={{ transform: open ? "rotate(180deg)" : "none", transition: `transform 240ms ${EASE}` }} />
            </button>
            {open && <ul className="ac-fade" style={{ margin: 0, padding: 0, listStyle: "none" }}>{facts.map((f) => (
              <li key={f.id} style={{ padding: "9px 0", borderTop: `1px solid ${t.border}`, fontSize: 13, lineHeight: "20px" }}><b>{f.title}</b><div>{factSource[f.id].join(". ")}</div><div style={{ color: t.text2, fontSize: 12 }}>Source: {f.ev.map((e) => e.label).join("; ")}</div></li>
            ))}</ul>}
          </div>
          {signed ? (
            <div style={{ paddingLeft: 13, ...bar(t, "ok") }}>
              <div className="flex items-center gap-2 font-semibold" style={{ fontSize: 14, color: t.ok }}><ShieldCheck size={17} />Attested {isoDay(signed.at)} {hhmm(signed.at)}</div>
              <p style={{ margin: "8px 0 0", fontSize: 13, lineHeight: "20px", color: t.text }}>{signed.rationale}{signed.note ? `. Note: ${signed.note}` : ""}</p>
            </div>
          ) : waiting ? (
            <div style={{ paddingLeft: 13, ...bar(t, "gap") }}>
              <div className="font-semibold" style={{ fontSize: 14, color: t.gap }}>Not ready for the prescriber yet</div>
              <p style={{ margin: "8px 0 12px", fontSize: 13, lineHeight: "20px", color: t.text }}>The HbA1c on file is out of date. AuthCare holds this request until staff attach a current lab, so the prescriber is asked only once.</p>
              <Btn kind="primary" icon={FlaskConical} onClick={() => goCriterion("c3")}>Go to the lab request</Btn>
            </div>
          ) : (
            <div className="rounded-lg" style={{ padding: 16, border: `1px solid ${t.accent}`, backgroundColor: t.sub }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: t.accent }}>Action required</div>
              <div role="radiogroup" aria-label="Clinical rationale">
                <p className="font-semibold" style={{ margin: "4px 0 12px", fontSize: 15, lineHeight: "24px" }}>Why is metformin alone not adequate for this patient?</p>
                {RATIONALES.map((r) => (
                  <label key={r} className="flex items-center gap-3 cursor-pointer" style={{ padding: "12px 0", fontSize: 13, lineHeight: "20px", fontWeight: why === r ? 600 : 400, borderTop: `1px solid ${t.border}` }}>
                    <input type="radio" name="rationale" checked={why === r} onChange={() => setWhy(r)} style={{ accentColor: t.accent, width: 16, height: 16 }} />{r}
                  </label>
                ))}
              </div>
              <label className="block" style={{ marginTop: 4, fontSize: 12, color: t.text2 }}>Note (optional)
                <textarea id="attest-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="block w-full rounded-md" style={{ marginTop: 4, padding: 12, fontSize: 13, resize: "vertical", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.field}` }} />
              </label>
            </div>
          )}
          <p className="flex gap-2" style={{ margin: 0, fontSize: 12, lineHeight: "16px", color: t.text2 }}><Info size={14} className="shrink-0" style={{ marginTop: 4 }} />Prescriber clinical judgment required. AuthCare pre-fills verifiable administrative facts only.</p>
          {!signed && !waiting && <Btn full kind="primary" icon={PenLine} disabled={!why} onClick={() => act.attest(caseId, why, note.trim())} style={{ padding: "12px 16px", fontSize: 14 }}>Confirm, Sign &amp; Attest (Synthetic)</Btn>}
        </div>
      </div>
    </div>
  );
}
