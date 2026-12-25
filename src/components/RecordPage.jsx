import React, { useEffect, useRef, useState } from "react";
import { Ban, Check, ChevronRight, ClipboardCheck, Code, Copy, Pencil, Pill, Plus, Printer, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { code } from "../theme.js";
import { useApp } from "../context.js";
import { clockTime, isoDay, niceDay } from "../lib/time.js";
import { FSM_TONE, human } from "../lib/labels.js";
import { TYPES, detailOf, orderOf, recordsOf, requestFor, requestsOf, testsNamed, titleOf } from "../lib/records.js";
import { patientBundle, recordToFhir } from "../lib/fhir.js";
import { refillBlocker, removalBlocker } from "../state/reducer.js";
import { Btn, Status, Tile } from "./ui.jsx";

/* The one status shown beside a record. A requested medication takes it from its request. */
export function statusOf(r, cases) {
  const cs = r.type === "med" && r.status === "Active" && requestFor(cases, r.id);
  if (cs) return [FSM_TONE[cs.fsm], human(cs.fsm)];
  switch (r.type) {
    case "med": case "condition": case "coverage": return [r.status === "Active" ? "ok" : "plain", r.status];
    case "test": return [r.flag === "Out of range" ? "gap" : "ok", r.flag];
    case "allergy": return [r.severity === "Severe" ? "gap" : "plain", r.severity];
    default: return null;
  }
}

/* A line that opens something. Every list of records uses it. */
export function Row({ title, sub, status, onClick, on, icon }) {
  const { t } = useApp();
  return (
    <button type="button" aria-current={on ? "true" : undefined} onClick={onClick} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "9px 12px", minHeight: 44, outlineOffset: -2, backgroundColor: on ? t.accentBg : undefined }}>
      {icon && <Tile kind="info" icon={icon} />}
      <span className="flex-1 min-w-0 flex flex-wrap items-center gap-x-3">
        <span style={{ flex: "1 1 190px" }}><span className="block font-medium" style={{ fontSize: 13, lineHeight: "20px", color: t.text }}>{title}</span>{sub && <span className="block" style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>{sub}</span>}</span>
        {status && <span className="shrink-0"><Status kind={status[0]}>{status[1]}</Status></span>}
      </span>
      <ChevronRight size={15} color={t.muted} aria-hidden="true" className="shrink-0" />
    </button>
  );
}
export function RecordRow({ r, on }) {
  const { s, now, openRecord } = useApp();
  return <Row title={titleOf(r)} sub={detailOf(r, now())} status={statusOf(r, s.cases)} on={on} onClick={() => openRecord(r.id)} />;
}

export function Section({ title, add, empty, children }) {
  const { t } = useApp();
  const rows = React.Children.toArray(children);
  return (
    <section aria-label={title}>
      <div className="flex items-center gap-3" style={{ minHeight: 32, marginBottom: 6 }}><h2 className="font-semibold flex-1" style={{ fontSize: 14, color: t.text }}>{title}</h2>{add}</div>
      <div className="overflow-hidden" style={{ border: `1px solid ${t.border}`, borderRadius: 10, backgroundColor: t.panel }}>
        {rows.length ? rows.map((row, i) => <div key={row.key} style={{ borderTop: i ? `1px solid ${t.border}` : 0 }}>{row}</div>) : <p style={{ margin: 0, padding: "12px", fontSize: 13, lineHeight: "20px", color: t.text2 }}>{empty}</p>}
      </div>
    </section>
  );
}
export function AddBtn({ type, label = "Add", preset }) {
  const { openForm } = useApp();
  return <Btn small icon={Plus} aria-label={`Add ${TYPES[type].one.toLowerCase()}`} onClick={() => openForm(type, { preset })}>{label}</Btn>;
}

