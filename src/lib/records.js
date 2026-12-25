import { CalendarDays, FlaskConical, IdCard, Pill, ShieldAlert, Stethoscope, UserRound } from "lucide-react";
import { ageOn, daysOld, isoDay, niceDay } from "./time.js";

/* The record model. Every fact about a patient is one record with an id, a type and a patient (`pid`).
   Screens, forms, search, history and the FHIR export all read these definitions, so a new type is added here once.
   `past` dates cannot be in the future. */
export const TYPES = {
  patient: {
    one: "Patient", many: "Patients", icon: UserRound, fields: [
      { k: "name", label: "Full name", required: true }, { k: "dob", label: "Date of birth", kind: "date", past: true, required: true },
      { k: "sex", label: "Sex", kind: "select", options: ["Female", "Male", "Other", "Unknown"], required: true },
      { k: "mrn", label: "Record number", required: true }, { k: "phone", label: "Phone" }, { k: "reason", label: "Main conditions" }],
  },
  med: {
    one: "Medication", many: "Medications", icon: Pill, fields: [
      { k: "name", label: "Medication and strength", required: true, hint: "For example, Metformin 1000 mg" }, { k: "sig", label: "Directions", required: true },
      { k: "qty", label: "Quantity", required: true, hint: "For example, 60 tablets / 30 days" }, { k: "reason", label: "Used for", kind: "condition" },
      { k: "written", label: "Prescribed on", kind: "date", past: true }, { k: "status", label: "Status", kind: "select", options: ["Active", "Stopped"], required: true }],
  },
  test: {
    one: "Test result", many: "Tests", icon: FlaskConical, fields: [
      { k: "name", label: "Test", required: true, hint: "For example, HbA1c" }, { k: "value", label: "Result", required: true, hint: "Include the unit, such as 7.2%" },
      { k: "date", label: "Date taken", kind: "date", past: true, required: true }, { k: "flag", label: "Range", kind: "select", options: ["In range", "Out of range"], required: true },
      { k: "source", label: "Source" }],
  },
  condition: {
    one: "Condition", many: "Conditions", icon: Stethoscope, fields: [
      { k: "name", label: "Condition", required: true }, { k: "code", label: "ICD-10 code", required: true, hint: "For example, E11.65" },
      { k: "status", label: "Status", kind: "select", options: ["Active", "Resolved"], required: true }],
  },
  allergy: {
    one: "Allergy", many: "Allergies", icon: ShieldAlert, fields: [
      { k: "name", label: "Allergy", required: true }, { k: "reaction", label: "Reaction" }, { k: "severity", label: "Severity", kind: "select", options: ["Mild", "Moderate", "Severe", "Unknown"], required: true }],
  },
  visit: {
    one: "Visit or note", many: "Visits and notes", icon: CalendarDays, fields: [
      { k: "name", label: "Type", kind: "select", options: ["Office visit", "Video visit", "Phone call", "Note"], required: true }, { k: "date", label: "Date", kind: "date", past: true, required: true },
      { k: "who", label: "With" }, { k: "note", label: "Note", kind: "long", required: true }],
  },
  coverage: {
    one: "Insurance", many: "Insurance", icon: IdCard, fields: [
      { k: "name", label: "Plan", required: true }, { k: "member", label: "Member ID", required: true }, { k: "grp", label: "Group" }, { k: "bin", label: "BIN" }, { k: "pcn", label: "PCN" },
      { k: "status", label: "Status", kind: "select", options: ["Active", "Ended"], required: true }],
  },
};

const slug = (v) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const recordId = (type, pid, key) => `${type}-${pid.slice(3)}-${slug(key)}`;

