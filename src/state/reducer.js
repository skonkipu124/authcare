import { ts, daysOld, isoDay, niceDay } from "../lib/time.js";
import { LAB_LIMIT, CORR_MAYA, LAB, ME, PHARMACY, SENDER, STAFF, F, QUEUE, REPLIES } from "../data/fixtures.js";
import { PATIENTS } from "../data/patients.js";
import { MAIN, REQUESTS, TERM, docEv, newRequest, renewalQuestion } from "../data/requests.js";
import { TYPES, canRequest, matching, orderOf, problems, recordId, recordsOf, requestFor, seedRecords, titleOf } from "../lib/records.js";
import { draftAppeal, isRejected, providerOf } from "../lib/appeal.js";
import { appealBy, authOf, followUps, needsReminder } from "../lib/worklist.js";

const SIGNATURE_NEEDED = "NEEDS_CLINICAL_ATTESTATION";
const SIGNATURE = { id: "c4", title: "Provider attestation", rule: "Completed by the ordering provider only. Never auto-filled.", ev: [] };
/* Who did each step, and how the audit log words it. */
const STEP_LOG = {
  DRAFT: ["System OCR", "Prior authorization started"], MISSING_DOCS: ["FHIR Adapter", "Payer criteria checked"], READY_TO_SUBMIT: ["Prescriber", "Attestation signed"],
  SUBMITTED: ["Tech", "Submitted to payer"], PENDING_PAYER: ["FHIR Adapter", "Received by payer"], APPROVED: ["FHIR Adapter", "Payer determination received"],
  DENIED: ["FHIR Adapter", "Payer determination received"], APPEAL: ["Tech", "Appeal sent to payer"],
};

/* What a request holds before anything has happened to it. `rejected` is the requirement a denial points to, `calls` are the notes of
   calls to the payer, and `final` marks a denial that was upheld on appeal. */
const OPEN = { denied: null, rejected: null, appeal: null, final: false, docs: {}, attestation: null, authNo: null, p2p: null, priority: "standard", told: {}, toSign: null, reminded: null, returned: null, calls: [] };

/* What a denial does to a request: it points to one requirement, or adds the one the payer now asks for. */
function deny(records, cs, at) {
  const criteria = cs.criteria.filter((c) => !c.added);
  return { denied: cs.denial, rejected: cs.adds ? "c5" : cs.rejects, criteria: cs.adds ? [...criteria, { ...check(records, cs, { ...cs.adds, id: "c5" }, at), added: true }] : criteria };
}

/* The newest record that fits a requirement, and why it falls short if it does. */
function prove(records, req, link, now) {
  const rec = matching(records, req, link);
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
  const why = ok ? null : old ? `Most recent result is ${old} days old. Payer limit: ${c.link.maxAge} days.` : off ? `Most recent result is ${rec.value}. Payer criterion: ${c.rule}.` : c.gap || "The supporting record is no longer active. Add or restore it.";
  return { ...c, status: ok ? "AUTO_FILLED" : "MISSING_DOC", why, old: old || null, rec: rec ? rec.id : null, ev: rec ? [{ type: "rec", id: rec.id, label }] : [] };
}

