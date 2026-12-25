import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Send } from "lucide-react";
import { useApp } from "../context.js";
import { ageOn, monthOf, niceDay } from "../lib/time.js";
import { HISTORY_KINDS, historyOf } from "../lib/history.js";
import { TYPES, coverageOf, findRecords, orderOf, recordsOf, requestsOf, titleOf } from "../lib/records.js";
import { WORK_FILTERS, authOf, inLevel, nextStep, openRequests, ownedBy, plannedFor, relevantRequest, renewalDue, requestStatus, topRequest, worklist } from "../lib/worklist.js";
import { tone } from "../lib/labels.js";
import { ME } from "../data/fixtures.js";
import OwnerFilter from "./OwnerFilter.jsx";
import RecordForm from "./RecordForm.jsx";
import RecordPage, { AddBtn, RecordRow, Row, Section, statusOf } from "./RecordPage.jsx";
import { Btn, LevelBar, SearchBox, Status } from "./ui.jsx";

/* Middle panel: the patient list, one patient's record, or one opened item. */

const TABS = [["orders", "Summary"], ["history", "History"], ["med", "Medications"], ["service", "Orders"], ["test", "Results"], ["condition", "Problems"], ["visit", "Encounters"]];

/* The banner on the overview follows the request. */
function requestNews(req, cs, now) {
  switch (cs.fsm) {
    case "APPROVED": return renewalDue(cs, now)
      ? { kind: "gap", icon: AlertTriangle, title: "is due for renewal.", text: `The approval ends ${niceDay(authOf(cs, now).to)}.` }
      : { kind: "ok", icon: CheckCircle2, title: "is approved.", text: `Valid through ${niceDay(authOf(cs, now).to)}.` };
    case "SUBMITTED": case "PENDING_PAYER": return { kind: "info", icon: Send, title: "is pending payer review.", text: "Submitted, awaiting determination." };
    case "DENIED": return { kind: "gap", icon: AlertTriangle, title: "was denied.", text: cs.final ? "The appeal was turned down." : cs.appeal ? "An appeal is being prepared." : `${cs.adds ? "The payer now asks for" : "The payer did not accept"} ${cs.criteria.find((c) => c.id === cs.rejected).title}.` };
    case "READY_TO_SUBMIT": return { kind: "info", icon: Send, title: "is ready to submit.", text: "All payer criteria are met." };
    case "APPEAL": return { kind: "info", icon: Send, title: "is being appealed.", text: "Awaiting redetermination." };
    default: return { kind: "gap", icon: AlertTriangle, title: cs.renewal ? "is being renewed." : "needs prior authorization.", text: (!cs.renewal && req.trigger) || "Supporting documentation is needed." };
  }
}

function Overview() {
  const { t, s, now, pc, req, cs, requestId, openRequest } = useApp();
  const of = (type) => recordsOf(s.records, pc.id, type);
  const news = cs && requestNews(req, cs, now());
  const plan = coverageOf(s.records, pc.id);
  return <>
    {news && <button type="button" onClick={() => openRequest(requestId)} className="flex gap-3 text-left w-full" style={{ borderRadius: 6, padding: "8px 12px", fontSize: 14, lineHeight: "20px", color: t.text, backgroundColor: tone(t, news.kind).backgroundColor }}>
      <news.icon size={18} color={tone(t, news.kind).color} aria-hidden="true" className="shrink-0" style={{ marginTop: 1 }} />
      <span className="flex-1"><b className="font-semibold">{req.order.brief} {news.title}</b> {news.text}</span>
      <ChevronRight size={15} className="shrink-0" aria-hidden="true" style={{ marginTop: 3 }} />
    </button>}
    <Section title="Medications" add={<AddBtn type="med" />} empty="No medications on file.">{of("med").map((r) => <RecordRow key={r.id} r={r} />)}</Section>
    {of("service").length > 0 && <Section title="Orders" add={<AddBtn type="service" />}>{of("service").map((r) => <RecordRow key={r.id} r={r} />)}</Section>}
    <Section title="Recent results" add={<AddBtn type="test" />} empty="No results on file.">{of("test").slice(0, 3).map((r) => <RecordRow key={r.id} r={r} />)}</Section>
    <Section title="Allergies" add={<AddBtn type="allergy" />} empty="No allergies documented.">{of("allergy").map((r) => <RecordRow key={r.id} r={r} />)}</Section>
    <Section title="Insurance" add={!plan && <AddBtn type="coverage" />} empty="No insurance on file.">{plan && <RecordRow key={plan.id} r={plan} />}</Section>
  </>;
}

