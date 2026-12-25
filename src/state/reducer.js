import { ts, daysOld } from "../lib/time.js";
import { LAB_LIMIT, CORR_MAYA, PRESCRIBER, CASES, hostEv, docEv, F, QUEUE, LAB_REPLY, RATIONALES } from "../data/fixtures.js";

const CRITERIA = (c, over) => [
  { id: "c1", title: "Type 2 diabetes diagnosis", rule: "ICD-10-CM E11.65 + Z79.84 on the active problem list", status: "AUTO_FILLED", ev: [hostEv("FHIR Condition • Active", "problems", "condition")] },
  { id: "c2", title: "First-line step therapy", rule: "Metformin 1000 mg for at least 90 days", status: "AUTO_FILLED", ev: [hostEv("Claims History • RxNorm 861004 (120d)", "fills", "metformin")] },
  { id: "c3", title: "Recent HbA1c lab", rule: `LOINC 4548-4, collected within ${LAB_LIMIT} days`, status: "AUTO_FILLED", ev: [hostEv(`FHIR Observation • HbA1c ${c.lab.value}%`, "labs", "a1c")], lab: c.lab, ...over },
  { id: "c4", title: "Clinical rationale & attestation", rule: "Prescriber judgment. Never auto-approved.", status: "NEEDS_CLINICAL_ATTESTATION", ev: [] },
];

