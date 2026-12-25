import { ts, daysOld } from "../lib/time.js";
import { LAB_LIMIT, CORR_MAYA, PRESCRIBER, F, QUEUE, LAB_REPLY } from "../data/fixtures.js";
import { PATIENTS } from "../data/patients.js";
import { MAIN, REQUESTS, docEv } from "../data/requests.js";

const SIGNATURE = { id: "c4", title: "Prescriber's reason and signature", rule: "Only the prescriber can decide this. It is never filled in automatically.", ev: [] };
/* Who did each step, and how the activity log words it. */
const STEP_LOG = {
  DRAFT: ["System OCR", "Prior authorization started"], MISSING_DOCS: ["FHIR Adapter", "Insurer's requirements checked"], READY_TO_SUBMIT: ["Prescriber", "Reason signed"],
  SUBMITTED: ["Tech", "Submitted to insurer"], PENDING_PAYER: ["FHIR Adapter", "Insurer received it"], APPROVED: ["FHIR Adapter", "Insurer's decision received"],
  DENIED: ["FHIR Adapter", "Insurer's decision received"], APPEAL: ["Tech", "Appeal started"],
};

function openRequest(r) {
  const history = r.steps.map(([step, at]) => [step, ts(at)]);
  const fsm = history[history.length - 1][0];
  const signedAt = (history.find(([step]) => step === "READY_TO_SUBMIT") || [])[1];
  return {
    fsm, history, denial: fsm === "DENIED" || fsm === "APPEAL" ? r.denial : null,
    attestation: r.signed ? { rationale: r.signed, note: "", at: signedAt } : null,
    criteria: [
      ...r.needs.map(({ missing, ...n }, i) => ({ ...n, id: `c${i + 1}`, status: missing ? "MISSING_DOC" : "AUTO_FILLED" })),
      { ...SIGNATURE, status: r.signed ? "ATTESTED" : "NEEDS_CLINICAL_ATTESTATION" },
    ],
  };
}

export function initialState() {
  const requests = Object.values(REQUESTS);
  const log = requests.flatMap((r) => r.steps.map(([to, at], i) => ({ at: ts(at), role: STEP_LOG[to][0], action: STEP_LOG[to][1], entity: r.id, from: i ? r.steps[i - 1][0] : "—", to })));
  const fax = (at, role, action, entity, from, to) => ({ at: ts(at), role, action, entity, from, to });
  return {
    queue: QUEUE,
    cases: Object.fromEntries(requests.map((r) => [r.id, openRequest(r)])),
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
  DRAFT: ["MISSING_DOCS"], MISSING_DOCS: ["READY_TO_SUBMIT"], READY_TO_SUBMIT: ["SUBMITTED"], SUBMITTED: ["PENDING_PAYER"],
  PENDING_PAYER: ["APPROVED", "DENIED"], DENIED: ["APPEAL"], APPROVED: [], APPEAL: [],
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

/* Why an item cannot be bound to the PA packet, or null when it can. */
export function bindBlocker(s, item, now) {
  if (!item.binds) return "This item is not needed for the prior authorization";
  if (!packetOpen(s.cases[MAIN])) return "This request was already submitted";
  if (item.status === "ATTACHED_TO_PA") return "Already added";
  if (item.hitl && !item.verified) return "Check this fax and mark it verified first";
  const p = PATIENTS[REQUESTS[MAIN].patient];
  if (fieldOf(item, "patientName").trim().toLowerCase() !== p.name.toLowerCase()) return "Patient name does not match this patient";
  const dob = item.fields.find((f) => f.k === "dob");
  if (dob && dob.v.trim() !== p.dob) return "Date of birth does not match this patient";
  if (item.binds.some((b) => b.crit === "c3")) {
    const age = daysOld(fieldOf(item, "collected"), now);
    if (age === null) return "Collected date must be YYYY-MM-DD";
    if (age < 0 || age > LAB_LIMIT) return `Lab must be dated within the last ${LAB_LIMIT} days`;
    if (!/^\d+(\.\d+)?\s*%?$/.test(fieldOf(item, "value").trim())) return "HbA1c value must be a number";
  }
  return null;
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
      n = patchCase(n, MAIN, { criteria: cs.criteria.map((c) => ({ ...c, ev: c.ev.map(remap) })) });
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
    case "REPLY":
      if (s.queue.some((q) => q.id === "FAX-202") || !item) return s;
      return log({ ...patchItem(s, a.id, { status: "RESOLVED" }), queue: [{ ...LAB_REPLY, at }, ...patchItem(s, a.id, { status: "RESOLVED" }).queue] }, at, "System OCR", "Clinic reply matched to the request", "FAX-202", "—", "NEW");
    case "BIND": {
      if (!item || bindBlocker(s, item, at)) return s;
      const cid = MAIN;
      const criteria = s.cases[cid].criteria.map((c) => {
        const b = item.binds.find((x) => x.crit === c.id);
        if (!b) return c;
        if (c.id === "c3") {
          const value = fieldOf(item, "value").replace("%", "").trim();
          return { ...c, status: "AUTO_FILLED", lab: { value, date: fieldOf(item, "collected") }, ev: [docEv(`Clinic fax, HbA1c ${value}%`, item.id, 1)] };
        }
        return { ...c, ev: [...c.ev, docEv(b.label, item.id, b.page)] };
      });
      let n = patchCase(patchItem(s, a.id, { status: "ATTACHED_TO_PA" }), cid, { criteria });
      n = log(n, at, "Tech", `Added to ${item.binds.length === 1 ? "1 requirement" : `${item.binds.length} requirements`}`, a.id, item.status, "ATTACHED_TO_PA");
      if (item.binds.some((b) => b.crit === "c3")) n = log(n, at, "FHIR Adapter", "HbA1c requirement met", cid, "MISSING_DOC", "AUTO_FILLED");
      return n;
    }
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
      return n !== s && a.to === "DENIED" ? patchCase(n, a.caseId, { denial: REQUESTS[a.caseId].denial }) : n;
    }
    default:
      return s;
  }
}
