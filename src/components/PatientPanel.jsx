import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, Download, FlaskConical, History, Pencil, Pill, Plus, Printer, Send, Stethoscope } from "lucide-react";
import { useApp } from "../context.js";
import { ageOn, monthOf, niceDay } from "../lib/time.js";
import { initials } from "../data/patients.js";
import { HISTORY_KINDS, historyOf } from "../lib/history.js";
import { TYPES, coverageOf, findRecords, orderOf, recordsOf, relevantRequest, titleOf } from "../lib/records.js";
import { human, tone, FSM_TONE } from "../lib/labels.js";
import RecordForm from "./RecordForm.jsx";
import RecordPage, { AddBtn, RecordRow, Row, Section, statusOf } from "./RecordPage.jsx";
import { Btn, SearchBox, Status, Tile } from "./ui.jsx";

/* Middle panel: the patient list, one patient's record, or one opened item. */

const TABS = [["orders", "Overview"], ["history", "History"], ["med", "Medications"], ["test", "Tests"], ["condition", "Conditions"], ["visit", "Visits"]];

function Avatar({ name, size }) {
  const { t } = useApp();
  return <span aria-hidden="true" className="flex items-center justify-center rounded-full font-semibold shrink-0" style={{ width: size, height: size, fontSize: size * 0.34, color: t.warmInk, backgroundColor: t.warm }}>{initials(name)}</span>;
}

/* The banner on the overview follows the request. */
function requestNews(req, fsm) {
  switch (fsm) {
    case "APPROVED": return { kind: "ok", icon: CheckCircle2, title: "is approved.", text: "The insurer will cover it." };
    case "SUBMITTED": case "PENDING_PAYER": return { kind: "info", icon: Send, title: "is with the insurer.", text: "The request was sent and is being reviewed." };
    case "DENIED": return { kind: "gap", icon: AlertTriangle, title: "was denied.", text: "You can appeal with the information already collected." };
    case "READY_TO_SUBMIT": return { kind: "info", icon: Send, title: "is ready to submit.", text: "Everything the insurer asked for is collected." };
    case "APPEAL": return { kind: "info", icon: Send, title: "is being appealed.", text: "The insurer will look at the request again." };
    default: return { kind: "gap", icon: AlertTriangle, title: req.trigger ? "was rejected." : "needs approval.", text: req.trigger || "The insurer needs a few more details." };
  }
}

function Overview() {
  const { t, s, pc, req, cs, requestId, openRequest } = useApp();
  const of = (type) => recordsOf(s.records, pc.id, type);
  const news = cs && requestNews(req, cs.fsm);
  const plan = coverageOf(s.records, pc.id);
  return <>
    {news && <button type="button" onClick={() => openRequest(requestId)} className="flex gap-3 text-left w-full" style={{ borderRadius: 10, padding: "12px 16px", fontSize: 13, lineHeight: "20px", color: t.text, backgroundColor: tone(t, news.kind).backgroundColor }}>
      <news.icon size={18} color={tone(t, news.kind).color} aria-hidden="true" className="shrink-0" style={{ marginTop: 1 }} />
      <span className="flex-1"><b className="font-semibold">{req.order.brief} {news.title}</b> {news.text}</span>
      <ChevronRight size={15} className="shrink-0" aria-hidden="true" style={{ marginTop: 3 }} />
    </button>}
    <Section title="Medications" add={<AddBtn type="med" />} empty="No medications on file.">{of("med").map((r) => <RecordRow key={r.id} r={r} />)}</Section>
    <Section title="Latest tests" add={<AddBtn type="test" />} empty="No test results on file.">{of("test").slice(0, 3).map((r) => <RecordRow key={r.id} r={r} />)}</Section>
    <Section title="Allergies" add={<AddBtn type="allergy" />} empty="No allergies recorded.">{of("allergy").map((r) => <RecordRow key={r.id} r={r} />)}</Section>
    <Section title="Insurance" add={!plan && <AddBtn type="coverage" />} empty="No insurance on file.">{plan && <RecordRow key={plan.id} r={plan} />}</Section>
  </>;
}

const KIND_ICON = { visit: Stethoscope, test: FlaskConical, med: Pill, doc: Printer, pa: ClipboardCheck };
function Timeline() {
  const { t, s, pc, openRecord, openRequest, openDoc } = useApp();
  const [kind, setKind] = useState("all");
  const all = historyOf(pc, s);
  const rows = all.filter((r) => kind === "all" || r.kind === kind);
  const open = (o) => (o.rec ? openRecord(o.rec) : o.doc ? openDoc(o.doc, 1) : openRequest(o.pa));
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
            {(!i || monthOf(rows[i - 1].day) !== month) && <h2 className="font-semibold" style={{ fontSize: 13, margin: i ? "20px 0 4px" : "0 0 4px", color: t.text }}>{month}</h2>}
            <button type="button" onClick={() => open(r.open)} className="ac-row w-full flex gap-3 text-left" style={{ margin: "0 -8px", width: "calc(100% + 16px)", padding: 8, borderRadius: 8, fontSize: 13, lineHeight: "20px" }}>
              <Tile kind="info" icon={KIND_ICON[r.kind]} />
              <span className="flex-1 min-w-0"><span className="block font-medium">{r.title}</span>{r.detail && <span className="block" style={{ color: t.text2 }}>{r.detail}</span>}</span>
              <span className="shrink-0" style={{ fontSize: 12, color: t.text2 }}>{niceDay(r.day).split(",")[0]}</span>
              <ChevronRight size={15} color={t.muted} aria-hidden="true" className="shrink-0" style={{ marginTop: 3 }} />
            </button>
          </li>
        );
      })}
      {!rows.length && <li style={{ fontSize: 13, color: t.text2 }}>Nothing on file yet. Add a visit, test or medication to start the history.</li>}
    </ol>
  </>;
}

