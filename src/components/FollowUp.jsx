import { useState } from "react";
import { useApp } from "../context.js";
import { ME, STAFF } from "../data/fixtures.js";
import { addDays, isoDay, niceDay, niceWhen } from "../lib/time.js";
import { decisionDue, overdue, plannedFor } from "../lib/worklist.js";
import { Btn } from "./ui.jsx";

/* Who looks after a request, when the payer should answer, and what was said on the phone. */
function CallForm({ onClose }) {
  const { t, now, requestId, act, toast } = useApp();
  const today = isoDay(now());
  const [note, setNote] = useState("");
  const [ref, setRef] = useState("");
  const [next, setNext] = useState(addDays(today, 2));
  const field = { display: "block", width: "100%", marginTop: 4, padding: "6px 8px", fontSize: 14, lineHeight: "20px", color: t.text, backgroundColor: t.raised, border: `1px solid ${t.field}`, borderRadius: 6 };
  const label = { display: "block", fontSize: 13, lineHeight: "18px", color: t.text2 };
  const save = (e) => {
    e.preventDefault();
    act.send({ type: "LOG_CALL", caseId: requestId, note, ref, next });
    toast("Call logged");
    onClose();
  };
  return (
    <form onSubmit={save} className="ac-fade flex flex-col gap-2" style={{ marginTop: 10 }}>
      <label style={label}>What the payer said<textarea rows={2} required value={note} onChange={(e) => setNote(e.target.value)} style={{ ...field, resize: "vertical" }} /></label>
      <div className="flex flex-wrap gap-2">
        <label style={{ ...label, flex: "1 1 120px" }}>Call reference (optional)<input value={ref} onChange={(e) => setRef(e.target.value)} style={field} /></label>
        <label style={{ ...label, flex: "1 1 120px" }}>New decision date<input type="date" required min={today} value={next} onChange={(e) => setNext(e.target.value)} style={field} /></label>
      </div>
      <div className="flex gap-2"><Btn small kind="primary" type="submit" disabled={!note.trim() || !next}>Save call</Btn><Btn small onClick={onClose}>Cancel</Btn></div>
    </form>
  );
}

export default function FollowUp() {
  const { t, s, now, cs, requestId, act } = useApp();
  const [open, setOpen] = useState(false);
  const due = decisionDue(s, cs);
  const plan = plannedFor(s, cs, now());
  const late = overdue(s, cs, now());
  return (
    <section data-flash="c:follow" aria-label="Follow-up" className="shrink-0" style={{ padding: 16, borderBottom: `1px solid ${t.border}`, fontSize: 14, lineHeight: "20px" }}>
      <h3 className="font-semibold" style={{ margin: "0 0 8px", fontSize: 14, color: t.text }}>Follow-up</h3>
      <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: 16, rowGap: 6, alignItems: "center" }}>
        <label htmlFor="pa-owner" style={{ color: t.text2 }}>Owner</label>
        <select id="pa-owner" value={cs.owner} onChange={(e) => act.send({ type: "SET_OWNER", caseId: requestId, to: e.target.value })} style={{ width: "100%", maxWidth: 220, padding: "4px 6px", fontSize: 14, color: t.text, backgroundColor: t.raised, border: `1px solid ${t.field}`, borderRadius: 6 }}>
          {STAFF.map((n) => <option key={n} value={n}>{n}{n === ME ? " (you)" : ""}</option>)}
        </select>
        {plan && <><span style={{ color: t.text2 }}>{plan.event} planned</span><span className="font-medium" style={{ color: t.text }}>{niceDay(plan.day)}{due && due >= plan.day && <span style={{ color: t.gap }}>, before the decision is expected</span>}</span></>}
        {due && <><span style={{ color: t.text2 }}>Decision expected</span><span className="font-medium" style={{ color: late ? t.gap : t.text }}>{niceDay(due)}{late ? ", overdue" : ""}</span></>}
      </div>
      {due && !open && <div style={{ marginTop: 10 }}><Btn small kind={late ? "primary" : "secondary"} onClick={() => setOpen(true)}>Log a call</Btn></div>}
      {due && open && <CallForm onClose={() => setOpen(false)} />}
      {cs.calls.length > 0 && <ul aria-label="Calls to the payer" style={{ margin: "10px 0 0", padding: 0, listStyle: "none" }}>{cs.calls.map((c) => (
        <li key={c.at} style={{ padding: "8px 0 0", marginTop: 8, borderTop: `1px solid ${t.border}`, color: t.text }}>{c.note}<span className="block" style={{ fontSize: 13, lineHeight: "18px", color: t.text2 }}>{c.by}, {niceWhen(c.at, now())}{c.ref && `, ref. ${c.ref}`}</span></li>
      ))}</ul>}
    </section>
  );
}