/* What this record is tied to elsewhere in the data. */
function linksOf(r, { records, cases, queue }, go) {
  const rec = (x) => x && !x.removed && { key: x.id, title: titleOf(x), sub: TYPES[x.type].one, icon: TYPES[x.type].icon, open: () => go.openRecord(x.id) };
  const pa = (cs, sub) => ({ key: cs.id, title: `${orderOf(records, cs).brief} prior authorization`, sub, icon: ClipboardCheck, status: [FSM_TONE[cs.fsm], human(cs.fsm)], open: () => go.openRequest(cs.id) });
  const out = [];
  if (r.type === "med") {
    const cs = requestFor(cases, r.id);
    out.push(cs && pa(cs, "Approval for this medication"), rec(records[r.reason]));
  }
  if (r.type === "condition") recordsOf(records, r.pid, "med").filter((m) => m.reason === r.id).forEach((m) => out.push(rec(m)));
  if (r.type === "test") testsNamed(records, r.pid, r.name).filter((x) => x.id !== r.id).forEach((x) => out.push({ ...rec(x), title: `${x.name} ${x.value}`, sub: `Other result, ${niceDay(x.date)}` }));
  if (r.type === "visit") {
    recordsOf(records, r.pid, "med").filter((m) => m.written === r.date).forEach((m) => out.push({ ...rec(m), sub: "Prescribed that day" }));
    recordsOf(records, r.pid, "test").filter((m) => m.date === r.date).forEach((m) => out.push({ ...rec(m), title: `${m.name} ${m.value}`, sub: "Taken that day" }));
  }
  if (r.type === "coverage") requestsOf(cases, r.pid).forEach((cs) => out.push(pa(cs, "Sent to this plan")));
  else Object.values(cases).filter((cs) => cs.med !== r.id).forEach((cs) => cs.criteria.filter((c) => c.rec === r.id).slice(0, 1).forEach((c) => out.push(pa(cs, `Proof for: ${c.title}`))));
  if (r.type === "patient") ["coverage", "allergy", "condition"].forEach((k) => recordsOf(records, r.id, k).forEach((x) => out.push(rec(x))));
  queue.filter((q) => q.id === r.fax || q.refill === r.id).forEach((q) => out.push({ key: q.id, title: q.title, sub: q.channel === "VOICEMAIL" ? "Voicemail" : "Fax", icon: Printer, open: () => go.openDoc(q.id, 1) }));
  return out.filter(Boolean);
}

export function DataView({ data, name }) {
  const { t, toast } = useApp();
  const text = JSON.stringify(data, null, 2);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast("Data copied"); } catch { toast("Copy is blocked in this embed. Select the text instead."); }
  };
  return (
    <div className="ac-fade">
      <pre tabIndex={0} aria-label={`${name} as data`} className="ac-scroll" style={{ ...code, margin: "0 0 8px", maxHeight: 260, padding: 12, borderRadius: 10, fontSize: 12, lineHeight: "18px", color: t.text, backgroundColor: t.sub, border: `1px solid ${t.border}` }}>{text}</pre>
      <Btn small icon={Copy} onClick={copy}>Copy data</Btn>
    </div>
  );
}

function Actions({ r }) {
  const { s, now, act, openForm, openRequest } = useApp();
  const cs = r.type === "med" && requestFor(s.cases, r.id);
  const noFill = r.type === "med" && refillBlocker(s, r, now());
  const flip = { med: ["Stopped", "Stop"], condition: ["Resolved", "Mark resolved"], coverage: ["Ended", "End plan"] }[r.type];
  const on = r.status === "Active";
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {r.type === "med" && on && <Btn kind={cs ? "secondary" : "primary"} icon={RefreshCw} disabled={!!noFill} onClick={() => act.refill(r)}>{r.fills.length ? "Record refill" : "Record first fill"}</Btn>}
        {cs && <Btn kind="primary" icon={ClipboardCheck} onClick={() => openRequest(cs.id)}>Open prior authorization</Btn>}
        {r.type === "med" && !cs && on && <Btn icon={ClipboardCheck} onClick={() => act.startPa(r)}>Start prior authorization</Btn>}
        {r.type === "test" && <Btn kind="primary" icon={Plus} onClick={() => openForm("test", { preset: { name: r.name } })}>Add a newer result</Btn>}
        <Btn icon={Pencil} onClick={() => openForm(r.type, { id: r.id })}>Edit</Btn>
        {flip && <Btn icon={on ? Ban : RotateCcw} onClick={() => act.setStatus(r, on ? flip[0] : "Active")}>{on ? flip[1] : "Make active"}</Btn>}
        {!removalBlocker(s, r) && <Btn icon={Trash2} onClick={() => act.remove(r)}>Remove</Btn>}
      </div>
      {noFill && on && <Note>{noFill}.</Note>}
    </>
  );
}
function Note({ children }) {
  const { t } = useApp();
  return <p style={{ margin: "8px 0 0", fontSize: 12, lineHeight: "18px", color: t.text2 }}>{children}</p>;
}

