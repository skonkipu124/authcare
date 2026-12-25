import { ts, daysOld, isoDay, niceDay } from "../lib/time.js";
import { LAB_LIMIT, CORR_MAYA, PRESCRIBER, F, QUEUE, REPLIES } from "../data/fixtures.js";
import { PATIENTS } from "../data/patients.js";
import { MAIN, REQUESTS, docEv, newRequest } from "../data/requests.js";
import { TYPES, problems, recordId, recordsOf, requestFor, seedRecords } from "../lib/records.js";

const SIGNATURE_NEEDED = "NEEDS_CLINICAL_ATTESTATION";
const SIGNATURE = { id: "c4", title: "Prescriber's reason and signature", rule: "Only the prescriber can decide this. It is never filled in automatically.", ev: [] };
/* Who did each step, and how the activity log words it. */
const STEP_LOG = {
  DRAFT: ["System OCR", "Prior authorization started"], MISSING_DOCS: ["FHIR Adapter", "Insurer's requirements checked"], READY_TO_SUBMIT: ["Prescriber", "Reason signed"],
  SUBMITTED: ["Tech", "Submitted to insurer"], PENDING_PAYER: ["FHIR Adapter", "Insurer received it"], APPROVED: ["FHIR Adapter", "Insurer's decision received"],
  DENIED: ["FHIR Adapter", "Insurer's decision received"], APPEAL: ["Tech", "Appeal started"],
};

/* The newest record that fits a requirement, and why it falls short if it does. */
function prove(records, req, link, now) {
  const key = (link.key || "").toLowerCase();
  const fits = (r) => {
    if (link.of === "med") return r.id === records[req.med].reason;
    if (link.latest !== undefined) return r.name.toLowerCase().includes(link.latest);
    return (link.type === "condition" ? r.code : link.type === "visit" ? r.date : r.name).toLowerCase() === key;
  };
  const rec = recordsOf(records, req.patient, link.type).find((r) => fits(r) && !["Resolved", "Ended"].includes(r.status));
  if (!rec) return { rec: null, ok: false };
  const age = rec.date ? daysOld(rec.date, now) : 0;
  if (link.maxAge && age > link.maxAge) return { rec, ok: false, old: age };
  const n = parseFloat(rec.value);
  if (link.min !== undefined && !(n >= link.min)) return { rec, ok: false, off: true };
  if (link.is && !rec.value.toLowerCase().includes(link.is)) return { rec, ok: false, off: true };
  return { rec, ok: true };
}

function check(records, req, c, now) {
  const { rec, ok, old, off } = prove(records, req, c.link, now);
  const label = rec && (c.link.label || (rec.type === "test" ? `${rec.name} ${rec.value}, ${niceDay(rec.date)}` : rec.type === "visit" ? `${rec.name}, ${niceDay(rec.date)}` : rec.name));
  const why = ok ? null : old ? `The newest result is ${old} days old. The insurer accepts ${c.link.maxAge} days or fewer.` : off ? `The newest result is ${rec.value}, which does not meet the rule: ${c.rule}.` : c.gap || "The record that proved this is no longer active. Add or restore it.";
  return { ...c, status: ok ? "AUTO_FILLED" : "MISSING_DOC", why, old: old || null, rec: rec ? rec.id : null, ev: rec ? [{ type: "rec", id: rec.id, label }] : [] };
}

function openRequest(r, records) {
  const history = r.steps.map(([step, at]) => [step, ts(at)]);
  const [fsm, last] = history[history.length - 1];
  const signedAt = (history.find(([step]) => step === "READY_TO_SUBMIT") || [])[1];
  const req = { ...r, med: recordId("med", r.patient, r.order.brief) };
  delete req.order;
  delete req.steps;
  return {
    ...req, fsm, history, denied: fsm === "DENIED" || fsm === "APPEAL" ? r.denial : null, docs: {},
    attestation: r.signed ? { rationale: r.signed, note: "", at: signedAt } : null,
    criteria: [
      ...r.needs.map((n, i) => check(records, req, { ...n, id: `c${i + 1}` }, last)),
      { ...SIGNATURE, status: r.signed ? "ATTESTED" : SIGNATURE_NEEDED },
    ],
  };
}

