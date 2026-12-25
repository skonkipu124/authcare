import { PHARMACY } from "../data/fixtures.js";
import { MAIN } from "../data/requests.js";
import { ageOn, daysOld, isoDay, niceDay } from "./time.js";

/* The record model. Every fact about a patient is one record with an id, a type and a patient (`pid`).
   Screens, forms, search, history and the FHIR export all read these definitions, so a new type is added here once.
   `past` dates cannot be in the future. */
export const TYPES = {
  patient: {
    one: "Patient", many: "Patients", fields: [
      { k: "name", label: "Patient name", required: true }, { k: "dob", label: "Date of birth", kind: "date", past: true, required: true },
      { k: "sex", label: "Sex", kind: "select", options: ["Female", "Male", "Other", "Unknown"], required: true },
      { k: "mrn", label: "MRN", required: true }, { k: "phone", label: "Phone" }, { k: "reason", label: "Primary problems" }, { k: "pharmacy", label: "Preferred pharmacy" }],
  },
  med: {
    one: "Medication", many: "Medications", fields: [
      { k: "name", label: "Drug and strength", required: true, hint: "For example, Metformin 1000 mg" }, { k: "sig", label: "Sig", required: true },
      { k: "qty", label: "Quantity", required: true, hint: "For example, 60 tablets / 30 days" }, { k: "reason", label: "Indication", kind: "condition" },
      { k: "written", label: "Date prescribed", kind: "date", past: true }, { k: "status", label: "Status", kind: "select", options: ["Active", "Discontinued"], required: true }],
  },
  service: {
    one: "Order", many: "Orders", fields: [
      { k: "name", label: "Imaging, procedure or infusion", required: true, hint: "For example, MRI right wrist without contrast" }, { k: "code", label: "CPT or HCPCS code", required: true, hint: "Such as 73221 or J1745" },
      { k: "reason", label: "Indication", kind: "condition" }, { k: "written", label: "Date ordered", kind: "date", past: true }, { k: "site", label: "Performing location" }, { k: "planned", label: "Planned date", kind: "date" },
      { k: "status", label: "Status", kind: "select", options: ["Active", "Completed", "Canceled"], required: true }],
  },
  test: {
    one: "Result", many: "Results", fields: [
      { k: "name", label: "Test", required: true, hint: "For example, HbA1c" }, { k: "value", label: "Result", required: true, hint: "Include the unit, such as 7.2%" },
      { k: "date", label: "Collected", kind: "date", past: true, required: true }, { k: "flag", label: "Flag", kind: "select", options: ["Normal", "Abnormal"], required: true },
      { k: "source", label: "Source" }],
  },
  condition: {
    one: "Problem", many: "Problems", fields: [
      { k: "name", label: "Problem", required: true }, { k: "code", label: "ICD-10-CM code", required: true, hint: "For example, E11.65" },
      { k: "status", label: "Status", kind: "select", options: ["Active", "Resolved"], required: true }],
  },
  allergy: {
    one: "Allergy", many: "Allergies", fields: [
      { k: "name", label: "Allergen", required: true }, { k: "reaction", label: "Reaction" }, { k: "severity", label: "Severity", kind: "select", options: ["Mild", "Moderate", "Severe", "Unknown"], required: true }],
  },
  visit: {
    one: "Encounter", many: "Encounters", fields: [
      { k: "name", label: "Type", kind: "select", options: ["Office visit", "Telehealth visit", "Telephone encounter", "Note"], required: true }, { k: "date", label: "Date", kind: "date", past: true, required: true },
      { k: "who", label: "Provider" }, { k: "note", label: "Note", kind: "long", required: true }],
  },
  coverage: {
    one: "Insurance", many: "Insurance", fields: [
      { k: "name", label: "Payer / plan", required: true }, { k: "member", label: "Member ID", required: true }, { k: "grp", label: "Rx group" }, { k: "bin", label: "BIN" }, { k: "pcn", label: "PCN" },
      { k: "status", label: "Status", kind: "select", options: ["Active", "Inactive"], required: true }],
  },
};