/* Any record, opened: what it says, what can be done, what it is connected to and what changed. */
export default function RecordPage({ id }) {
  const { t, s, openRecord, openRequest, openDoc, openHistory } = useApp();
  const [raw, setRaw] = useState(false);
  const top = useRef(null);
  useEffect(() => { top.current.focus({ preventScroll: true }); }, []);
  const r = s.records[id];
  const def = TYPES[r.type];
  const status = statusOf(r, s.cases);
  const links = linksOf(r, s, { openRecord, openRequest, openDoc });
  const changes = s.audit.filter((e) => e.entity === id).slice(-6).reverse();
  const show = (f) => (f.kind === "date" ? r[f.k] && niceDay(r[f.k]) : f.kind === "condition" ? (s.records[r[f.k]] || {}).name : r[f.k]);
  const facts = [...(r.fullName ? [["Full name", r.fullName]] : []), ...def.fields.map((f) => [f.label, show(f)]), ...(r.ndc ? [["Drug code (NDC)", r.ndc]] : [])].filter(([, v]) => v);
  return (
    <div className="ac-scroll ac-fade flex-1">
      <article aria-label={titleOf(r)} className="flex flex-col gap-5" style={{ maxWidth: 860, margin: "0 auto", padding: "20px 20px 24px" }}>
        <header className="flex items-start gap-4">
          <Tile kind="info" icon={def.icon} size={44} />
          <div className="flex-1 min-w-0">
            <h1 ref={top} tabIndex={-1} className="font-bold" style={{ fontSize: 22, lineHeight: "28px", letterSpacing: "-.015em", outline: "none", overflowWrap: "anywhere" }}>{titleOf(r)}</h1>
            <div className="flex flex-wrap items-center gap-x-4" style={{ marginTop: 2, fontSize: 13, lineHeight: "20px", color: t.text2 }}>
              <span>{def.one}{r.type !== "patient" && <> for <button type="button" onClick={() => openHistory("orders")} className="ac-tap font-semibold" style={{ color: t.accent }}>{s.records[r.pid].name}</button></>}</span>
              {status && <Status kind={status[0]}>{status[1]}</Status>}
            </div>
          </div>
        </header>
        <div><Actions r={r} /></div>
        <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "minmax(96px, auto) minmax(0, 1fr)", columnGap: 20, rowGap: 8, padding: 16, borderRadius: 10, border: `1px solid ${t.border}`, fontSize: 13, lineHeight: "20px" }}>
          {facts.map(([k, v]) => <React.Fragment key={k}><dt style={{ color: t.text2 }}>{k}</dt><dd style={{ margin: 0, overflowWrap: "anywhere" }}>{v}</dd></React.Fragment>)}
        </dl>
        {links.length > 0 && <Section title="Connected to">{links.map((l) => <Row key={l.key} icon={l.icon} title={l.title} sub={l.sub} status={l.status} onClick={l.open} />)}</Section>}
        {r.type === "med" && r.fills.length > 0 && <Section title="Refills">{r.fills.map(([d, n]) => <div key={d} className="flex items-center gap-3" style={{ padding: "10px 12px", fontSize: 13, lineHeight: "20px" }}><Pill size={15} color={t.accent} aria-hidden="true" /><span className="flex-1">{niceDay(d)}</span><span style={{ color: t.text2 }}>{n}-day supply</span></div>)}</Section>}
        {changes.length > 0 && <Section title="Changes">{changes.map((e) => <div key={e.seq} className="flex flex-wrap gap-x-3" style={{ padding: "10px 12px", fontSize: 13, lineHeight: "20px" }}><span className="flex-1">{e.action}</span><span style={{ color: t.text2 }}>{niceDay(isoDay(e.at)).split(",")[0]}, {clockTime(e.at)}</span></div>)}</Section>}
        <div>
          <Btn small icon={raw ? Check : Code} aria-expanded={raw} onClick={() => setRaw(!raw)} style={{ marginBottom: raw ? 8 : 0 }}>{raw ? "Hide data" : "View as data (FHIR)"}</Btn>
          {raw && <DataView data={r.type === "patient" ? patientBundle(s.records, id) : recordToFhir(r, s.records)} name={titleOf(r)} />}
        </div>
      </article>
    </div>
  );
}