export function initialState() {
  const requests = Object.values(REQUESTS);
  const records = seedRecords(PATIENTS, REQUESTS);
  const log = requests.flatMap((r) => r.steps.map(([to, at], i) => ({ at: ts(at), role: STEP_LOG[to][0], action: STEP_LOG[to][1], entity: r.id, from: i ? r.steps[i - 1][0] : "—", to })));
  const fax = (at, role, action, entity, from, to) => ({ at: ts(at), role, action, entity, from, to });
  return {
    queue: QUEUE,
    records,
    cases: Object.fromEntries(requests.map((r) => [r.id, openRequest(r, records)])),
    audit: [
      ...log,
      fax("2026-12-07T15:41", "Tech", "Fax sent", "FAX-104", "QUEUED", "DELIVERED"),
      fax("2026-12-07T16:12", "Tech", "Fax sent", "FAX-108", "QUEUED", "DELIVERED"),
      fax("2026-12-08T07:52", "System OCR", "Reply matched to the request", "FAX-105", "NEW", "ATTACHED_TO_PA"),
    ].sort((a, b) => a.at - b.at).map((e, i) => ({ ...e, seq: i + 1 })),
  };
}

/* PA finite state machine + reducer */
const FSM = {
  DRAFT: ["MISSING_DOCS"], MISSING_DOCS: ["READY_TO_SUBMIT"], READY_TO_SUBMIT: ["SUBMITTED", "MISSING_DOCS"], SUBMITTED: ["PENDING_PAYER"],
  PENDING_PAYER: ["APPROVED", "DENIED"], DENIED: ["APPEAL"], APPROVED: [], APPEAL: ["APPROVED"],
};
export const isDone = (c) => c.status === "AUTO_FILLED" || c.status === "ATTESTED";
const packetOpen = (cs) => cs.fsm === "DRAFT" || cs.fsm === "MISSING_DOCS" || cs.fsm === "READY_TO_SUBMIT";
export const fieldOf = (item, k) => (item.fields.find((f) => f.k === k) || {}).v || "";
export const isHuman = (role) => role === "Tech" || role === "Prescriber";

const log = (s, at, role, action, entity, from, to) => ({ ...s, audit: [...s.audit, { seq: s.audit.length + 1, at, role, action, entity, from, to }] });
const patchItem = (s, id, patch) => ({ ...s, queue: s.queue.map((q) => (q.id === id ? { ...q, ...patch } : q)) });
const patchCase = (s, id, patch) => ({ ...s, cases: { ...s.cases, [id]: { ...s.cases[id], ...patch } } });

function transition(s, caseId, to, role, action, at) {
  const cs = s.cases[caseId];
  if (!FSM[cs.fsm].includes(to)) return s;
  const next = patchCase(s, caseId, { fsm: to, history: [...cs.history, [to, at]] });
  return log(next, at, role, action, caseId, cs.fsm, to);
}

/* A request that has not been sent yet follows the patient's records: new proof completes it, and lost proof reopens it. */
function syncRequests(s, pid, at) {
  return Object.values(s.cases).filter((cs) => cs.patient === pid && packetOpen(cs)).reduce((acc, cs) => {
    const criteria = cs.criteria.map((c) => {
      if (!c.link) return c;
      const next = check(acc.records, cs, c, at);
      return { ...next, ev: [...next.ev, ...(next.status === "AUTO_FILLED" ? cs.docs[c.id] || [] : [])] };
    });
    let n = patchCase(acc, cs.id, { criteria });
    criteria.forEach((c, i) => {
      const was = cs.criteria[i].status;
      if (c.status !== was) n = log(n, at, "FHIR Adapter", `${c.status === "AUTO_FILLED" ? "Requirement met" : "Requirement needs attention"}: ${c.title}`, cs.id, was, c.status);
    });
    if (cs.fsm === "READY_TO_SUBMIT" && !criteria.slice(0, 3).every(isDone)) {
      n = patchCase(n, cs.id, { attestation: null, criteria: criteria.map((c) => (c.id === "c4" ? { ...c, status: SIGNATURE_NEEDED } : c)) });
      n = transition(n, cs.id, "MISSING_DOCS", "FHIR Adapter", "Proof changed, so the request needs a new signature", at);
    }
    return n;
  }, s);
}