function FilterChip({ on, onClick, mark, children }) {
  const { t } = useApp();
  return <button type="button" aria-pressed={on} onClick={onClick} className="ac-press rounded-full font-medium inline-flex items-center gap-2" style={{ fontSize: 13, lineHeight: "18px", padding: "5px 12px", color: on ? t.accentInk : t.text2, backgroundColor: on ? t.accent : t.panel, border: `1px solid ${on ? t.accent : t.border}` }}>{mark && <span aria-hidden="true" className="shrink-0" style={{ width: 5, height: 12, borderRadius: 3, backgroundColor: t.edge[mark], boxShadow: on ? "0 0 0 1px #FFFFFF" : undefined }} />}{children}</button>;
}

const KIND_NAME = { visit: "Encounter", test: "Result", med: "Medication", service: "Order", doc: "Fax", pa: "Prior auth" };
function Timeline() {
  const { t, s, pc, openRecord, openRequest, openDoc } = useApp();
  const [kind, setKind] = useState("all");
  const all = historyOf(pc, s);
  const rows = all.filter((r) => kind === "all" || r.kind === kind);
  const open = (o) => (o.rec ? openRecord(o.rec) : o.doc ? openDoc(o.doc, 1) : openRequest(o.pa));
  return <>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
      {HISTORY_KINDS.filter(([k]) => k === "all" || all.some((r) => r.kind === k)).map(([k, l]) => (
        <FilterChip key={k} on={kind === k} onClick={() => setKind(k)}>{l}</FilterChip>
      ))}
    </div>
    <ol aria-label="History, newest first" style={{ margin: 0, padding: 0, listStyle: "none" }}>
      {rows.map((r, i) => {
        const month = monthOf(r.day);
        return (
          <li key={`${r.kind}${r.i}`}>
            {(!i || monthOf(rows[i - 1].day) !== month) && <h2 className="font-semibold" style={{ fontSize: 14, margin: i ? "20px 0 4px" : "0 0 4px", color: t.text }}>{month}</h2>}
            <button type="button" onClick={() => open(r.open)} className="ac-row w-full flex gap-3 text-left" style={{ margin: "0 -8px", width: "calc(100% + 16px)", padding: "4px 8px", borderRadius: 6, fontSize: 14, lineHeight: "20px" }}>
              <span className="shrink-0" style={{ width: 68, fontSize: 13, color: t.text2 }}>{KIND_NAME[r.kind]}</span>
              <span className="flex-1 min-w-0"><span className="block font-medium">{r.title}</span>{r.detail && <span className="block" style={{ color: t.text2 }}>{r.detail}</span>}</span>
              <span className="shrink-0" style={{ fontSize: 13, color: t.text2 }}>{niceDay(r.day).split(",")[0]}</span>
              <ChevronRight size={15} color={t.muted} aria-hidden="true" className="shrink-0" style={{ marginTop: 3 }} />
            </button>
          </li>
        );
      })}
      {!rows.length && <li style={{ fontSize: 14, color: t.text2 }}>No history on file.</li>}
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
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "14px 20px 20px" }}>
        <section aria-label="Patient" className="flex flex-wrap items-start gap-4">
          <div className="min-w-0" style={{ flex: "1 1 230px" }}>
            <h1 className="font-bold" style={{ fontSize: 20, lineHeight: "26px", letterSpacing: "-.015em" }}><button type="button" onClick={() => openRecord(pc.id)} className="text-left font-bold" title="Open demographics">{pc.name}</button></h1>
            <p style={{ margin: "2px 0 0", fontSize: 14, lineHeight: "20px", color: t.text2 }}>{ageOn(pc.dob, now())} {pc.sex[0]}, DOB {niceDay(pc.dob)}, <span className="whitespace-nowrap">{pc.mrn}</span>{plan && <>, {plan.name}</>}</p>
          </div>
          <div className="flex gap-2"><Btn small onClick={() => openForm("patient", { id: pc.id })}>Edit</Btn><Btn small onClick={exportPatient}>Export FHIR</Btn></div>
        </section>
        <div className="ac-tabs flex" role="tablist" aria-label="Patient record" style={{ margin: "8px 0 14px", gap: 18, borderBottom: `1px solid ${t.border}` }}>
          {TABS.map(([k, l]) => (
            <button type="button" role="tab" key={k} aria-selected={hostTab === k} onClick={() => setHostTab(k)} className="font-semibold whitespace-nowrap shrink-0" style={{ padding: "7px 0", fontSize: 14, color: hostTab === k ? t.accent : t.text2, borderBottom: `2px solid ${hostTab === k ? t.accent : "transparent"}`, transition: "color 180ms, border-color 180ms", outlineOffset: -2 }}>{l}</button>
          ))}
        </div>
        <div className="flex flex-col gap-4">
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
    <button type="button" onClick={onClick} className="ac-row flex items-center gap-2 text-left" style={{ padding: "5px 12px", minHeight: 32, border: 0, backgroundColor: t.panel, fontSize: 14, lineHeight: "20px" }}>
      <span className="shrink-0" style={{ width: 92, fontSize: 13, color: t.text2 }}>{label}</span><span className="flex-1 min-w-0 font-medium" style={{ color: t.text }}>{value}</span>
      <ChevronRight size={15} color={t.muted} aria-hidden="true" className="shrink-0" />
    </button>
  );
}