function openRequest(r, records) {
  const history = r.steps.map(([step, at]) => [step, ts(at)]);
  const [fsm, last] = history[history.length - 1];
  const signedAt = (history.find(([step]) => step === "READY_TO_SUBMIT") || [])[1];
  const service = !!r.order.cpt;
  const type = service ? "service" : "med";
  const req = { term: TERM[type], ...r, service, med: recordId(type, r.patient, r.order.brief) };
  const approvedAt = (history.find(([step]) => step === "APPROVED") || [])[1];
  delete req.order;
  delete req.steps;
  const cs = {
    ...req, ...OPEN, fsm, priority: r.priority || "standard", owner: STAFF[r.owner || 0], toSign: r.toSign ? ts(r.toSign) : null, history, authNo: approvedAt ? r.ref : null,
    told: approvedAt ? { [service ? "scheduling" : "pharmacy"]: approvedAt, patient: approvedAt } : {},
    attestation: r.signed ? { rationale: r.signed, note: "", at: signedAt } : null,
    criteria: [
      ...r.needs.map((n, i) => check(records, req, { ...n, id: `c${i + 1}` }, last)),
      { ...SIGNATURE, status: r.signed ? "ATTESTED" : SIGNATURE_NEEDED },
    ],
  };
  if (!["DENIED", "APPEAL"].includes(fsm)) return cs;
  const denied = { ...cs, ...deny(records, cs, last) };
  return fsm === "APPEAL" ? { ...denied, appeal: { ...draftAppeal(records, denied), signed: last, sentAt: last } } : denied;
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
  PENDING_PAYER: ["APPROVED", "DENIED"], DENIED: ["APPEAL", "APPROVED"], APPROVED: ["DRAFT"], APPEAL: ["APPROVED", "DENIED"],
};
export const isDone = (c) => c.status === "AUTO_FILLED" || c.status === "ATTESTED";
/* Requirements that count as met. A payer's rejection takes one away. */
export const metCount = (cs) => cs.criteria.filter((c) => isDone(c) && !isRejected(cs, c)).length;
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

const outFax = (id, at, who, title, rows, extra) => ({
  id, dir: "OUTBOUND", channel: "FAX", cat: "NOTICE", status: "RESOLVED", conf: null, at, who, title, disposition: "DELIVERED", mine: true, noReply: true,
  pages: [{ title, from: SENDER, rows }], fields: [F("patientName", who), F("requested", title)], ...extra,
});
const nextId = (s, prefix) => `${prefix}-${401 + s.queue.filter((q) => q.id.startsWith(`${prefix}-4`)).length}`;
const addFax = (s, fax) => ({ ...s, queue: [fax, ...s.queue] });

/* The payer's letter is filed to the request, and a question the payer had is closed. */
function fileDecision(s, caseId, at) {
  const cs = s.cases[caseId];
  const ok = cs.fsm === "APPROVED";
  const who = s.records[cs.patient].name;
  const drug = orderOf(s.records, cs).brief;
  const plan = recordsOf(s.records, cs.patient, "coverage")[0];
  const auth = ok && authOf(cs, at);
  const rows = [["Member", who], ["Request", drug], ["Decision", ok ? "APPROVED" : "DENIED", true],
    ...(ok ? [["Auth no.", auth.number], ["Valid", `${auth.from} to ${auth.to}`]] : cs.final ? [["Reason", `Appeal upheld the denial: ${cs.denied}`], ["Next option", "Independent external review"]] : [["Criterion", cs.criteria.find((c) => c.id === cs.rejected).title], ["Reason", cs.denied], ["Appeal by", appealBy(s, cs)]])];
  const id = nextId(s, "DET");
  const letter = {
    id, dir: "INBOUND", channel: "FAX", cat: "DETERMINATION", status: "ATTACHED_TO_PA", conf: 0.98, at, who, request: caseId, title: `${ok ? "Approval" : "Denial"} letter: ${cs.short}`,
    pages: [{ title: "Notice of Determination", from: plan ? plan.name : "Payer", rows, body: 2 }], fields: [F("patientName", who), F("drugName", drug), F("decision", ok ? "Approved" : "Denied"), ...(ok ? [F("authNo", auth.number)] : [F("reason", cs.denied)])],
  };
  const n = { ...s, queue: [letter, ...s.queue.map((q) => (q.asks === caseId ? { ...q, status: "RESOLVED" } : q))] };
  return log(n, at, "System OCR", "Determination letter filed to the request", id, "NEW", "ATTACHED_TO_PA");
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
      if (c.status !== was) n = log(n, at, "FHIR Adapter", `${c.status === "AUTO_FILLED" ? "Criterion met" : "Criterion no longer met"}: ${c.title}`, cs.id, was, c.status);
    });
    if (cs.toSign && !criteria.slice(0, 3).every(isDone)) n = log(patchCase(n, cs.id, { toSign: null }), at, "FHIR Adapter", "Withdrawn from the provider, a criterion is no longer met", cs.id, "SENT FOR SIGNATURE", "MISSING_DOCS");
    if (cs.fsm === "READY_TO_SUBMIT" && !criteria.slice(0, 3).every(isDone)) {
      n = patchCase(n, cs.id, { attestation: null, criteria: criteria.map((c) => (c.id === "c4" ? { ...c, status: SIGNATURE_NEEDED } : c)) });
      n = transition(n, cs.id, "MISSING_DOCS", "FHIR Adapter", "Supporting record changed, new attestation needed", at);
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
  if (!item.binds) return "Not needed for the prior authorization";
  const cs = s.cases[item.request || MAIN];
  if (!packetOpen(cs)) return "This request was already submitted";
  if (item.status === "ATTACHED_TO_PA") return "Already attached";
  if (item.hitl && !item.verified) return "Low OCR confidence. Mark this fax verified first";
  const p = s.records[cs.patient];
  if (fieldOf(item, "patientName").trim().toLowerCase() !== p.name.trim().toLowerCase()) return "Patient name does not match this patient";
  const dob = item.fields.find((f) => f.k === "dob");
  if (dob && dob.v.trim() !== p.dob) return "Date of birth does not match this patient";
  if (item.binds.some((b) => b.crit === "c3")) {
    const age = daysOld(fieldOf(item, "collected"), now);
    if (age === null) return "Collection date must be YYYY-MM-DD";
    if (item.request) return null;
    if (age < 0 || age > LAB_LIMIT) return `Lab must be dated within the last ${LAB_LIMIT} days`;
    if (!/^\d+(\.\d+)?\s*%?$/.test(fieldOf(item, "value").trim())) return "HbA1c value must be a number";
  }
  return null;
}