const slug = (v) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const recordId = (type, pid, key) => `${type}-${pid.slice(3)}-${slug(key)}`;

/* Turns the starting patients into records. */
export function seedRecords(patients, requests) {
  const out = {};
  const put = (type, pid, key, r) => { const id = type === "patient" ? pid : recordId(type, pid, key); out[id] = { id, type, pid, ...r }; };
  Object.values(patients).forEach((p) => {
    put("patient", p.id, "", { name: p.name, dob: p.dob, sex: p.sex, mrn: p.mrn, phone: p.phone, reason: p.reason, pharmacy: PHARMACY });
    put("coverage", p.id, "plan", { name: p.plan, member: p.mrn.replace("MRN-", "MER-"), grp: p.grp, bin: p.bin || "", pcn: p.pcn || "", status: "Active" });
    p.conditions.forEach(([code, name]) => put("condition", p.id, code, { name, code, status: "Active" }));
    p.allergies.forEach(([name, reaction, severity]) => put("allergy", p.id, name, { name, reaction, severity }));
    p.meds.forEach((m) => {
      const o = m.pa ? requests[m.pa].order : m;
      const name = o.brief || o.name;
      put("med", p.id, name, { name, fullName: o.brief ? o.name : "", sig: o.sig, qty: o.qty, reason: m.for ? recordId("condition", p.id, m.for) : "", written: o.written || "", status: "Active", fills: m.fills || [], ndc: o.ndc || "", rxnorm: o.rxnorm || "" });
    });
    (p.services || []).forEach((o) => {
      const { brief, cpt, site, planned, written } = requests[o.pa].order;
      put("service", p.id, brief, { name: brief, code: cpt, site, planned: planned || "", written, reason: recordId("condition", p.id, o.for), status: "Active" });
    });
    p.tests.forEach(([name, value, date, out]) => put("test", p.id, `${name} ${date}`, { name, value, date, flag: out ? "Abnormal" : "Normal", source: "Chart" }));
    p.notes.forEach(([date, name, note, who]) => put("visit", p.id, date, { name, date, who: who || "Dr. Okafor", note }));
  });
  return out;
}

/* Reading records */
const dateOf = (r) => r.date || r.written || "";
export const recordsOf = (records, pid, type) => Object.values(records).filter((r) => r.pid === pid && r.type === type && !r.removed)
  .sort((a, b) => (type === "test" || type === "visit" ? dateOf(b).localeCompare(dateOf(a)) : 0));
/* The newest active record that fits a rule: by the patient's indication, by part of a name, or by an exact key. */
export function matching(records, req, link) {
  const key = (link.key || "").toLowerCase();
  const fits = (r) => {
    if (link.of === "med") return r.id === records[req.med].reason;
    if (link.latest !== undefined) return r.name.toLowerCase().includes(link.latest);
    return (link.type === "condition" ? r.code : link.type === "visit" ? r.date : r.name).toLowerCase() === key;
  };
  return recordsOf(records, req.patient, link.type).find((r) => fits(r) && !["Resolved", "Inactive"].includes(r.status)) || null;
}
export const coverageOf = (records, pid) => recordsOf(records, pid, "coverage")[0];
export const testsNamed = (records, pid, name) => recordsOf(records, pid, "test").filter((r) => r.name.trim().toLowerCase() === name.trim().toLowerCase());
export const requestFor = (cases, medId) => Object.values(cases).find((c) => c.med === medId);
export const requestsOf = (cases, pid) => Object.values(cases).filter((c) => c.patient === pid);
/* Procedures use CPT codes. Drugs given in the hospital, such as infusions, use HCPCS codes that start with a letter. */
export const codeName = (code) => `${/^[A-Z]/i.test(code) ? "HCPCS" : "CPT"} ${code}`;
/* What a planned date is for. CPT codes that start with 7 are imaging, and the lower ones are surgery. */
export const eventName = (code) => (/^[A-Z]/i.test(code) ? "Infusion" : /^7/.test(code) ? "Imaging" : /^[1-6]/.test(code) ? "Surgery" : "Procedure");
/* `med` on a request is the id of the ordered record: a medication, or an imaging or procedure order.
   The order is always read from that record, so an edit there reaches the request. */
