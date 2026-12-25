import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, FlaskConical, History, Pill, Plus, Printer, Send, Stethoscope,
} from "lucide-react";
import { useApp } from "../context.js";
import { clockTime, daysOld, monthOf, niceDay } from "../lib/time.js";
import { LAB_LIMIT } from "../data/fixtures.js";
import { PATIENTS, initials } from "../data/patients.js";
import { MAIN, REQUESTS, relevantRequest } from "../data/requests.js";
import { HISTORY_KINDS, historyOf } from "../lib/history.js";
import { bar, human, tone, FSM_TONE } from "../lib/labels.js";
import { Btn, SearchBox, Status, Tile } from "./ui.jsx";

const TABS = [["orders", "Overview"], ["history", "History"], ["labs", "Tests"], ["fills", "Medications"], ["problems", "Conditions"], ["notes", "Notes"]];

function Card({ card, title, right, children }) {
  const { t, flashCls } = useApp();
  return (
    <section data-flash={`h:${card}`} className={flashCls(`h:${card}`)} style={{ borderRadius: 10, border: `1px solid ${t.border}`, padding: 16 }}>
      <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}><h3 className="font-semibold" style={{ fontSize: 14, color: t.text }}>{title}</h3>{right}</div>
      {children}
    </section>
  );
}

function Facts({ rows }) {
  const { t } = useApp();
  return (
    <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "minmax(88px, auto) minmax(0, 1fr)", columnGap: 16, rowGap: 6, fontSize: 13, lineHeight: "20px" }}>
      {rows.filter((r) => r[1]).map(([k, v]) => <React.Fragment key={k}><dt style={{ color: t.text2 }}>{k}</dt><dd style={{ margin: 0, color: t.text }}>{v}</dd></React.Fragment>)}
    </dl>
  );
}

function Line({ children }) {
  const { t } = useApp();
  return <div className="flex flex-wrap items-baseline justify-between gap-x-4" style={{ padding: "10px 0", fontSize: 13, lineHeight: "20px", borderTop: `1px solid ${t.border}` }}>{children}</div>;
}