/* The chart record a faxed reply contains. */
function recordFromFax(item, pid) {
  const day = fieldOf(item, "collected");
  if (item.request) {
    const name = fieldOf(item, "drugName");
    return { id: recordId("med", pid, name), type: "med", pid, name, fullName: "", sig: fieldOf(item, "sig"), qty: "Historical", reason: "", written: day, status: "Discontinued", fills: [], ndc: "", rxnorm: "", fax: item.id };
  }
  const value = `${fieldOf(item, "value").replace("%", "").trim()}%`;
  return { id: recordId("test", pid, `HbA1c ${day}`), type: "test", pid, name: "HbA1c", value, date: day, flag: parseFloat(value) > 5.6 ? "Abnormal" : "Normal", source: "Outside lab, by fax", fax: item.id };
}

/* The patient and the plan are the base of the record, and a requested medication belongs to its request. */
export function removalBlocker(s, rec) {
  if (rec.type === "patient" || rec.type === "coverage") return "This record can be edited but not removed";
  return canRequest(rec) && requestFor(s.cases, rec.id) ? "This order has a prior authorization. Change its status instead" : null;
}
/* A refill goes to the pharmacy. What the pharmacy dispensed is in `fills`. */
export function refillBlocker(s, med, now) {
  const cs = requestFor(s.cases, med.id);
  if (med.removed || med.status !== "Active") return "This medication is discontinued";
  if (cs && !authOf(cs, now) && !med.fills.length) return "Prior authorization must be approved before the first fill";
  return (med.sent || []).includes(isoDay(now)) ? "Already sent to the pharmacy today" : null;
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
      return log(patchItem(s, a.id, { verified: true, who, status: item.status === "NEW" ? "IN_PROGRESS" : item.status }), at, "Tech", edits ? `Fax verified, ${edits} field${edits > 1 ? "s" : ""} corrected` : "Fax verified", a.id, "UNVERIFIED", "VERIFIED");
    }
    case "RESOLVE":
      return item.status === "RESOLVED" ? s : log(patchItem(s, a.id, { status: "RESOLVED" }), at, "Tech", "Marked complete", a.id, item.status, "RESOLVED");
    case "SPLIT": {
      if (!item || !item.splittable) return s;
      const child = (n, title, cat, fields) => ({
        ...item, id: `${item.id}-${"AB"[n]}`, title, cat, splittable: false, parent: item.id, pages: [item.pages[n]],
        fields: item.fields.filter((f) => fields.includes(f.k)).concat(n ? [F("drugName", "Metformin HCl 1000 mg")] : []),
        binds: [{ ...item.binds[n], page: 1, label: item.binds[n].label.replace("page 2", "page 1") }],
      });
      const kids = [
        child(0, "Outside problem list", "MEDICAL_RECORDS", ["patientName", "dob", "diagnosis"]),
        child(1, "Medication and lab history", "MEDICAL_RECORDS", ["patientName", "dob", "4548-4 / HbA1c"]),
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
        title: "HbA1c request", corr: CORR_MAYA, disposition: "QUEUED", mine: true, canReply: true,
        pages: [{ title: "Targeted Lab Request", from: SENDER, rows: [["To", LAB.name], ["Fax", LAB.fax], ["Patient", "Maya Alvarez"], ["Need", "HbA1c within 90 days", true], ["LOINC", "4548-4"], ["Ref", CORR_MAYA]], body: 3 }],
        fields: [F("patientName", "Maya Alvarez"), F("requested", "HbA1c within 90 days"), F("loinc", "4548-4"), F("correlationId", CORR_MAYA)],
      };
      return log({ ...s, queue: [out, ...s.queue] }, at, "Tech", "HbA1c requested from outside lab", "OUT-201", "—", "QUEUED");
    }
    case "DISPOSITION":
      return log(patchItem(s, a.id, { disposition: a.to }), at, "FHIR Adapter", "Fax status updated", a.id, item.disposition, a.to);
    case "REPLY": {
      const reply = item && REPLIES[a.id];
      if (!reply || s.queue.some((q) => q.id === reply.item.id)) return s;
      const n = patchItem(s, a.id, { status: "RESOLVED" });
      return log({ ...n, queue: [{ ...reply.item, at }, ...n.queue] }, at, "System OCR", "Reply matched to the request", reply.item.id, "—", "NEW");
    }
    case "BIND": {
      if (!item || bindBlocker(s, item, at)) return s;
      const cid = item.request || MAIN;
      const cs = s.cases[cid];
      const docs = { ...cs.docs };
      item.binds.forEach((b) => { docs[b.crit] = [...(docs[b.crit] || []), docEv(b.label || "Faxed reply", item.id, b.page)]; });
      let n = patchCase(patchItem(s, a.id, { status: "ATTACHED_TO_PA" }), cid, { docs });
      n = log(n, at, "Tech", `Attached to ${item.binds.length === 1 ? "1 criterion" : `${item.binds.length} criteria`}`, a.id, item.status, "ATTACHED_TO_PA");
      if (!item.binds.some((b) => b.crit === "c3")) return syncRequests(n, cs.patient, at);
      const rec = recordFromFax(item, cs.patient);
      return putRecord(n, rec, "Tech", `${TYPES[rec.type].one} filed to chart from fax`, at);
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
      const to = s.records[med.pid].pharmacy || PHARMACY;
      return putRecord(s, { ...med, sent: [isoDay(at), ...(med.sent || [])] }, "Tech", `Refill sent to ${to.split(",")[0]}`, at, "REFILLED");
    }
    case "START_PA": {
      const med = s.records[a.id];
      if (!med || !canRequest(med) || med.removed || med.status !== "Active" || requestFor(s.cases, med.id)) return s;
      const count = Object.values(s.cases).filter((c) => c.accessKey.startsWith("EPA-DEMO-N")).length + 1;
      const id = `pa-${med.id}`;
      const { needs, ...req } = newRequest({ id, pid: med.pid, med, n: count });
      const cs = {
        ...req, ...OPEN, fsm: "DRAFT", history: [["DRAFT", at]], owner: ME,
        criteria: [...needs.map((n, i) => check(s.records, req, { ...n, id: `c${i + 1}` }, at)), { ...SIGNATURE, status: SIGNATURE_NEEDED }],
      };
      const n = log({ ...s, cases: { ...s.cases, [id]: cs } }, at, "Tech", "Prior authorization started", id, "—", "DRAFT");
      return transition(n, id, "MISSING_DOCS", "FHIR Adapter", `${cs.criteria.filter(isDone).length} of 4 criteria met from the chart`, at);
    }
    case "SEND_FAX":
      return log({ ...s, queue: [{
        id: a.id, dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at, who: a.patient || a.to, title: a.subject, disposition: "SENDING", mine: true,
        pages: [{ title: "Fax message", from: SENDER, rows: [["To", a.to], ["Fax", a.number], ...(a.patient ? [["Patient", a.patient]] : []), ["Subject", a.subject, true]], text: a.message }],
        fields: [F("requested", a.subject), F("message", a.message)],
      }, ...s.queue] }, at, "Tech", "Fax sent", a.id, "—", "SENDING");
    /* The specialist sends, the provider signs or returns. Nothing is signed that was not sent. */
    case "SEND_TO_SIGN": {
      const cs = s.cases[a.caseId];
      const who = providerOf(cs).short;
      const sent = (patch) => log(patchCase(s, a.caseId, patch), at, "Tech", `Sent to ${who} for signature`, a.caseId, "PREPARED", "SENT FOR SIGNATURE");
      if (cs.appeal) {
        const { toSign, signed, enc, letter } = cs.appeal;
        return cs.fsm !== "DENIED" || toSign || signed || !enc.length || !letter.trim() ? s : sent({ appeal: { ...cs.appeal, toSign: at, returned: null } });
      }
      return cs.fsm !== "MISSING_DOCS" || cs.toSign || !cs.criteria.slice(0, 3).every(isDone) ? s : sent({ toSign: at, reminded: null, returned: null });
    }
    case "REMIND": {
      const cs = s.cases[a.caseId];
      return needsReminder(s, cs, at) ? log(patchCase(s, a.caseId, { reminded: at }), at, "Tech", `Reminder sent to ${providerOf(cs).short}`, a.caseId, "SENT FOR SIGNATURE", "REMINDED") : s;
    }
    case "RETURN": {
      const cs = s.cases[a.caseId];
      const reason = (a.reason || "").trim();
      if (!reason || !(cs.toSign || (cs.appeal && cs.appeal.toSign))) return s;
      const returned = { reason, at };
      return log(patchCase(s, a.caseId, cs.toSign ? { toSign: null, returned } : { appeal: { ...cs.appeal, toSign: null, returned } }), at, "Prescriber", `Returned without signing: ${reason}`, a.caseId, "SENT FOR SIGNATURE", "RETURNED");
    }
    case "START_APPEAL": {
      const cs = s.cases[a.caseId];
      if (cs.fsm !== "DENIED" || cs.final || cs.appeal || cs.p2p === "REQUESTED") return s;
      return log(patchCase(s, a.caseId, { appeal: draftAppeal(s.records, cs) }), at, "Tech", "Appeal letter started", a.caseId, "DENIED", "DENIED");
    }
    case "EDIT_APPEAL": {
      const { appeal } = s.cases[a.caseId];
      return !appeal || appeal.toSign || appeal.signed ? s : patchCase(s, a.caseId, { appeal: { ...appeal, ...a.patch } });
    }
    case "SIGN_APPEAL": {
      const { appeal } = s.cases[a.caseId];
      if (!appeal || !appeal.toSign) return s;
      return log(patchCase(s, a.caseId, { appeal: { ...appeal, toSign: null, signed: at } }), at, "Prescriber", "Appeal letter signed", a.caseId, "SENT FOR SIGNATURE", "SIGNED");
    }
    case "SEND_APPEAL": {
      const cs = s.cases[a.caseId];
      if (cs.fsm !== "DENIED" || !cs.appeal || !cs.appeal.signed) return s;
      const p = s.records[cs.patient];
      const plan = recordsOf(s.records, p.id, "coverage")[0];
      const fax = outFax(nextId(s, "OUT"), at, p.name, `Appeal letter: ${cs.short}`, [["To", plan ? plan.name : "Payer"], ["Patient", p.name], ["Request", orderOf(s.records, cs).brief], ...cs.appeal.enc.filter((id) => s.records[id]).map((id) => ["Enclosed", titleOf(s.records[id]), true])], { cat: "PA_CORRESPONDENCE", request: cs.id });
      fax.pages.push({ title: "Appeal Letter", from: SENDER, rows: [], text: cs.appeal.letter, letter: true });
      return addFax(transition(patchCase(s, a.caseId, { appeal: { ...cs.appeal, sentAt: at }, calls: [] }), a.caseId, "APPEAL", "Tech", "Appeal sent to payer", at), fax);
    }
    case "SET_OWNER": {
      const cs = s.cases[a.caseId];
      return cs.owner === a.to || !STAFF.includes(a.to) ? s : log(patchCase(s, a.caseId, { owner: a.to }), at, "Tech", `Assigned to ${a.to}`, a.caseId, cs.owner, a.to);
    }
    case "LOG_CALL": {
      const cs = s.cases[a.caseId];
      const note = (a.note || "").trim();
      if (!note || !["SUBMITTED", "PENDING_PAYER", "APPEAL"].includes(cs.fsm) || !a.next || a.next < isoDay(at)) return s;
      return log(patchCase(s, a.caseId, { calls: [{ at, by: ME, note, ref: (a.ref || "").trim(), next: a.next }, ...cs.calls] }), at, "Tech", `Payer called: ${note}`, a.caseId, cs.fsm, cs.fsm);
    }
    case "ATTEST": {
      const cs = s.cases[a.caseId];
      if (cs.fsm !== "MISSING_DOCS" || !cs.toSign || !cs.criteria.slice(0, 3).every(isDone) || !a.rationale) return s;
      let n = patchCase(s, a.caseId, {
        toSign: null,
        attestation: { rationale: a.rationale, note: a.note, at },
        criteria: cs.criteria.map((c) => (c.id === "c4" ? { ...c, status: "ATTESTED" } : c)),
      });
      n = log(n, at, "Prescriber", `Signed: ${a.rationale}`, a.caseId, "NEEDS_CLINICAL_ATTESTATION", "ATTESTED");
      return transition(n, a.caseId, "READY_TO_SUBMIT", "FHIR Adapter", "All 4 criteria met", at);
    }
    case "MOVE": {
      const cs = s.cases[a.caseId];
      /* A denial is only overturned by a peer-to-peer or an appeal, only SEND_APPEAL sends one, and only RENEW reopens an approval. */
      if (a.to === "DRAFT" || a.to === "APPEAL" || (cs.fsm === "DENIED" && a.to === "APPROVED" && cs.p2p !== "REQUESTED")) return s;
      const n = transition(s, a.caseId, a.to, a.role, a.action, at);
      if (n === s) return s;
      if (a.to === "DENIED") return fileDecision(patchCase(n, a.caseId, { p2p: null, told: {}, calls: [], ...(cs.fsm === "APPEAL" ? { final: true } : { ...deny(s.records, cs, at), appeal: null, final: false }) }), a.caseId, at);
      return a.to === "APPROVED" ? fileDecision(patchCase(n, a.caseId, { authNo: cs.ref, told: {}, p2p: null, calls: [] }), a.caseId, at) : n;
    }
    case "P2P": {
      const cs = s.cases[a.caseId];
      if (cs.fsm !== "DENIED" || cs.final || cs.appeal || cs.p2p === (a.upheld ? "UPHELD" : "REQUESTED") || (a.upheld && cs.p2p !== "REQUESTED")) return s;
      const to = a.upheld ? "UPHELD" : "REQUESTED";
      return log(patchCase(s, a.caseId, { p2p: to }), at, a.upheld ? "FHIR Adapter" : "Tech", a.upheld ? "Denial upheld after peer-to-peer" : "Peer-to-peer review requested", a.caseId, "DENIED", "DENIED");
    }
    case "PRIORITY": {
      const cs = s.cases[a.caseId];
      if (!packetOpen(cs) || cs.priority === a.to) return s;
      return log(patchCase(s, a.caseId, { priority: a.to }), at, "Tech", `Review type set to ${a.to}`, a.caseId, cs.priority, a.to);
    }
    case "RESPOND": {
      if (!item || !item.asks || item.status === "RESOLVED") return s;
      const cs = s.cases[item.asks];
      const id = nextId(s, "OUT");
      const sent = cs.criteria.filter((c) => c.link && c.link.type !== "condition").flatMap((c) => c.ev.map((e) => e.label));
      const fax = outFax(id, at, item.who, `Records sent to payer: ${cs.short}`, [["To", item.pages[0].from], ["Patient", item.who], ["Request", orderOf(s.records, cs).brief], ...sent.map((label) => ["Enclosed", label, true])], { cat: "PAYER_REQUEST", request: cs.id });
      const n = addFax(patchItem(s, a.id, { status: "RESOLVED" }), fax);
      return log(n, at, "Tech", "Requested records sent to payer", cs.id, "INFORMATION REQUESTED", "RECORDS SENT");
    }
    case "NOTIFY": {
      const cs = s.cases[a.caseId];
      const step = followUps(cs).find((f) => f.who === a.who);
      if ((cs.fsm !== "APPROVED" && !cs.final) || !step || step.at) return s;
      const p = s.records[cs.patient];
      const auth = !cs.final && authOf(cs, at);
      const drug = orderOf(s.records, cs).brief;
      const to = { pharmacy: p.pharmacy || PHARMACY, scheduling: "Outpatient scheduling", patient: p.name }[a.who];
      const portal = a.who === "patient" && { channel: "PORTAL" };
      const fax = outFax(nextId(s, "OUT"), at, p.name, `${step.done}: ${cs.short}`, [["To", to], ["Patient", p.name], ...(cs.final ? [["Denied", drug, true], ["Next option", "You can ask for an independent external review"]] : [["Approved", drug, true], ["Auth no.", auth.number], ["Valid", `${niceDay(auth.from)} to ${niceDay(auth.to)}`]])], { request: cs.id, ...portal });
      return log(addFax(patchCase(s, a.caseId, { told: { ...cs.told, [a.who]: at } }), fax), at, "Tech", step.done, a.caseId, cs.fsm, cs.fsm);
    }
    case "RENEW": {
      const cs = s.cases[a.caseId];
      if (cs.fsm !== "APPROVED" || cs.service) return s;
      let n = patchCase(s, a.caseId, {
        renewal: true, attestation: null, docs: {}, denied: null, rejected: null, appeal: null, final: false, calls: [], priority: "standard", ref: `${cs.ref.replace(/-R\d+$/, "")}-R${(Number((/-R(\d+)$/.exec(cs.ref) || [])[1]) || 0) + 1}`,
        ...renewalQuestion(cs.short), criteria: cs.criteria.filter((c) => !c.added).map((c) => (c.link ? check(s.records, cs, c, at) : { ...c, status: SIGNATURE_NEEDED })),
      });
      n = transition(n, a.caseId, "DRAFT", "Tech", "Renewal started", at);
      return transition(n, a.caseId, "MISSING_DOCS", "FHIR Adapter", `${n.cases[a.caseId].criteria.filter(isDone).length} of 4 criteria met from the chart`, at);
    }
    default:
      return s;
  }
}