/* What a tap on a patient shows. Everything in it opens. */
function Glance({ p }) {
  const { t, s, requestId, openRecord, openHistory, openForm } = useApp();
  const of = (type) => recordsOf(s.records, p.id, type);
  const plan = coverageOf(s.records, p.id);
  const [test] = of("test");
  const [visit] = of("visit");
  const allergies = of("allergy");
  const go = (r, type) => () => (r ? openRecord(r.id) : openForm(type));
  return (
    <div className="ac-fade ac-glance">
      <Section title="Medications" add={<AddBtn type="med" />} empty="No medications on file.">{of("med").map((r) => <RecordRow key={r.id} r={r} on={!!requestId && s.cases[requestId].med === r.id} />)}</Section>
      {of("service").length > 0 && <div style={{ marginTop: 10 }}><Section title="Orders" add={<AddBtn type="service" />}>{of("service").map((r) => <RecordRow key={r.id} r={r} on={!!requestId && s.cases[requestId].med === r.id} />)}</Section></div>}
      <div className="ac-facts overflow-hidden" style={{ marginTop: 10, border: `1px solid ${t.border}`, borderRadius: 6, backgroundColor: t.border }}>
        <Fact label="Demographics" value={p.phone || "No phone on file"} onClick={go(p)} />
        <Fact label="Insurance" value={plan ? plan.name : "Add insurance"} onClick={go(plan, "coverage")} />
        <Fact label="Allergies" value={allergies.length ? allergies.map((a) => a.name).join(", ") : "None documented"} onClick={allergies.length === 1 ? go(allergies[0]) : () => openHistory("condition")} />
        <Fact label="Last result" value={test ? `${test.name} ${test.value}, ${niceDay(test.date)}` : "Add result"} onClick={go(test, "test")} />
        <Fact label="Last encounter" value={visit ? `${titleOf(visit)}, ${niceDay(visit.date)}` : "Add encounter"} onClick={go(visit, "visit")} />
        <Fact label="Problems" value={of("condition").filter((c) => c.status === "Active").map((c) => c.name)[0] || "Add problem"} onClick={() => openHistory("condition")} />
      </div>
      <div style={{ marginTop: 10 }}><Btn small kind="primary" onClick={() => openHistory("history")}>View patient history</Btn></div>
    </div>
  );
}