export const canRequest = (r) => r.type === "med" || r.type === "service";
export const orderOf = (records, req) => {
  const m = records[req.med];
  if (m.type === "service") return { brief: m.name, name: m.name, short: req.short, sig: `${codeName(m.code)}${m.site ? `, ${m.site}` : ""}`, qty: "1", qtyValue: 1, cpt: m.code, planned: m.planned || null, event: eventName(m.code), written: m.written };
  return { brief: m.name, name: m.fullName || m.name, short: req.short, sig: m.sig, qty: m.qty, qtyValue: parseFloat(m.qty) || 1, ndc: m.ndc, rxnorm: m.rxnorm, written: m.written };
};
/* The prior authorization a fax belongs to: the one that asked for it, or the one it can prove. */
export const requestOfFax = (cases, replies, item) => {
  const asked = Object.values(cases).find((c) => c.criteria.some((k) => k.fax && (k.fax === item.id || (replies[k.fax] && replies[k.fax].item.id === item.id))));
  return asked ? asked.id : item.request || (item.binds ? MAIN : null);
};
export const patientNamed = (records, name) => Object.values(records).find((r) => r.type === "patient" && !r.removed && name.toLowerCase().startsWith(r.name.toLowerCase()));

export const titleOf = (r) => (r.type === "visit" && r.who ? `${r.name} with ${r.who}` : r.name);
export function detailOf(r, now) {
  switch (r.type) {
    case "patient": return `${ageOn(r.dob, now)} ${r.sex[0]}, DOB ${niceDay(r.dob)}, ${r.mrn}`;
    case "med": return r.sig;
    case "service": return codeName(r.code);
    case "test": return `${r.value}, ${niceDay(r.date)}`;
    case "condition": return r.code;
    case "allergy": return r.reaction || "Reaction not documented";
    case "visit": return niceDay(r.date);
    default: return `Member ID ${r.member}`;
  }
}

/* Checks a form. Returns one message for each field that needs fixing. */
export function problems(type, draft, now) {
  const out = {};
  TYPES[type].fields.forEach((f) => {
    const v = String(draft[f.k] || "").trim();
    if (!v) { if (f.required) out[f.k] = `${f.label} is required`; return; }
    if (f.kind !== "date") return;
    const age = daysOld(v, now);
    if (age === null) out[f.k] = "Enter a full date";
    else if (f.past && age < 0) out[f.k] = "This date is in the future";
  });
  if (type === "condition" && draft.code && !out.code && !/^[A-Z]\d[0-9A-Z](\.[0-9A-Z]{1,4})?$/i.test(draft.code.trim())) out.code = "Use the format E11.65";
  if (type === "service" && draft.code && !/^[A-Z0-9]\d{3}[0-9A-Z]$/i.test(draft.code.trim())) out.code = "Use five characters, such as 73221 or J1745";
  return out;
}
export const blankRecord = (type, now) => Object.fromEntries(TYPES[type].fields.map((f) => [f.k, f.required && f.options ? f.options[0] : f.kind === "date" && f.k !== "dob" ? isoDay(now) : ""]));

/* Search across every record of every patient. */
export function findRecords(records, term) {
  const q = term.trim().toLowerCase();
  if (q.length < 2) return [];
  return Object.values(records).filter((r) => !r.removed && r.type !== "patient" && [r.name, r.fullName, r.code, r.value, r.note, r.member].filter(Boolean).join(" ").toLowerCase().includes(q));
}