export function initialState() {
  const m = CASES["case-resolved"];
  const done = CRITERIA(m);
  done[3] = { ...done[3], status: "ATTESTED" };
  const ev = (d, role, action, entity, from, to) => ({ at: ts(d), role, action, entity, from, to });
  return {
    queue: QUEUE,
    cases: {
      "case-glp1": {
        fsm: "MISSING_DOCS", criteria: CRITERIA(CASES["case-glp1"], { status: "MISSING_DOC" }), attestation: null, denial: null,
        history: [["DRAFT", ts("2026-12-08T09:13")], ["MISSING_DOCS", ts("2026-12-08T09:14")]],
      },
      "case-resolved": {
        fsm: "APPROVED", criteria: done, denial: null,
        attestation: { rationale: RATIONALES[0], note: "", at: ts("2026-12-01T10:22") },
        history: [["DRAFT", ts("2026-11-30T14:02")], ["MISSING_DOCS", ts("2026-11-30T14:03")], ["READY_TO_SUBMIT", ts("2026-12-01T10:22")], ["SUBMITTED", ts("2026-12-01T10:25")], ["PENDING_PAYER", ts("2026-12-01T10:26")], ["APPROVED", ts("2026-12-03T16:48")]],
      },
    },
    audit: [
      ev("2026-11-30T14:02", "System OCR", "PA case created", "case-resolved", "—", "DRAFT"),
      ev("2026-11-30T14:03", "FHIR Adapter", "Formulary rules checked", "case-resolved", "DRAFT", "MISSING_DOCS"),
      ev("2026-12-01T10:22", "Prescriber", "Rationale attested", "case-resolved", "MISSING_DOCS", "READY_TO_SUBMIT"),
      ev("2026-12-01T10:25", "Tech", "PA submitted", "case-resolved", "READY_TO_SUBMIT", "SUBMITTED"),
      ev("2026-12-01T10:26", "FHIR Adapter", "Payer acknowledged", "case-resolved", "SUBMITTED", "PENDING_PAYER"),
      ev("2026-12-03T16:48", "FHIR Adapter", "Payer decision received", "case-resolved", "PENDING_PAYER", "APPROVED"),
      ev("2026-12-07T15:41", "Tech", "Outbound fax sent", "FAX-104", "QUEUED", "DELIVERED"),
      ev("2026-12-08T07:52", "System OCR", "Reply matched by CORR-77", "FAX-105", "NEW", "ATTACHED_TO_PA"),
      ev("2026-12-08T09:13", "System OCR", "PA case created", "case-glp1", "—", "DRAFT"),
      ev("2026-12-08T09:14", "FHIR Adapter", "Matched 2 of 4 criteria", "case-glp1", "DRAFT", "MISSING_DOCS"),
    ].map((e, i) => ({ ...e, seq: i + 1 })),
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
  if (!item.binds) return "This item is not PA evidence";
  if (!packetOpen(s.cases["case-glp1"])) return "Packet is locked after submission";
  if (item.status === "ATTACHED_TO_PA") return "Already attached";
  if (item.hitl && !item.verified) return "Staff must verify this item first";
  const p = CASES["case-glp1"];
  if (fieldOf(item, "patientName").trim().toLowerCase() !== p.name.toLowerCase()) return "Patient name does not match this PA case";
  const dob = item.fields.find((f) => f.k === "dob");
  if (dob && dob.v.trim() !== p.dob) return "Date of birth does not match this PA case";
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
      return log(patchItem(s, a.id, { mine }), at, "Tech", mine ? "Item claimed" : "Claim released", a.id, mine ? "UNCLAIMED" : "CLAIMED", mine ? "CLAIMED" : "UNCLAIMED");
    }
    case "EDIT":
      return patchItem(s, a.id, { fields: item.fields.map((f) => (f.k === a.k ? { ...f, v: a.v, edited: true } : f)) });
    case "VERIFY": {
      if (item.verified || item.fields.some((f) => f.v.includes("?") || !f.v.trim())) return s;
      const edits = item.fields.filter((f) => f.edited).length;
      const who = fieldOf(item, "patientName") || item.who;
      return log(patchItem(s, a.id, { verified: true, who, status: item.status === "NEW" ? "IN_PROGRESS" : item.status }), at, "Tech", edits ? `Extraction verified, ${edits} field${edits > 1 ? "s" : ""} corrected` : "Extraction verified", a.id, "UNVERIFIED", "VERIFIED");
    }
    case "RESOLVE":
      return item.status === "RESOLVED" ? s : log(patchItem(s, a.id, { status: "RESOLVED" }), at, "Tech", "Item resolved", a.id, item.status, "RESOLVED");
    case "SPLIT": {
      if (!item || !item.splittable) return s;
      const child = (n, title, cat, fields) => ({
        ...item, id: `${item.id}-${"AB"[n]}`, title, cat, splittable: false, parent: item.id, pages: [item.pages[n]],
        fields: item.fields.filter((f) => fields.includes(f.k)).concat(n ? [F("drugName", "Metformin HCl 1000 mg")] : []),
        binds: [{ ...item.binds[n], page: 1, label: item.binds[n].label.replace("p.2", "p.1") }],
      });
      const kids = [
        child(0, "Order sheet, split p.1", "FAX_RX", ["patientName", "dob", "drugName", "ndc"]),
        child(1, "Medication + lab history, split p.2", "PA_CORRESPONDENCE", ["patientName", "dob", "4548-4 / HbA1c"]),
      ];
      const remap = (e) => (e.type === "doc" && e.id === item.id ? { ...e, id: kids[e.page - 1].id, page: 1, label: e.label.replace("p.2", "p.1") } : e);
      const cs = s.cases["case-glp1"];
      let n = { ...s, queue: s.queue.flatMap((q) => (q.id === item.id ? kids : [q])) };
      n = patchCase(n, "case-glp1", { criteria: cs.criteria.map((c) => ({ ...c, ev: c.ev.map(remap) })) });
      return log(n, at, "Tech", "Bundle split into 2 records", item.id, "1 × 2-page bundle", kids.map((k) => k.id).join(" + "));
    }
    case "REQUEST_LAB": {
      if (s.queue.some((q) => q.id === "OUT-201")) return s;
      const out = {
        id: "OUT-201", dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at, who: "Maya Alvarez",
        title: "Targeted request: HbA1c within 90 days", corr: CORR_MAYA, disposition: "QUEUED", mine: true, canReply: true,
        pages: [{ title: "Targeted Lab Request", from: "AuthCare Intake", rows: [["To", "Dr. Okafor"], ["Fax", PRESCRIBER.fax], ["Patient", "Maya Alvarez"], ["Need", "HbA1c within 90 days", true], ["LOINC", "4548-4"], ["Ref", CORR_MAYA]], body: 3 }],
        fields: [F("patientName", "Maya Alvarez"), F("requested", "HbA1c within 90 days"), F("loinc", "4548-4"), F("correlationId", CORR_MAYA)],
      };
      return log({ ...s, queue: [out, ...s.queue] }, at, "Tech", "Targeted lab request created", "OUT-201", "—", "QUEUED");
    }
    case "DISPOSITION":
      return log(patchItem(s, a.id, { disposition: a.to }), at, "FHIR Adapter", "Outbound fax status", a.id, item.disposition, a.to);
    case "REPLY":
      if (s.queue.some((q) => q.id === "FAX-202") || !item) return s;
      return log({ ...patchItem(s, a.id, { status: "RESOLVED" }), queue: [{ ...LAB_REPLY, at }, ...patchItem(s, a.id, { status: "RESOLVED" }).queue] }, at, "System OCR", `Clinic reply matched by ${CORR_MAYA}`, "FAX-202", "—", "NEW");
    case "BIND": {
      if (!item || bindBlocker(s, item, at)) return s;
      const cid = "case-glp1";
      const criteria = s.cases[cid].criteria.map((c) => {
        const b = item.binds.find((x) => x.crit === c.id);
        if (!b) return c;
        if (c.id === "c3") {
          const value = fieldOf(item, "value").replace("%", "").trim();
          return { ...c, status: "AUTO_FILLED", lab: { value, date: fieldOf(item, "collected") }, ev: [docEv(`Inbound Fax p.1 • HbA1c ${value}%`, item.id, 1)] };
        }
        return { ...c, ev: [...c.ev, docEv(b.label, item.id, b.page)] };
      });
      let n = patchCase(patchItem(s, a.id, { status: "ATTACHED_TO_PA" }), cid, { criteria });
      n = log(n, at, "Tech", `Evidence attached to ${item.binds.length === 1 ? "1 criterion" : `${item.binds.length} criteria`}`, a.id, item.status, "ATTACHED_TO_PA");
      if (item.binds.some((b) => b.crit === "c3")) n = log(n, at, "FHIR Adapter", "HbA1c criterion matched", cid, "MISSING_DOC", "AUTO_FILLED");
      return n;
    }
    case "ATTEST": {
      const cs = s.cases[a.caseId];
      if (cs.fsm !== "MISSING_DOCS" || !cs.criteria.slice(0, 3).every(isDone) || !a.rationale) return s;
      let n = patchCase(s, a.caseId, {
        attestation: { rationale: a.rationale, note: a.note, at },
        criteria: cs.criteria.map((c) => (c.id === "c4" ? { ...c, status: "ATTESTED" } : c)),
      });
      n = log(n, at, "Prescriber", `Attested: ${a.rationale}`, a.caseId, "NEEDS_CLINICAL_ATTESTATION", "ATTESTED");
      return transition(n, a.caseId, "READY_TO_SUBMIT", "FHIR Adapter", "All 4 criteria satisfied", at);
    }
    case "MOVE": {
      const n = transition(s, a.caseId, a.to, a.role, a.action, at);
      return n !== s && a.to === "DENIED" ? patchCase(n, a.caseId, { denial: "Maximum tolerated metformin dose not documented in the packet" }) : n;
    }
    default:
      return s;
  }
}