/* Turns the starting patients into records. */
export function seedRecords(patients, requests) {
  const out = {};
  const put = (type, pid, key, r) => { const id = type === "patient" ? pid : recordId(type, pid, key); out[id] = { id, type, pid, ...r }; };
  Object.values(patients).forEach((p) => {
    put("patient", p.id, "", { name: p.name, dob: p.dob, sex: p.sex, mrn: p.mrn, phone: p.phone, reason: p.reason });
    put("coverage", p.id, "plan", { name: p.plan, member: p.mrn.replace("MRN-", "MER-"), grp: p.grp, bin: p.bin || "", pcn: p.pcn || "", status: "Active" });
    p.conditions.forEach(([code, name]) => put("condition", p.id, code, { name, code, status: "Active" }));
    p.allergies.forEach(([name, reaction, severity]) => put("allergy", p.id, name, { name, reaction, severity }));
    p.meds.forEach((m) => {
      const o = m.pa ? requests[m.pa].order : m;
      const name = o.brief || o.name;
      put("med", p.id, name, { name, fullName: o.brief ? o.name : "", sig: o.sig, qty: o.qty, reason: m.for ? recordId("condition", p.id, m.for) : "", written: o.written || "", status: "Active", fills: m.fills || [], ndc: o.ndc || "", rxnorm: o.rxnorm || "" });
    });
    p.tests.forEach(([name, value, date, out]) => put("test", p.id, `${name} ${date}`, { name, value, date, flag: out ? "Out of range" : "In range", source: "Patient's chart" }));
    p.notes.forEach(([date, name, note]) => put("visit", p.id, date, { name, date, who: "Dr. Okafor", note }));
  });
  return out;
}

/* Reading records */
const dateOf = (r) => r.date || r.written || "";
export const recordsOf = (records, pid, type) => Object.values(records).filter((r) => r.pid === pid && r.type === type && !r.removed)
  .sort((a, b) => (type === "test" || type === "visit" ? dateOf(b).localeCompare(dateOf(a)) : 0));
export const coverageOf = (records, pid) => recordsOf(records, pid, "coverage")[0];
export const testsNamed = (records, pid, name) => recordsOf(records, pid, "test").filter((r) => r.name.trim().toLowerCase() === name.trim().toLowerCase());
export const requestFor = (cases, medId) => Object.values(cases).find((c) => c.med === medId);
export const requestsOf = (cases, pid) => Object.values(cases).filter((c) => c.patient === pid);
/* The request to show first: the first one that is still open, or else the first one. */
export const relevantRequest = (cases, pid) => {
  const mine = requestsOf(cases, pid);
  return (mine.find((r) => r.fsm !== "APPROVED") || mine[0] || {}).id || null;
};
/* The order always comes from the medication record, so an edit there reaches the request. */
export const orderOf = (records, req) => {
  const m = records[req.med];
  return { brief: m.name, name: m.fullName || m.name, short: req.short, sig: m.sig, qty: m.qty, qtyValue: parseFloat(m.qty) || 1, ndc: m.ndc, rxnorm: m.rxnorm, written: m.written };
};
export const patientNamed = (records, name) => Object.values(records).find((r) => r.type === "patient" && !r.removed && name.toLowerCase().startsWith(r.name.toLowerCase()));

export const titleOf = (r) => (r.type === "visit" && r.who ? `${r.name} with ${r.who}` : r.name);
export function detailOf(r, now) {
  switch (r.type) {
    case "patient": return `Born ${niceDay(r.dob)} (${ageOn(r.dob, now)}), ${r.sex}, ${r.mrn}`;
    case "med": return r.sig;
    case "test": return `${r.value}, ${niceDay(r.date)}`;
    case "condition": return r.code;
    case "allergy": return r.reaction || "Reaction not recorded";
    case "visit": return niceDay(r.date);
    default: return `Member ID ${r.member}`;
  }
}

/* Checks a form. Returns one message for each field that needs fixing. */
export function problems(type, draft, now) {
  const out = {};
  TYPES[type].fields.forEach((f) => {
    const v = String(draft[f.k] || "").trim();
    if (!v) { if (f.required) out[f.k] = `${f.label} is needed`; return; }
    if (f.kind !== "date") return;
    const age = daysOld(v, now);
    if (age === null) out[f.k] = "Enter a full date";
    else if (f.past && age < 0) out[f.k] = "This date is in the future";
  });
  if (type === "condition" && draft.code && !out.code && !/^[A-Z]\d[0-9A-Z](\.[0-9A-Z]{1,4})?$/i.test(draft.code.trim())) out.code = "Use a code like E11.65";
  return out;
}
export const blankRecord = (type, now) => Object.fromEntries(TYPES[type].fields.map((f) => [f.k, f.required && f.options ? f.options[0] : f.kind === "date" && f.k !== "dob" ? isoDay(now) : ""]));

/* Search across every record of every patient. */
export function findRecords(records, term) {
  const q = term.trim().toLowerCase();
  if (q.length < 2) return [];
  return Object.values(records).filter((r) => !r.removed && r.type !== "patient" && [r.name, r.fullName, r.code, r.value, r.note, r.member].filter(Boolean).join(" ").toLowerCase().includes(q));
}