function PatientList() {
  const { t, s, now, term, work, setWork, owner, patientId, requestId, openPatient, closePatient, openRecord, openForm } = useApp();
  const own = ownedBy(s, owner);
  const box = useRef(null);
  const q = term.trim().toLowerCase();
  const at = now();
  const people = Object.values(s.records).filter((r) => r.type === "patient");
  const inGroup = (p, g) => (owner === "all" || requestsOf(own.cases, p.id).length > 0) && inLevel(own, p.id, at, g);
  /* The open patient stays listed after a step moves the request to another group. */
  /* Most pressing first. The order holds while a patient is open, so a row does not move away mid-task. */
  const order = useRef([]);
  if (!patientId || !order.current.length) {
    const place = Object.fromEntries(worklist(own, at).map((w, i) => [w.cs.id, i]));
    const rank = (p) => { const id = relevantRequest(own, p.id, at, work) || topRequest(own, p.id, at); return id ? place[id] : 999; };
    order.current = [...people].sort((a, b) => rank(a) - rank(b)).map((p) => p.id);
  }
  const spot = (p) => (order.current.includes(p.id) ? order.current.indexOf(p.id) : -1);
  const list = people.sort((a, b) => spot(a) - spot(b)).filter((r) => (r.id === patientId || q || inGroup(r, work)) && (!q || [r.name, r.mrn, r.reason, r.dob, niceDay(r.dob)].join(" ").toLowerCase().includes(q)));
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
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "14px 0 20px" }}>
        <div className="flex items-center gap-3" style={{ padding: "0 20px 8px" }}>
          <h1 className="font-bold" style={{ fontSize: 20, lineHeight: "26px", letterSpacing: "-.015em" }}>Patients</h1><span className="flex-1" style={{ fontSize: 14, color: t.text2 }}>{list.length}</span>
          <OwnerFilter /><Btn small onClick={() => openForm("patient")}>New patient</Btn>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show patients" style={{ padding: "0 20px 10px" }}>
          {WORK_FILTERS.map(([k, l, kind]) => <FilterChip key={k} mark={kind} on={work === k} onClick={() => setWork(k)}>{l} {people.filter((p) => inGroup(p, k)).length}</FilterChip>)}
        </div>
        <ul aria-label="Patients" style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {list.map((p) => {
            const open = p.id === patientId;
            const main = s.cases[open && requestId ? requestId : relevantRequest(own, p.id, at, work) || relevantRequest(own, p.id, at) || relevantRequest(s, p.id, at)];
            const [kind, label] = main ? requestStatus(s, main, at) : ["ok", "No open requests"];
            const more = main ? openRequests(own, p.id, at).filter((id) => id !== main.id).length : 0;
            const step = main && nextStep(s, main, at);
            const plan = main && step.level !== "done" && plannedFor(s, main, at);
            return (
              <li key={p.id} data-open={open || undefined} style={{ borderTop: `1px solid ${t.border}`, backgroundColor: open ? t.sub : undefined }}>
                <button type="button" aria-expanded={open} onClick={() => (open ? closePatient() : openPatient(p.id, main ? main.id : null))} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "7px 20px", outlineOffset: -2 }}>
                  <LevelBar kind={kind} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{p.name}</span>
                    <span className="block" style={{ fontSize: 14, lineHeight: "20px", color: t.text2 }}>{ageOn(p.dob, now())} {p.sex[0]}, DOB {niceDay(p.dob)}, <span className="whitespace-nowrap">{p.mrn}</span>{p.reason && <><br />{p.reason}</>}</span>
                  </span>
                  <span className="shrink-0 text-right" style={{ maxWidth: "46%" }}><Status kind={kind}>{label}</Status>{main && <span className="block" style={{ fontSize: 13, lineHeight: "18px", color: t.text2 }}>{orderOf(s.records, main).short}, {main.owner === ME ? "yours" : main.owner}<br />{step.text}{plan && <span className="block font-medium" style={{ color: t.text }}>{plan.text}</span>}{more > 0 && <span className="block font-medium" style={{ color: t.text }}>{more} more open request{more > 1 ? "s" : ""}</span>}</span>}</span>
                  <ChevronDown size={16} color={t.muted} aria-hidden="true" className="shrink-0" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
                </button>
                {open && <Glance p={p} />}
              </li>
            );
          })}
        </ul>
        {hits.length > 0 && <div style={{ padding: "20px 20px 0" }}><Section title={`Chart results (${hits.length})`}>{hits.slice(0, 12).map((r) => <Row key={r.id} title={r.type === "test" ? `${r.name} ${r.value}` : titleOf(r)} sub={`${TYPES[r.type].one}, ${s.records[r.pid].name}`} status={statusOf(r, s, at)} onClick={() => openRecord(r.id)} />)}</Section></div>}
        {!list.length && !hits.length && <p className="text-center" style={{ margin: 0, padding: "40px 16px", fontSize: 14, color: t.text2 }}>{q ? "No matches. Search by name, MRN, medication, result or problem." : "No patients here right now."}</p>}
      </div>
    </div>
  );
}