/* Rows that open to show their details. */
function OpenList({ title, rows }) {
  const { t } = useApp();
  const [sel, setSel] = useState(null);
  return (
    <section aria-label={title}>
      <h3 className="font-semibold" style={{ margin: "0 0 8px", fontSize: 14, color: t.text }}>{title}</h3>
      <div className="overflow-hidden" style={{ border: `1px solid ${t.border}`, borderRadius: 10 }}>
        {rows.map((x, i) => {
          const open = i === sel;
          return (
            <div key={x.name} style={{ borderTop: i ? `1px solid ${t.border}` : 0 }}>
              <button type="button" aria-expanded={open} onClick={() => setSel(open ? null : i)} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "12px 16px", outlineOffset: -2 }}>
                <span className="flex-1 min-w-0"><span className="block font-medium" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{x.name}</span><span className="block truncate" style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>{x.sub}</span></span>
                <span className="shrink-0"><Status kind={x.kind}>{x.tag}</Status></span>
                <ChevronDown size={16} color={t.muted} className="shrink-0" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
              </button>
              {open && <div className="ac-fade" style={{ padding: "4px 16px 16px" }}><Facts rows={x.rows} /></div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* A medication as people read it. Requested ones take their name and status from the request. */
function describeMed(m, cases) {
  if (!m.pa) return { ...m, tag: "Active", kind: "ok" };
  const { order } = REQUESTS[m.pa];
  const { fsm } = cases[m.pa];
  return { ...m, ...order, name: order.brief, fullName: order.name, tag: human(fsm), kind: FSM_TONE[fsm] };
}

function Overview() {
  const { t, s, pc, cs, requestId } = useApp();
  const live = pc.lab && cs && cs.criteria[2].lab ? cs.criteria[2].lab : pc.lab;
  const faxed = live && live.date !== pc.lab.date;
  const awaiting = requestId === MAIN && !faxed;
  return <>
    <OpenList title="Medications" rows={pc.meds.map((x) => describeMed(x, s.cases)).map((m) => ({
      name: m.name, sub: m.sig, tag: m.tag, kind: m.kind,
      rows: [["Full name", m.fullName], ["Directions", m.sig], ["Quantity", m.qty], ["Prescribed", m.written && niceDay(m.written)], ["Last refill", m.fills && niceDay(m.fills[0][0])], ["Drug code", m.ndc && `NDC ${m.ndc}`]],
    }))} />
    {pc.lab && <OpenList title="Tests" rows={[{ name: "HbA1c", sub: `Last result ${live.value}% on ${niceDay(live.date)}`, tag: awaiting ? "Waiting for result" : faxed ? "Result received" : "Complete", kind: awaiting ? "gap" : "ok", rows: [["What it is", "Average blood sugar over 3 months"], ["Last result", `${live.value}% on ${niceDay(live.date)}`], ["Source", faxed ? "Clinic fax" : "Patient's chart"]] }]} />}
    {!pc.lab && <Card card="latest" title="Latest test results">{pc.labs.map(([n, v, d, hi]) => <Line key={n}><span>{n}</span><span><b style={{ color: hi ? t.gap : t.text }}>{v}</b>, {niceDay(d)}</span></Line>)}</Card>}
  </>;
}

const KIND_ICON = { visit: Stethoscope, test: FlaskConical, med: Pill, doc: Printer, pa: ClipboardCheck };
function Timeline() {
  const { t, s, pc, openDoc } = useApp();
  const [kind, setKind] = useState("all");
  const all = historyOf(pc, s.cases, s.queue);
  const rows = all.filter((r) => kind === "all" || r.kind === kind);
  return <>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
      {HISTORY_KINDS.filter(([k]) => k === "all" || all.some((r) => r.kind === k)).map(([k, l]) => (
        <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className="ac-press rounded-full font-medium" style={{ fontSize: 12, lineHeight: "18px", padding: "5px 12px", color: kind === k ? t.accentInk : t.text2, backgroundColor: kind === k ? t.accent : t.panel, border: `1px solid ${kind === k ? t.accent : t.border}` }}>{l}</button>
      ))}
    </div>
    <ol aria-label="History, newest first" style={{ margin: 0, padding: 0, listStyle: "none" }}>
      {rows.map((r, i) => {
        const month = monthOf(r.day);
        return (
          <li key={`${r.kind}${r.i}`}>
            {(!i || monthOf(rows[i - 1].day) !== month) && <h3 className="font-semibold" style={{ fontSize: 13, margin: i ? "20px 0 4px" : "0 0 4px", color: t.text }}>{month}</h3>}
            <div className="relative flex gap-3" style={{ padding: "8px 0" }}>
              <Tile kind="info" icon={KIND_ICON[r.kind]} />
              <div className="flex-1 min-w-0" style={{ fontSize: 13, lineHeight: "20px" }}>
                <div className="flex items-baseline gap-3"><span className="flex-1 font-medium">{r.title}</span><span className="shrink-0" style={{ fontSize: 12, color: t.text2 }}>{niceDay(r.day).split(",")[0]}</span></div>
                {r.detail && <p style={{ margin: 0, color: t.text2 }}>{r.detail}</p>}
                {r.doc && s.queue.some((q) => q.id === r.doc) && <button type="button" onClick={() => openDoc(r.doc, 1)} className="ac-tap font-semibold" style={{ fontSize: 12, color: t.accent }}>Open</button>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  </>;
}

function Notes() {
  const { t, pc, now, toast } = useApp();
  const [text, setText] = useState("");
  const [mine, setMine] = useState([]);
  const add = () => { if (!text.trim()) return; setMine([{ at: now(), text: text.trim() }, ...mine]); setText(""); toast("Note added"); };
  const when = (v) => <span style={{ fontSize: 12, color: t.text2 }}>{v}</span>;
  const body = { margin: 0, fontSize: 13, lineHeight: "21px", color: t.text, overflowWrap: "anywhere" };
  return <>
    <div>
      <textarea id="chart-note" aria-label="Add a note" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a note" className="block w-full" style={{ borderRadius: 8, padding: 12, fontSize: 13, resize: "vertical", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.field}` }} />
      <div style={{ marginTop: 8 }}><Btn small icon={Plus} disabled={!text.trim()} onClick={add}>Add note</Btn></div>
    </div>
    {mine.map((n) => <Card key={n.at} card={`n${n.at}`} title="Your note" right={when(`Today, ${clockTime(n.at)}`)}><p style={body}>{n.text}</p></Card>)}
    {pc.notes.map(([d, who, words]) => <Card key={d} card={`note${d}`} title={who.replace(" • ", " with ")} right={when(niceDay(d))}><p style={body}>{words}</p></Card>)}
  </>;
}

function Tests() {
  const { t, pc, cs, now } = useApp();
  const age = pc.lab ? daysOld(pc.lab.date, now()) : null;
  const stale = age > LAB_LIMIT;
  const live = pc.lab && cs && cs.criteria[2].lab;
  const newer = live && live.date !== pc.lab.date && live;
  return <>
    {pc.lab && <Card card="a1c" title="HbA1c" right={<Status kind={stale ? "gap" : "ok"}>{stale ? `Too old, ${age} days` : `Current, ${age} days old`}</Status>}>
      <div className="font-bold" style={{ fontSize: 30, lineHeight: "36px", letterSpacing: "-.02em" }}>{pc.lab.value}%</div>
      <div style={{ marginTop: 8 }}><Facts rows={[["Date taken", niceDay(pc.lab.date)], ["Normal range", "4.0–5.6%"], ["What it is", "Average blood sugar over 3 months"]]} /></div>
      {newer && <p style={{ margin: "12px 0 0", paddingLeft: 9, fontSize: 13, lineHeight: "20px", color: t.info, ...bar(t, "info") }}>A newer result ({newer.value}%, {niceDay(newer.date)}) came by fax. It has not been filed to this chart.</p>}
    </Card>}
    <Card card="otherlabs" title={pc.lab ? "Other results" : "Results"}>
      {pc.labs.map(([n, v, d, hi]) => <Line key={n}><span>{n}</span><span><b style={{ color: hi ? t.gap : t.text }}>{v}{hi ? " (out of range)" : ""}</b><span style={{ marginLeft: 12, color: t.text2 }}>{niceDay(d)}</span></span></Line>)}
    </Card>
  </>;
}

function Medications() {
  const { t, s, pc } = useApp();
  return pc.meds.map((x) => describeMed(x, s.cases)).map((m) => (
    <Card key={m.name} card={`med-${m.name}`} title={m.name} right={<Status kind={m.kind}>{m.tag}</Status>}>
      <p style={{ margin: "0 0 8px", fontSize: 13, lineHeight: "20px", color: t.text2 }}>{m.sig}{m.note ? `. ${m.note}.` : ""}</p>
      {(m.fills || []).map(([d, n]) => <Line key={d}><span>Refilled {niceDay(d)}</span><span style={{ color: t.text2 }}>{n}-day supply</span></Line>)}
      {!m.fills && <Line><span>Prescribed {niceDay(m.written)}</span><span style={{ color: t.text2 }}>Not filled yet</span></Line>}
    </Card>
  ));
}

/* What a tap on a patient shows: who they are, what they take and the way into the full record. */
function Glance({ p }) {
  const { t, s, requestId, openRequest, openRecord } = useApp();
  const head = { margin: "0 0 4px", fontSize: 13, color: t.text };
  const test = p.lab ? ["HbA1c", `${p.lab.value}%`, p.lab.date] : p.labs[0];
  return (
    <div className="ac-fade ac-glance">
      <p style={{ margin: "0 0 16px", fontSize: 13, lineHeight: "20px", color: t.text2 }}>Born {niceDay(p.dob)}, {p.sex}, <span className="whitespace-nowrap">{p.mrn}</span><br />{p.plan}<br />Allergies: <span style={{ color: t.text }}>{p.allergies}</span></p>
      <h2 className="font-semibold" style={head}>Medications</h2>
      <ul style={{ margin: "0 0 16px", padding: 0, listStyle: "none" }}>
        {p.meds.map((x) => describeMed(x, s.cases)).map((m) => {
          const line = <span className="flex-1 min-w-0 flex flex-wrap items-center gap-x-3"><span style={{ flex: "1 1 190px" }}><span className="block font-medium" style={{ fontSize: 13, lineHeight: "20px", color: t.text }}>{m.name}</span><span className="block" style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>{m.sig}</span></span><span className="shrink-0"><Status kind={m.kind}>{m.tag}</Status></span></span>;
          const box = { padding: "8px 12px", minHeight: 44 };
          return (
            <li key={m.name} style={{ borderTop: `1px solid ${t.border}` }}>
              {m.pa
                ? <button type="button" aria-pressed={m.pa === requestId} title="Show this prior authorization" onClick={() => openRequest(m.pa)} className="ac-row w-full flex items-center gap-3 text-left" style={{ ...box, outlineOffset: -2, backgroundColor: m.pa === requestId ? t.accentBg : undefined }}>{line}<ChevronRight size={15} color={t.muted} aria-hidden="true" className="shrink-0" /></button>
                : <div className="flex items-center gap-3" style={{ ...box, paddingRight: 39 }}>{line}</div>}
            </li>
          );
        })}
      </ul>
      <dl className="ac-pair" style={{ margin: "0 0 16px", fontSize: 13, lineHeight: "20px" }}>
        <div><dt className="font-semibold">Latest test</dt><dd style={{ margin: 0, color: t.text2 }}>{test[0]} {test[1]}, {niceDay(test[2])}</dd></div>
        <div><dt className="font-semibold">Last visit</dt><dd style={{ margin: 0, color: t.text2 }}>{niceDay(p.notes[0][0])} with Dr. Okafor</dd></div>
      </dl>
      <Btn kind="primary" icon={History} onClick={() => openRecord("history")}>See patient history</Btn>
    </div>
  );
}

function PatientList() {
  const { t, s, term, patientId, openPatient, closePatient } = useApp();
  const box = useRef(null);
  const q = term.trim().toLowerCase();
  const list = Object.values(PATIENTS).filter((p) => !q || [p.name, p.mrn, p.reason, p.dob, niceDay(p.dob)].join(" ").toLowerCase().includes(q));
  /* The row above may have just collapsed, so bring the opened one back into view. */
  useEffect(() => {
    const row = patientId && box.current.querySelector("[data-open]");
    if (!row) return;
    const top = row.getBoundingClientRect().top - box.current.getBoundingClientRect().top;
    const below = top + row.offsetHeight - box.current.clientHeight;
    if (top < 0 || below > 0) box.current.scrollTo({ top: box.current.scrollTop + (top < 0 ? top : Math.min(top, below)) });
  }, [patientId]);
  return (
    <div ref={box} className="ac-scroll ac-fade flex-1">
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "20px 0 24px" }}>
        <div className="flex items-baseline gap-3" style={{ padding: "0 20px 12px" }}><h1 className="font-bold" style={{ fontSize: 22, lineHeight: "28px", letterSpacing: "-.015em" }}>Patients</h1><span style={{ fontSize: 13, color: t.text2 }}>{list.length}</span></div>
        <ul aria-label="Patients" style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {list.map((p) => {
            const open = p.id === patientId;
            const main = relevantRequest(p.id, s.cases);
            return (
              <li key={p.id} data-open={open || undefined} style={{ borderTop: `1px solid ${t.border}`, backgroundColor: open ? t.sub : undefined }}>
                <button type="button" aria-expanded={open} onClick={() => (open ? closePatient() : openPatient(p.id))} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "12px 20px", outlineOffset: -2 }}>
                  <Avatar p={p} size={40} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{p.name}</span>
                    <span className="block truncate" style={{ fontSize: 13, lineHeight: "20px", color: t.text2 }}>{p.age}, {p.reason}</span>
                  </span>
                  {main && <span className="shrink-0 text-right"><Status kind={FSM_TONE[s.cases[main].fsm]}>{human(s.cases[main].fsm)}</Status><span className="block" style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>{REQUESTS[main].short}</span></span>}
                  <ChevronDown size={16} color={t.muted} aria-hidden="true" className="shrink-0" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
                </button>
                {open && <Glance p={p} />}
              </li>
            );
          })}
        </ul>
        {!list.length && <p className="text-center" style={{ margin: 0, padding: "40px 16px", fontSize: 13, color: t.text2 }}>No patients match. Try a name, condition or record number.</p>}
      </div>
    </div>
  );
}

function Avatar({ p, size }) {
  const { t } = useApp();
  return <span aria-hidden="true" className="flex items-center justify-center rounded-full font-semibold shrink-0" style={{ width: size, height: size, fontSize: size * 0.34, color: t.warmInk, backgroundColor: t.warm }}>{initials(p.name)}</span>;
}

/* The banner on the overview follows the request. */
function requestNews(req, fsm) {
  switch (fsm) {
    case "APPROVED": return { kind: "ok", icon: CheckCircle2, title: "is approved.", text: "The insurer will cover it." };
    case "SUBMITTED": case "PENDING_PAYER": return { kind: "info", icon: Send, title: "is with the insurer.", text: "The request was sent and is being reviewed." };
    case "DENIED": return { kind: "gap", icon: AlertTriangle, title: "was denied.", text: "You can appeal with the information already collected." };
    case "READY_TO_SUBMIT": return { kind: "info", icon: Send, title: "is ready to submit.", text: "Everything the insurer asked for is collected." };
    case "APPEAL": return { kind: "info", icon: Send, title: "is being appealed.", text: "The insurer will look at the request again." };
    default: return { kind: "gap", icon: AlertTriangle, title: "was rejected.", text: req.trigger };
  }
}

function Record() {
  const { t, pc, req, cs, hostTab, setHostTab, hostRef } = useApp();
  const news = cs && requestNews(req, cs.fsm);
  return (
    <div ref={hostRef} className="ac-scroll ac-fade flex-1">
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "20px 20px 24px" }}>
        <section aria-label="Patient" className="flex items-start gap-4">
          <Avatar p={pc} size={52} />
          <div className="min-w-0 flex-1">
            <h1 className="font-bold" style={{ fontSize: 22, lineHeight: "28px", letterSpacing: "-.015em" }}>{pc.name}</h1>
            <p style={{ margin: "2px 0 0", fontSize: 13, lineHeight: "20px", color: t.text2 }}>Born {niceDay(pc.dob)} ({pc.age}), {pc.sex}, <span className="whitespace-nowrap">{pc.mrn}</span><br />{pc.plan}<br />Allergies: <span style={{ color: t.text }}>{pc.allergies}</span></p>
          </div>
        </section>
        <div className="ac-tabs flex" role="tablist" aria-label="Patient record" style={{ margin: "16px 0 20px", gap: 20, borderBottom: `1px solid ${t.border}` }}>
          {TABS.map(([k, l]) => (
            <button type="button" role="tab" key={k} aria-selected={hostTab === k} onClick={() => setHostTab(k)} className="font-semibold whitespace-nowrap shrink-0" style={{ padding: "10px 0", fontSize: 13, color: hostTab === k ? t.accent : t.text2, borderBottom: `2px solid ${hostTab === k ? t.accent : "transparent"}`, transition: "color 180ms, border-color 180ms", outlineOffset: -2 }}>{l}</button>
          ))}
        </div>
        <div className="flex flex-col gap-5">
          {hostTab === "orders" && cs && <div className="flex gap-3" style={{ borderRadius: 10, padding: "12px 16px", fontSize: 13, lineHeight: "20px", color: t.text, backgroundColor: tone(t, news.kind).backgroundColor }}>
            <news.icon size={18} color={tone(t, news.kind).color} aria-hidden="true" className="shrink-0" style={{ marginTop: 1 }} />
            <span><b className="font-semibold">{req.order.brief} {news.title}</b> {news.text}</span>
          </div>}
          {hostTab === "orders" && <Overview key={pc.id} />}
          {hostTab === "history" && <Timeline key={pc.id} />}
          {hostTab === "labs" && <Tests />}
          {hostTab === "fills" && <Medications />}
          {hostTab === "problems" && <Card card="condition" title="Active conditions">{pc.conditions.map(([code, l]) => <Line key={code}><span>{l}</span><span style={{ color: t.text2 }}>{code}</span></Line>)}</Card>}
          {hostTab === "notes" && <Notes key={pc.id} />}
        </div>
      </div>
    </div>
  );
}

export default function PatientPanel() {
  const { t, pc, record, setRecord, term, setTerm } = useApp();
  const reading = pc && record && !term.trim();
  return (
    <main aria-label="Patients" className="h-full flex flex-col" style={{ color: t.text, backgroundColor: t.panel }}>
      <div className="shrink-0 flex items-center gap-2" style={{ height: 52, padding: "0 20px", borderBottom: `1px solid ${t.border}` }}>
        {reading && <Btn icon={ChevronLeft} onClick={() => setRecord(false)} style={{ height: 38, padding: "0 14px 0 10px", borderRadius: 8 }}>All patients</Btn>}
        <div className="flex-1 min-w-0"><SearchBox id="patient-search" label="Find a patient" value={term} onChange={setTerm} /></div>
      </div>
      {reading ? <Record /> : <PatientList />}
    </main>
  );
}