/* Saves one record, notes what changed and lets requests catch up. */
function putRecord(s, rec, role, action, at, to = "SAVED") {
  const n = log({ ...s, records: { ...s.records, [rec.id]: rec } }, at, role, action, rec.id, s.records[rec.id] ? "ON FILE" : "—", to);
  return syncRequests(n, rec.pid, at);
}

/* Why an item cannot be bound to its request, or null when it can. */
export function bindBlocker(s, item, now) {
  if (!item.binds) return "This item is not needed for the prior authorization";
  const cs = s.cases[item.request || MAIN];
  if (!packetOpen(cs)) return "This request was already submitted";
  if (item.status === "ATTACHED_TO_PA") return "Already added";
  if (item.hitl && !item.verified) return "Check this fax and mark it verified first";
  const p = s.records[cs.patient];
  if (fieldOf(item, "patientName").trim().toLowerCase() !== p.name.trim().toLowerCase()) return "Patient name does not match this patient";
  const dob = item.fields.find((f) => f.k === "dob");
  if (dob && dob.v.trim() !== p.dob) return "Date of birth does not match this patient";
  if (item.binds.some((b) => b.crit === "c3")) {
    const age = daysOld(fieldOf(item, "collected"), now);
    if (age === null) return "Collected date must be YYYY-MM-DD";
    if (item.request) return null;
    if (age < 0 || age > LAB_LIMIT) return `Lab must be dated within the last ${LAB_LIMIT} days`;
    if (!/^\d+(\.\d+)?\s*%?$/.test(fieldOf(item, "value").trim())) return "HbA1c value must be a number";
  }
  return null;
}

/* The chart record a clinic reply contains. */
function recordFromFax(item, pid) {
  const day = fieldOf(item, "collected");
  if (item.request) {
    const name = fieldOf(item, "drugName");
    return { id: recordId("med", pid, name), type: "med", pid, name, fullName: "", sig: fieldOf(item, "sig"), qty: "Past use", reason: "", written: day, status: "Stopped", fills: [], ndc: "", rxnorm: "", fax: item.id };
  }
  const value = `${fieldOf(item, "value").replace("%", "").trim()}%`;
  return { id: recordId("test", pid, `HbA1c ${day}`), type: "test", pid, name: "HbA1c", value, date: day, flag: parseFloat(value) > 5.6 ? "Out of range" : "In range", source: "Clinic fax", fax: item.id };
}

/* The patient and the plan are the base of the record, and a requested medication belongs to its request. */
export function removalBlocker(s, rec) {
  if (rec.type === "patient" || rec.type === "coverage") return "This can be edited but not removed";
  return rec.type === "med" && requestFor(s.cases, rec.id) ? "This medication has a prior authorization. Stop it instead of removing it" : null;
}
export function refillBlocker(s, med, now) {
  const cs = requestFor(s.cases, med.id);
  if (med.removed || med.status !== "Active") return "This medication is stopped";
  if (cs && cs.fsm !== "APPROVED" && !med.fills.length) return "The insurer has to approve it before the first fill";
  return med.fills.length && med.fills[0][0] === isoDay(now) ? "Already refilled today" : null;
}