function RecordList({ type }) {
  const { s, pc } = useApp();
  const list = (k) => <Section key={k} title={TYPES[k].many} add={<AddBtn type={k} />} empty={`No ${TYPES[k].many.toLowerCase()} on file.`}>{recordsOf(s.records, pc.id, k).map((r) => <RecordRow key={r.id} r={r} />)}</Section>;
  return type === "condition" ? <>{list("condition")}{list("allergy")}</> : list(type);
}

function Record() {
  const { t, s, now, pc, hostTab, setHostTab, hostRef, openRecord, openForm, exportPatient } = useApp();
  const plan = coverageOf(s.records, pc.id);
  return (
    <div ref={hostRef} className="ac-scroll ac-fade flex-1">
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "20px 20px 24px" }}>
        <section aria-label="Patient" className="flex flex-wrap items-start gap-4">
          <Avatar name={pc.name} size={52} />
          <div className="min-w-0" style={{ flex: "1 1 230px" }}>
            <h1 className="font-bold" style={{ fontSize: 22, lineHeight: "28px", letterSpacing: "-.015em" }}><button type="button" onClick={() => openRecord(pc.id)} className="text-left font-bold" title="Open patient details">{pc.name}</button></h1>
            <p style={{ margin: "2px 0 0", fontSize: 13, lineHeight: "20px", color: t.text2 }}>Born {niceDay(pc.dob)} ({ageOn(pc.dob, now())}), {pc.sex}, <span className="whitespace-nowrap">{pc.mrn}</span>{plan && <><br />{plan.name}</>}</p>
          </div>
          <div className="flex gap-2"><Btn small icon={Pencil} onClick={() => openForm("patient", { id: pc.id })}>Edit</Btn><Btn small icon={Download} onClick={exportPatient}>Export data</Btn></div>
        </section>
        <div className="ac-tabs flex" role="tablist" aria-label="Patient record" style={{ margin: "16px 0 20px", gap: 20, borderBottom: `1px solid ${t.border}` }}>
          {TABS.map(([k, l]) => (
            <button type="button" role="tab" key={k} aria-selected={hostTab === k} onClick={() => setHostTab(k)} className="font-semibold whitespace-nowrap shrink-0" style={{ padding: "10px 0", fontSize: 13, color: hostTab === k ? t.accent : t.text2, borderBottom: `2px solid ${hostTab === k ? t.accent : "transparent"}`, transition: "color 180ms, border-color 180ms", outlineOffset: -2 }}>{l}</button>
          ))}
        </div>
        <div className="flex flex-col gap-5">
          {hostTab === "orders" ? <Overview /> : hostTab === "history" ? <Timeline key={pc.id} /> : <RecordList type={hostTab} />}
        </div>
      </div>
    </div>
  );
}

/* A fact on the opened patient that leads to its record. */
function Fact({ label, value, onClick }) {
  const { t } = useApp();
  return (
    <button type="button" onClick={onClick} className="ac-row flex items-center gap-2 text-left" style={{ padding: "8px 12px", minHeight: 52, borderRadius: 8, border: `1px solid ${t.border}`, backgroundColor: t.panel, fontSize: 13, lineHeight: "20px" }}>
      <span className="flex-1 min-w-0"><span className="block" style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>{label}</span><span className="block font-medium" style={{ color: t.text }}>{value}</span></span>
      <ChevronRight size={15} color={t.muted} aria-hidden="true" className="shrink-0" />
    </button>
  );
}