/* While a fax is compared with a requirement, the list is only names and colors. A name leaves the comparison and opens that patient. */
function ShortList() {
  const { t, s, now, patientId, openPatient } = useApp();
  const at = now();
  const place = worklist(s, at).map((w) => w.cs.patient);
  const rank = (p) => (place.includes(p.id) ? place.indexOf(p.id) : 999);
  const people = Object.values(s.records).filter((r) => r.type === "patient").sort((a, b) => rank(a) - rank(b));
  return (
    <div className="ac-scroll ac-fade flex-1">
      <h1 className="font-bold" style={{ padding: "12px 16px 8px", fontSize: 15, lineHeight: "20px" }}>Patients</h1>
      <ul aria-label="Patients" style={{ margin: 0, padding: 0, listStyle: "none" }}>{people.map((p) => {
        const top = s.cases[p.id === patientId ? relevantRequest(s, p.id, at) : topRequest(s, p.id, at)];
        const [kind, label] = top ? requestStatus(s, top, at) : ["ok", "No open requests"];
        const on = p.id === patientId;
        return (
          <li key={p.id} style={{ borderTop: `1px solid ${t.border}`, backgroundColor: on ? t.sub : undefined }}>
            <button type="button" aria-current={on ? "true" : undefined} onClick={() => openPatient(p.id)} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "7px 16px 7px 20px", outlineOffset: -2 }}>
              <LevelBar kind={kind} />
              <span className="min-w-0" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}><span className={`block truncate ${on ? "font-semibold" : "font-medium"}`}>{p.name}</span><span className="block truncate" style={{ fontSize: 13, lineHeight: "18px", color: t.text2 }}>{label}</span></span>
            </button>
          </li>
        );
      })}</ul>
    </div>
  );
}

export default function PatientPanel() {
  const { comparing,  t, s, pc, record, setRecord, term, setTerm, pages, back } = useApp();
  const page = !term.trim() && pages[pages.length - 1];
  const live = page && (page.form || (s.records[page.id] && !s.records[page.id].removed));
  const reading = pc && record && !term.trim();
  return (
    <main aria-label="Patients" className="h-full flex flex-col" style={{ color: t.text, backgroundColor: t.panel }}>
      <div className="shrink-0 flex items-center gap-2" style={{ height: 44, padding: "0 20px", borderBottom: `1px solid ${t.border}` }}>
        {(live || reading) && <Btn onClick={live ? back : () => setRecord(false)} style={{ height: 32 }}>{live ? "Back" : "All patients"}</Btn>}
        <div className="flex-1 min-w-0"><SearchBox id="patient-search" label="Search patients, medications, results" value={term} onChange={setTerm} /></div>
      </div>
      {live ? (page.form ? <RecordForm key={pages.length} page={page} /> : <RecordPage key={`${pages.length}${page.id}`} id={page.id} />) : reading && !comparing ? <Record /> : comparing && !term.trim() ? <ShortList /> : <PatientList />}
    </main>
  );
}