export function reducer(s, a) {
  const at = a.at;
  const item = a.id ? s.queue.find((q) => q.id === a.id) : null;
  switch (a.type) {
    case "CLAIM": {
      const mine = !item.mine;
      return log(patchItem(s, a.id, { mine }), at, "Tech", mine ? "Assigned to you" : "Unassigned", a.id, mine ? "UNCLAIMED" : "CLAIMED", mine ? "CLAIMED" : "UNCLAIMED");
    }
    case "EDIT":
      return patchItem(s, a.id, { fields: item.fields.map((f) => (f.k === a.k ? { ...f, v: a.v, edited: true } : f)) });
    case "VERIFY": {
      if (item.verified || item.fields.some((f) => f.v.includes("?") || !f.v.trim())) return s;
      const edits = item.fields.filter((f) => f.edited).length;
      const who = fieldOf(item, "patientName") || item.who;
      return log(patchItem(s, a.id, { verified: true, who, status: item.status === "NEW" ? "IN_PROGRESS" : item.status }), at, "Tech", edits ? `Fax checked, ${edits} field${edits > 1 ? "s" : ""} corrected` : "Fax checked", a.id, "UNVERIFIED", "VERIFIED");
    }
    case "RESOLVE":
      return item.status === "RESOLVED" ? s : log(patchItem(s, a.id, { status: "RESOLVED" }), at, "Tech", "Marked done", a.id, item.status, "RESOLVED");
    case "SPLIT": {
      if (!item || !item.splittable) return s;
      const child = (n, title, cat, fields) => ({
        ...item, id: `${item.id}-${"AB"[n]}`, title, cat, splittable: false, parent: item.id, pages: [item.pages[n]],
        fields: item.fields.filter((f) => fields.includes(f.k)).concat(n ? [F("drugName", "Metformin HCl 1000 mg")] : []),
        binds: [{ ...item.binds[n], page: 1, label: item.binds[n].label.replace("page 2", "page 1") }],
      });
      const kids = [
        child(0, "Order sheet", "FAX_RX", ["patientName", "dob", "drugName", "ndc"]),
        child(1, "Medication and lab history", "PA_CORRESPONDENCE", ["patientName", "dob", "4548-4 / HbA1c"]),
      ];
      const remap = (e) => (e.type === "doc" && e.id === item.id ? { ...e, id: kids[e.page - 1].id, page: 1, label: e.label.replace("page 2", "page 1") } : e);
      const cs = s.cases[MAIN];
      let n = { ...s, queue: s.queue.flatMap((q) => (q.id === item.id ? kids : [q])) };
      n = patchCase(n, MAIN, { criteria: cs.criteria.map((c) => ({ ...c, ev: c.ev.map(remap) })), docs: Object.fromEntries(Object.entries(cs.docs).map(([k, l]) => [k, l.map(remap)])) });
      return log(n, at, "Tech", "Split into 2 documents", item.id, "1 × 2-page bundle", kids.map((k) => k.id).join(" + "));
    }
    case "REQUEST_LAB": {
      if (s.queue.some((q) => q.id === "OUT-201")) return s;
      const out = {
        id: "OUT-201", dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at, who: "Maya Alvarez",
        title: "Request for a new HbA1c test", corr: CORR_MAYA, disposition: "QUEUED", mine: true, canReply: true,
        pages: [{ title: "Targeted Lab Request", from: "AuthCare Intake", rows: [["To", "Dr. Okafor"], ["Fax", PRESCRIBER.fax], ["Patient", "Maya Alvarez"], ["Need", "HbA1c within 90 days", true], ["LOINC", "4548-4"], ["Ref", CORR_MAYA]], body: 3 }],
        fields: [F("patientName", "Maya Alvarez"), F("requested", "HbA1c within 90 days"), F("loinc", "4548-4"), F("correlationId", CORR_MAYA)],
      };
      return log({ ...s, queue: [out, ...s.queue] }, at, "Tech", "Lab test requested", "OUT-201", "—", "QUEUED");
    }
    case "DISPOSITION":
      return log(patchItem(s, a.id, { disposition: a.to }), at, "FHIR Adapter", "Fax status updated", a.id, item.disposition, a.to);
    case "REPLY": {
      const reply = item && REPLIES[a.id];
      if (!reply || s.queue.some((q) => q.id === reply.item.id)) return s;
      const n = patchItem(s, a.id, { status: "RESOLVED" });
      return log({ ...n, queue: [{ ...reply.item, at }, ...n.queue] }, at, "System OCR", "Clinic reply matched to the request", reply.item.id, "—", "NEW");
    }
    case "BIND": {
      if (!item || bindBlocker(s, item, at)) return s;
      const cid = item.request || MAIN;
      const cs = s.cases[cid];
      const docs = { ...cs.docs };
      item.binds.forEach((b) => { docs[b.crit] = [...(docs[b.crit] || []), docEv(b.label || "Clinic fax", item.id, b.page)]; });
      let n = patchCase(patchItem(s, a.id, { status: "ATTACHED_TO_PA" }), cid, { docs });
      n = log(n, at, "Tech", `Added to ${item.binds.length === 1 ? "1 requirement" : `${item.binds.length} requirements`}`, a.id, item.status, "ATTACHED_TO_PA");
      if (!item.binds.some((b) => b.crit === "c3")) return syncRequests(n, cs.patient, at);
      const rec = recordFromFax(item, cs.patient);
      return putRecord(n, rec, "Tech", `${TYPES[rec.type].one} filed from a fax`, at);
    }
    case "SAVE": {
      const rec = a.record;
      const old = s.records[rec.id];
      if (Object.keys(problems(rec.type, rec, at)).length) return s;
      const { one, fields } = TYPES[rec.type];
      const changed = old && fields.filter((f) => (old[f.k] || "") !== (rec[f.k] || "")).map((f) => f.label.toLowerCase());
      if (old && !changed.length) return s;
      const next = rec.type === "med" ? { fills: [], ndc: "", rxnorm: "", fullName: "", ...rec, ...(old && old.name !== rec.name && { fullName: "", ndc: "", rxnorm: "" }) } : rec;
      return putRecord(s, next, "Tech", old ? `${one} updated: ${changed.join(", ")}` : `${one} added`, at);
    }
    case "REMOVE": case "RESTORE": {
      const old = s.records[a.id];
      const removed = a.type === "REMOVE";
      if (!old || !!old.removed === removed || removalBlocker(s, old)) return s;
      return putRecord(s, { ...old, removed }, "Tech", `${TYPES[old.type].one} ${removed ? "removed" : "restored"}`, at, removed ? "REMOVED" : "RESTORED");
    }
    case "UNDO": {
      const old = a.record;
      return s.records[old.id] === old ? s : putRecord(s, old, "Tech", "Last change undone", at);
    }
    case "REFILL": {
      const med = s.records[a.id];
      if (!med || refillBlocker(s, med, at)) return s;
      const days = Number((/\/\s*(\d+)\s*day/.exec(med.qty) || [])[1]) || 30;
      return putRecord(s, { ...med, fills: [[isoDay(at), days], ...med.fills] }, "Tech", `Refill recorded, ${days} days`, at, "REFILLED");
    }
    case "START_PA": {
      const med = s.records[a.id];
      if (!med || med.type !== "med" || med.removed || med.status !== "Active" || requestFor(s.cases, med.id)) return s;
      const count = Object.values(s.cases).filter((c) => c.accessKey.startsWith("CMM-DEMO-N")).length + 1;
      const id = `pa-${med.id}`;
      const { needs, ...req } = newRequest({ id, pid: med.pid, med, n: count });
      const cs = {
        ...req, fsm: "DRAFT", history: [["DRAFT", at]], denied: null, docs: {}, attestation: null,
        criteria: [...needs.map((n, i) => check(s.records, req, { ...n, id: `c${i + 1}` }, at)), { ...SIGNATURE, status: SIGNATURE_NEEDED }],
      };
      const n = log({ ...s, cases: { ...s.cases, [id]: cs } }, at, "Tech", "Prior authorization started", id, "—", "DRAFT");
      return transition(n, id, "MISSING_DOCS", "FHIR Adapter", `${cs.criteria.filter(isDone).length} of 4 requirements met from the record`, at);
    }
    case "SEND_FAX":
      return log({ ...s, queue: [{
        id: a.id, dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at, who: a.patient || a.to, title: a.subject, disposition: "SENDING", mine: true,
        pages: [{ title: "Fax message", from: "AuthCare Intake", rows: [["To", a.to], ["Fax", a.number], ...(a.patient ? [["Patient", a.patient]] : []), ["Subject", a.subject, true]], text: a.message }],
        fields: [F("requested", a.subject), F("message", a.message)],
      }, ...s.queue] }, at, "Tech", "Fax sent", a.id, "—", "SENDING");
    case "ATTEST": {
      const cs = s.cases[a.caseId];
      if (cs.fsm !== "MISSING_DOCS" || !cs.criteria.slice(0, 3).every(isDone) || !a.rationale) return s;
      let n = patchCase(s, a.caseId, {
        attestation: { rationale: a.rationale, note: a.note, at },
        criteria: cs.criteria.map((c) => (c.id === "c4" ? { ...c, status: "ATTESTED" } : c)),
      });
      n = log(n, at, "Prescriber", `Signed: ${a.rationale}`, a.caseId, "NEEDS_CLINICAL_ATTESTATION", "ATTESTED");
      return transition(n, a.caseId, "READY_TO_SUBMIT", "FHIR Adapter", "All 4 requirements met", at);
    }
    case "MOVE": {
      const n = transition(s, a.caseId, a.to, a.role, a.action, at);
      return n !== s && a.to === "DENIED" ? patchCase(n, a.caseId, { denied: s.cases[a.caseId].denial || "The insurer wants more detail" }) : n;
    }
    default:
      return s;
  }
}