/* What a tap on a patient shows. Everything in it opens. */
function Glance({ p }) {
  const { s, requestId, openRecord, openHistory, openForm } = useApp();
  const of = (type) => recordsOf(s.records, p.id, type);
  const plan = coverageOf(s.records, p.id);
  const [test] = of("test");
  const [visit] = of("visit");
  const allergies = of("allergy");
  const go = (r, type) => () => (r ? openRecord(r.id) : openForm(type));
  return (
    <div className="ac-fade ac-glance">
      <Section title="Medications" add={<AddBtn type="med" />} empty="No medications on file.">{of("med").map((r) => <RecordRow key={r.id} r={r} on={!!requestId && s.cases[requestId].med === r.id} />)}</Section>
      <div className="ac-facts" style={{ marginTop: 16 }}>
        <Fact label="Patient details" value={`${niceDay(p.dob)}, ${p.sex}, ${p.mrn}`} onClick={go(p)} />
        <Fact label="Insurance" value={plan ? plan.name : "Add insurance"} onClick={go(plan, "coverage")} />
        <Fact label="Allergies" value={allergies.length ? allergies.map((a) => a.name).join(", ") : "None recorded"} onClick={allergies.length === 1 ? go(allergies[0]) : () => openHistory("condition")} />
        <Fact label="Latest test" value={test ? `${test.name} ${test.value}, ${niceDay(test.date)}` : "Add a result"} onClick={go(test, "test")} />
        <Fact label="Last visit" value={visit ? `${titleOf(visit)}, ${niceDay(visit.date)}` : "Add a visit"} onClick={go(visit, "visit")} />
        <Fact label="Conditions" value={of("condition").filter((c) => c.status === "Active").map((c) => c.name)[0] || "Add a condition"} onClick={() => openHistory("condition")} />
      </div>
      <div style={{ marginTop: 16 }}><Btn kind="primary" icon={History} onClick={() => openHistory("history")}>See patient history</Btn></div>
    </div>
  );
}

function PatientList() {
  const { t, s, now, term, patientId, openPatient, closePatient, openRecord, openForm } = useApp();
  const box = useRef(null);
  const q = term.trim().toLowerCase();
  const list = Object.values(s.records).filter((r) => r.type === "patient" && (!q || [r.name, r.mrn, r.reason, r.dob, niceDay(r.dob)].join(" ").toLowerCase().includes(q)));
  const hits = findRecords(s.records, term);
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
        <div className="flex items-center gap-3" style={{ padding: "0 20px 12px" }}>
          <h1 className="font-bold" style={{ fontSize: 22, lineHeight: "28px", letterSpacing: "-.015em" }}>Patients</h1><span className="flex-1" style={{ fontSize: 13, color: t.text2 }}>{list.length}</span>
          <Btn small icon={Plus} onClick={() => openForm("patient")}>New patient</Btn>
        </div>
        <ul aria-label="Patients" style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {list.map((p) => {
            const open = p.id === patientId;
            const main = s.cases[relevantRequest(s.cases, p.id)];
            return (
              <li key={p.id} data-open={open || undefined} style={{ borderTop: `1px solid ${t.border}`, backgroundColor: open ? t.sub : undefined }}>
                <button type="button" aria-expanded={open} onClick={() => (open ? closePatient() : openPatient(p.id))} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "12px 20px", outlineOffset: -2 }}>
                  <Avatar name={p.name} size={40} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{p.name}</span>
                    <span className="block truncate" style={{ fontSize: 13, lineHeight: "20px", color: t.text2 }}>{ageOn(p.dob, now())}{p.reason && `, ${p.reason}`}</span>
                  </span>
                  {main && <span className="shrink-0 text-right"><Status kind={FSM_TONE[main.fsm]}>{human(main.fsm)}</Status><span className="block" style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>{orderOf(s.records, main).short}</span></span>}
                  <ChevronDown size={16} color={t.muted} aria-hidden="true" className="shrink-0" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
                </button>
                {open && <Glance p={p} />}
              </li>
            );
          })}
        </ul>
        {hits.length > 0 && <div style={{ padding: "20px 20px 0" }}><Section title={`Records (${hits.length})`}>{hits.slice(0, 12).map((r) => <Row key={r.id} icon={TYPES[r.type].icon} title={r.type === "test" ? `${r.name} ${r.value}` : titleOf(r)} sub={`${TYPES[r.type].one}, ${s.records[r.pid].name}`} status={statusOf(r, s.cases)} onClick={() => openRecord(r.id)} />)}</Section></div>}
        {!list.length && !hits.length && <p className="text-center" style={{ margin: 0, padding: "40px 16px", fontSize: 13, color: t.text2 }}>Nothing matches. Try a name, medication, test or condition.</p>}
      </div>
    </div>
  );
}

export default function PatientPanel() {
  const { t, s, pc, record, setRecord, term, setTerm, pages, back } = useApp();
  const page = !term.trim() && pages[pages.length - 1];
  const live = page && (page.form || (s.records[page.id] && !s.records[page.id].removed));
  const reading = pc && record && !term.trim();
  return (
    <main aria-label="Patients" className="h-full flex flex-col" style={{ color: t.text, backgroundColor: t.panel }}>
      <div className="shrink-0 flex items-center gap-2" style={{ height: 52, padding: "0 20px", borderBottom: `1px solid ${t.border}` }}>
        {(live || reading) && <Btn icon={ChevronLeft} onClick={live ? back : () => setRecord(false)} style={{ height: 38, padding: "0 14px 0 10px", borderRadius: 8 }}>{live ? "Back" : "All patients"}</Btn>}
        <div className="flex-1 min-w-0"><SearchBox id="patient-search" label="Find a patient, medication or test" value={term} onChange={setTerm} /></div>
      </div>
      {live ? (page.form ? <RecordForm key={pages.length} page={page} /> : <RecordPage key={`${pages.length}${page.id}`} id={page.id} />) : reading ? <Record /> : <PatientList />}
    </main>
  );
}
