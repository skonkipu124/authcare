import { useState } from "react";
import { Plus } from "lucide-react";
import { useApp } from "../context.js";
import { enclosures, notEnclosed, providerOf } from "../lib/appeal.js";
import { appealBy } from "../lib/worklist.js";
import { isoDay, niceDay } from "../lib/time.js";
import { Btn, Status } from "./ui.jsx";

/* What the payer turned down, and why. It stays in view until the request is approved. */
export function Denial() {
  const { t, s, cs } = useApp();
  if (cs.fsm !== "DENIED" && cs.fsm !== "APPEAL") return null;
  const crit = cs.criteria.find((c) => c.id === cs.rejected);
  const on = cs.history.reduce((at, [step, x]) => (step === "DENIED" ? x : at), null);
  return (
    <section aria-label="Denial" className="shrink-0" style={{ margin: "0 16px 16px", padding: 12, borderRadius: 6, border: `1px solid ${t.border}`, borderLeft: `4px solid ${t.edge.bad}`, backgroundColor: t.raised, fontSize: 14, lineHeight: "20px" }}>
      <h3 className="font-semibold" style={{ fontSize: 14, color: t.bad }}>{cs.final ? "Denied after appeal" : `Denied ${niceDay(isoDay(on))}`}</h3>
      <p style={{ margin: "4px 0 0", color: t.text }}>{crit.added ? "The payer now asks for" : "The payer did not accept"} <b className="font-semibold">{crit.title}</b>. {cs.denied}.</p>
      {cs.fsm === "DENIED" && !cs.final && <p style={{ margin: "4px 0 0", color: t.text2 }}>Appeal by {niceDay(appealBy(s, cs))}.</p>}
    </section>
  );
}

/* The appeal: which records to enclose and the letter. The provider signs it, then the specialist sends it. */
export default function Appeal() {
  const { t, s, cs, requestId, act, openRecord, openForm, flashCls } = useApp();
  const { appeal } = cs;
  const [more, setMore] = useState(false);
  const [reading, setReading] = useState(false);
  if (!appeal || !["DENIED", "APPEAL"].includes(cs.fsm)) return null;
  const locked = !!(appeal.toSign || appeal.signed);
  const all = enclosures(s.records, cs);
  /* The most useful records come first, so the rest can wait behind a button and the letter stays near. */
  const list = locked ? all.filter((r) => appeal.enc.includes(r.id)) : more ? all : all.filter((r, i) => i < 4 || appeal.enc.includes(r.id));
  const edit = (patch) => act.send({ type: "EDIT_APPEAL", caseId: requestId, patch });
  const who = providerOf(cs).short;
  const state = appeal.sentAt ? ["ok", `Sent ${niceDay(isoDay(appeal.sentAt))}`] : appeal.signed ? ["info", `Signed by ${who}`] : appeal.toSign ? ["plain", `With ${who} for signature`] : ["gap", "Draft"];
  const paper = { fontSize: 14, lineHeight: "20px", color: t.text, backgroundColor: t.raised, border: `1px solid ${t.field}`, borderRadius: 6, padding: 10 };
  return (
    <section data-flash="c:appeal" aria-label="Appeal" className={`shrink-0 ${flashCls("c:appeal")}`} style={{ padding: "0 16px 16px" }}>
      <div className="flex items-center justify-between gap-2"><h3 className="font-semibold" style={{ fontSize: 14, color: t.text }}>Appeal</h3><Status kind={state[0]}>{state[1]}</Status></div>
      {appeal.returned && <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: "20px", color: t.gap }}>Returned by {who}: {appeal.returned.reason}</p>}
      <fieldset style={{ margin: "10px 0 0", padding: 0, border: 0 }}>
        <legend className="font-medium" style={{ padding: 0, fontSize: 14, color: t.text }}>Records to enclose, {appeal.enc.length} selected</legend>
        <ul style={{ margin: "4px 0 0", padding: 0, listStyle: "none", border: `1px solid ${t.border}`, borderRadius: 6, overflow: "hidden", backgroundColor: t.raised }}>
          {list.map((r, i) => {
            const label = <span className="min-w-0 flex-1"><span className="font-medium">{r.title}</span><span className="block" style={{ fontSize: 13, lineHeight: "18px", color: t.text2 }}>{r.detail}{r.proves ? ", on file for the denied criterion" : r.cited ? ", cited in the letter" : r.fresh ? ", new since the denial" : ""}</span></span>;
            const row = { padding: "6px 10px", fontSize: 14, lineHeight: "20px", color: t.text, borderTop: i ? `1px solid ${t.border}` : 0 };
            return <li key={r.id} style={row}>{locked
              ? <button type="button" onClick={() => openRecord(r.id)} className="w-full text-left flex">{label}</button>
              : <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" checked={appeal.enc.includes(r.id)} onChange={(e) => edit({ enc: e.target.checked ? [...appeal.enc, r.id] : appeal.enc.filter((x) => x !== r.id) })} style={{ marginTop: 2, width: 16, height: 16, accentColor: t.accent }} />{label}</label>}</li>;
          })}
          {!list.length && <li style={{ padding: 10, fontSize: 14, color: t.text2 }}>No results, encounters or past treatment on file.</li>}
        </ul>
      </fieldset>
      {!locked && notEnclosed(appeal).length > 0 && <p role="status" style={{ margin: "8px 0 0", fontSize: 14, lineHeight: "20px", color: t.gap }}>The letter cites records that are not enclosed: {notEnclosed(appeal).map((c) => c.words).join(", ")}. Select them or edit the letter.</p>}
      {!locked && <div className="flex flex-wrap gap-2" style={{ marginTop: 8 }}>{(more || all.length > list.length) && <Btn small aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Show fewer" : `Show ${all.length - list.length} more`}</Btn>}<Btn small icon={Plus} onClick={() => openForm("test")}>Add result</Btn><Btn small icon={Plus} onClick={() => openForm("visit")}>Add encounter note</Btn></div>}
      {locked
        ? <div style={{ marginTop: 10 }}><Btn small aria-expanded={reading} onClick={() => setReading(!reading)}>{reading ? "Hide letter" : "Read letter"}</Btn>{reading && <p style={{ ...paper, margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{appeal.letter}</p>}</div>
        : <label className="block font-medium" style={{ marginTop: 12, fontSize: 14, color: t.text }}>Appeal letter<textarea rows={11} value={appeal.letter} onChange={(e) => edit({ letter: e.target.value })} className="block w-full font-normal" style={{ ...paper, marginTop: 4, resize: "vertical" }} /></label>}
    </section>
  );
}
