import { useEffect, useRef, useState } from "react";
import { PenLine } from "lucide-react";
import { useApp } from "../context.js";
import { PROVIDERS } from "../data/fixtures.js";
import { enclosures, providerOf, signatures } from "../lib/appeal.js";
import { coverageOf, orderOf } from "../lib/records.js";
import { ageOn, isoDay, niceDay, niceWhen } from "../lib/time.js";
import { plannedFor } from "../lib/worklist.js";
import Proof from "./Proof.jsx";
import { Btn } from "./ui.jsx";

/* What the provider sees: the requests waiting for their signature, and nothing else. They sign, or send it back with a reason.
   The specialist's view can only send a request here. */
function Sheet({ task }) {
  const { t, s, now, act } = useApp();
  const { cs, kind } = task;
  const p = s.records[cs.patient];
  const order = orderOf(s.records, cs);
  const event = plannedFor(s, cs, now());
  const plan = coverageOf(s.records, cs.patient);
  const [why, setWhy] = useState("");
  const [note, setNote] = useState("");
  const [back, setBack] = useState(false);
  const [reason, setReason] = useState("");
  const top = useRef(null);
  useEffect(() => { top.current.focus({ preventScroll: true }); }, []);
  const h3 = { margin: "0 0 6px", fontSize: 14, color: t.text };
  const area = { marginTop: 4, padding: 10, fontSize: 14, lineHeight: "20px", resize: "vertical", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.field}`, borderRadius: 6 };
  const box = { border: `1px solid ${t.border}`, borderRadius: 6, overflow: "hidden" };
  const line = (i) => ({ padding: "8px 12px", fontSize: 14, lineHeight: "20px", borderTop: i ? `1px solid ${t.border}` : 0 });
  const appeal = kind === "appeal" && cs.appeal;
  return (
    <article aria-label={`${p.name}, ${order.brief}`} className="ac-fade flex flex-col gap-4" style={{ maxWidth: 720, padding: "18px 24px 28px" }}>
      <header>
        <h2 ref={top} tabIndex={-1} className="font-bold" style={{ fontSize: 20, lineHeight: "26px", letterSpacing: "-.015em", outline: "none" }}>{appeal ? "Appeal letter" : "Prior authorization"}: {order.brief}</h2>
        <p style={{ margin: "2px 0 0", fontSize: 14, lineHeight: "20px", color: t.text2 }}>{p.name}, {ageOn(p.dob, now())} {p.sex[0]}, DOB {niceDay(p.dob)}, {p.mrn}{plan && `, ${plan.name}`}</p>
        <p style={{ margin: "2px 0 0", fontSize: 14, lineHeight: "20px", color: t.text2 }}>{order.sig}. Prepared by {cs.owner}.{event && <b className="font-semibold" style={{ color: t.text }}> {event.event} planned for {niceDay(event.day)}.</b>}</p>
      </header>
      {appeal ? <>
        <section aria-label="Denial"><h3 className="font-semibold" style={h3}>Why it was denied</h3><p style={{ margin: 0, fontSize: 14, lineHeight: "20px" }}>{cs.criteria.find((c) => c.id === cs.rejected).title}: {cs.denied}.</p></section>
        <section aria-label="Letter"><h3 className="font-semibold" style={h3}>Letter</h3><p style={{ ...box, margin: 0, padding: 16, fontSize: 14, lineHeight: "20px", whiteSpace: "pre-wrap", backgroundColor: t.paper }}>{appeal.letter}</p></section>
        <section aria-label="Enclosed records"><h3 className="font-semibold" style={h3}>Enclosed records</h3><ul style={{ ...box, margin: 0, padding: 0, listStyle: "none" }}>{enclosures(s.records, cs).filter((r) => appeal.enc.includes(r.id)).map((r, i) => <li key={r.id} style={line(i)}><b className="font-medium">{r.title}</b><span className="block" style={{ fontSize: 13, color: t.text2 }}>{r.detail}</span><Proof list={[{ type: "rec", id: r.id, label: r.title }]} /></li>)}</ul></section>
      </> : <>
        <section aria-label="Evidence"><h3 className="font-semibold" style={h3}>Payer criteria and evidence</h3><ul style={{ ...box, margin: 0, padding: 0, listStyle: "none" }}>{cs.criteria.slice(0, 3).map((c, i) => (
          <li key={c.id} style={line(i)}><b className="font-medium">{c.title}</b><span className="block" style={{ color: t.text }}>{c.fact || (c.ev[0] || {}).label}</span><span className="block" style={{ fontSize: 13, color: t.text2 }}>Payer rule: {c.rule}</span><Proof list={c.ev} /></li>
        ))}</ul></section>
        <fieldset style={{ margin: 0, padding: 0, border: 0 }}>
          <legend className="font-semibold" style={{ ...h3, padding: 0 }}>{cs.question}</legend>
          <div style={box}>{cs.reasons.map((r, i) => <label key={r} className="flex items-center gap-3 cursor-pointer" style={{ ...line(i), fontWeight: why === r ? 600 : 400 }}><input type="radio" name="rationale" checked={why === r} onChange={() => setWhy(r)} style={{ accentColor: t.accent, width: 16, height: 16 }} />{r}</label>)}</div>
          <label className="block" style={{ marginTop: 10, fontSize: 13, color: t.text2 }}>Note (optional)<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="block w-full" style={area} /></label>
        </fieldset>
      </>}
      {back ? (
        <form onSubmit={(e) => { e.preventDefault(); act.returnToStaff(cs.id, reason); }} className="ac-fade">
          <label className="block" style={{ fontSize: 13, color: t.text2 }}>What needs to change?<textarea rows={2} required autoFocus value={reason} onChange={(e) => setReason(e.target.value)} className="block w-full" style={area} /></label>
          <div className="flex gap-2" style={{ marginTop: 8 }}><Btn kind="primary" type="submit" disabled={!reason.trim()}>Return to {cs.owner.split(" ")[0]}</Btn><Btn onClick={() => setBack(false)}>Cancel</Btn></div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Btn kind="primary" icon={PenLine} disabled={!appeal && !why} onClick={() => (appeal ? act.signAppeal(cs.id) : act.attest(cs.id, why, note.trim()))}>{appeal ? "Sign letter (demo)" : "Sign and confirm (demo)"}</Btn>
          <Btn onClick={() => setBack(true)}>Return without signing</Btn>
        </div>
      )}
      <p style={{ margin: 0, fontSize: 13, lineHeight: "18px", color: t.text2 }}>Signing is the provider&apos;s decision. AuthCare only fills in what is in the chart.</p>
    </article>
  );
}

export default function ProviderView({ narrow }) {
  const { t, s, now, doctor, setDoctor, setView } = useApp();
  const [pick, setPick] = useState(null);
  const all = signatures(s.cases);
  const mine = all.filter((x) => providerOf(x.cs).id === doctor);
  const task = mine.find((x) => x.cs.id === pick) || mine[0];
  const me = PROVIDERS[doctor];
  const count = (id) => all.filter((x) => providerOf(x.cs).id === id).length;
  return (
    <main aria-label="Provider view" className={`ac-fade flex-1 min-h-0 ${narrow ? "ac-scroll" : "flex"}`} style={{ backgroundColor: t.panel }}>
      <section aria-label="Waiting for signature" className={`shrink-0 flex flex-col ${narrow ? "" : "ac-scroll"}`} style={{ width: narrow ? "100%" : 320, padding: "14px 0", backgroundColor: t.sub, [narrow ? "borderBottom" : "borderRight"]: `1px solid ${t.border}` }}>
        <div style={{ padding: "0 16px 12px" }}>
          <h1 className="font-bold" style={{ fontSize: 20, lineHeight: "26px", letterSpacing: "-.015em" }}>Waiting for signature</h1>
          <label className="block" style={{ marginTop: 8, fontSize: 13, color: t.text2 }}>Provider (demo)
            <select value={doctor} onChange={(e) => { setDoctor(e.target.value); setPick(null); }} className="block w-full" style={{ marginTop: 4, padding: "6px 8px", fontSize: 14, color: t.text, backgroundColor: t.panel, border: `1px solid ${t.field}`, borderRadius: 6 }}>
              {Object.values(PROVIDERS).map((d) => <option key={d.id} value={d.id}>{d.short}, {d.dept} ({count(d.id)})</option>)}
            </select>
          </label>
        </div>
        <ul aria-label={`Waiting for ${me.short}`} style={{ margin: 0, padding: 0, listStyle: "none" }}>{mine.map((x) => (
          <li key={x.cs.id} style={{ borderTop: `1px solid ${t.border}` }}>
            <button type="button" aria-current={x === task ? "true" : undefined} onClick={() => setPick(x.cs.id)} className="ac-row w-full text-left" style={{ padding: "10px 16px", fontSize: 14, lineHeight: "20px", outlineOffset: -2, backgroundColor: x === task ? t.panel : undefined }}>
              <span className="block font-semibold" style={{ fontSize: 14, color: t.text }}>{s.records[x.cs.patient].name}</span>
              <span className="block" style={{ color: t.text }}>{x.kind === "appeal" ? "Appeal letter: " : ""}{orderOf(s.records, x.cs).brief}</span>
              <span className="block" style={{ fontSize: 13, color: t.text2 }}>Sent {isoDay(x.at) === isoDay(now()) ? "today at " : ""}{niceWhen(x.at, now())}</span>
            </button>
          </li>
        ))}</ul>
      </section>
      <div className={`flex-1 min-w-0 ${narrow ? "" : "ac-scroll"}`}>
        {task ? <Sheet key={`${task.cs.id}${task.kind}`} task={task} /> : (
          <div className="flex flex-col items-center justify-center text-center" style={{ minHeight: 280, padding: 32 }}>
            <p className="font-semibold" style={{ margin: "0 0 4px", fontSize: 15 }}>Nothing to sign</p>
            <p style={{ margin: "0 0 16px", maxWidth: 300, fontSize: 14, lineHeight: "20px", color: t.text2 }}>Requests appear here when a specialist sends them to {me.short}.</p>
            <Btn kind="primary" onClick={() => setView("specialist")}>Back to specialist view</Btn>
          </div>
        )}
      </div>
    </main>
  );
}
