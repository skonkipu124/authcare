import { isoDay } from "./time.js";
import { providerOf } from "./appeal.js";
import { isDone } from "../state/reducer.js";

const ICD = "http://hl7.org/fhir/sid/icd-10-cm";
const RXNORM = "http://www.nlm.nih.gov/research/umls/rxnorm";
const CPT = "http://www.ama-assn.org/go/cpt";
const HCPCS = "http://www.cms.gov/Medicare/Coding/HCPCSReleaseCodeSets";
const drugOf = (o) => {
  if (o.cpt) return { text: o.name, coding: [{ system: /^[A-Z]/i.test(o.cpt) ? HCPCS : CPT, code: o.cpt }] };
  const coding = [o.rxnorm && { system: RXNORM, code: o.rxnorm }, o.ndc && { system: "http://hl7.org/fhir/sid/ndc", code: o.ndc }].filter(Boolean);
  return { text: o.name, ...(coding.length && { coding }) };
};
const patientOf = (p) => {
  const names = p.name.trim().split(/\s+/);
  const gender = { Female: "female", Male: "male", Other: "other" }[p.sex] || "unknown";
  return {
    resourceType: "Patient", id: p.id, identifier: [{ system: "urn:authcare:synthetic-mrn", value: p.mrn }], name: [{ family: names[names.length - 1], given: names.slice(0, -1) }],
    gender, birthDate: p.dob, ...(p.phone && { telecom: [{ system: "phone", value: p.phone }] }),
  };
};

/* One record as a FHIR R4 resource, so another system can take it as it is. */
export function recordToFhir(r, records) {
  const subject = { reference: `Patient/${r.pid}` };
  const quantity = /^(-?\d+(?:\.\d+)?)\s*(.*)$/.exec(r.value || "");
  const active = (on) => ({ coding: [{ system: `http://terminology.hl7.org/CodeSystem/${r.type === "condition" ? "condition-clinical" : "allergyintolerance-clinical"}`, code: on ? "active" : "resolved" }] });
  switch (r.type) {
    case "patient": return patientOf(r);
    case "med": return {
      resourceType: "MedicationRequest", id: r.id, status: r.status === "Active" ? "active" : "stopped", intent: "order", medicationCodeableConcept: drugOf({ ...r, name: r.fullName || r.name }), subject,
      ...(r.written && { authoredOn: r.written }), ...(records[r.reason] && { reasonReference: [{ reference: `Condition/${r.reason}`, display: records[r.reason].name }] }), dosageInstruction: [{ text: r.sig }],
      ...(r.qty && { note: [{ text: `Quantity: ${r.qty}` }] }),
    };
    case "service": return {
      resourceType: "ServiceRequest", id: r.id, status: { Active: "active", Completed: "completed" }[r.status] || "revoked", intent: "order", code: drugOf({ name: r.name, cpt: r.code }), subject,
      ...(r.written && { authoredOn: r.written }), ...(records[r.reason] && { reasonReference: [{ reference: `Condition/${r.reason}`, display: records[r.reason].name }] }), ...(r.planned && { occurrenceDateTime: r.planned }), ...(r.site && { locationCode: [{ text: r.site }] }),
    };
    case "test": return {
      resourceType: "Observation", id: r.id, status: "final", category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: /x-ray|mri|\bct\b|ultrasound/i.test(r.name) ? "imaging" : "laboratory" }] }],
      code: { text: r.name, ...(/^hba1c$/i.test(r.name) && { coding: [{ system: "http://loinc.org", code: "4548-4", display: "HbA1c" }] }) }, subject, effectiveDateTime: r.date,
      ...(quantity ? { valueQuantity: { value: Number(quantity[1]), unit: quantity[2] } } : { valueString: r.value }), interpretation: [{ text: r.flag }],
    };
    case "condition": return { resourceType: "Condition", id: r.id, clinicalStatus: active(r.status === "Active"), code: { text: r.name, coding: [{ system: ICD, code: r.code }] }, subject };
    case "allergy": return { resourceType: "AllergyIntolerance", id: r.id, clinicalStatus: active(true), code: { text: r.name }, patient: subject, ...(r.reaction && { reaction: [{ manifestation: [{ text: r.reaction }], ...(r.severity !== "Unknown" && { severity: r.severity.toLowerCase() }) }] }) };
    case "visit": return {
      resourceType: "Encounter", id: r.id, status: "finished", class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: r.name === "Office visit" ? "AMB" : "VR" }, type: [{ text: r.name }], subject, period: { start: r.date },
      ...(r.who && { participant: [{ individual: { display: r.who } }] }), text: { status: "additional", div: `<div xmlns="http://www.w3.org/1999/xhtml">${r.note.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>` },
    };
    default: return { resourceType: "Coverage", id: r.id, status: r.status === "Active" ? "active" : "cancelled", subscriberId: r.member, beneficiary: subject, payor: [{ display: r.name }], ...(r.grp && { class: [{ type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/coverage-class", code: "group" }] }, value: r.grp }] }) };
  }
}

/* Everything on file for one patient. */
export function patientBundle(records, pid) {
  const entry = Object.values(records).filter((r) => r.pid === pid && !r.removed).map((r) => ({ resource: recordToFhir(r, records) }));
  return { resourceType: "Bundle", type: "collection", entry };
}

/* The request as the payer would receive it. It reads the live records, so an edit shows here at once. */
export function buildFhir(c, coverage, req, cs, records) {
  const pid = `Patient/${c.id}`;
  const plan = coverage || { name: "No plan on file", grp: "" };
  const test = cs.criteria.map((k) => records[k.rec]).find((x) => x && x.type === "test");
  const lab = test && { ...recordToFhir(test, records), id: "lab" };
  const cond = records[records[req.med].reason];
  const dx = req.dx || (cond && { code: cond.code, label: cond.name });
  const info = [
    req.prior && ["Step therapy", "MedicationRequest/prior"], lab && ["Lab", "Observation/lab"], ["Attestation", "QuestionnaireResponse/dtr"],
  ].filter(Boolean);
  const drug = drugOf(req.order);
  const patient = patientOf(c);
  const attested = cs.attestation;
  const claim = {
    resourceType: "Claim", status: "active", type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/claim-type", code: "professional" }] },
    use: "preauthorization", patient: { reference: pid }, created: isoDay(cs.history[0][1]), insurer: { display: plan.name },
    provider: { display: providerOf(cs).name, identifier: { system: "http://hl7.org/fhir/sid/us-npi", value: providerOf(cs).npi } },
    priority: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/processpriority", code: cs.priority === "expedited" ? "stat" : "normal" }] },
    ...(dx && { diagnosis: [{ sequence: 1, diagnosisReference: { reference: "Condition/dx" } }] }),
    supportingInfo: info.map(([text, reference], i) => ({ sequence: i + 1, category: { text }, valueReference: { reference } })),
    insurance: [{ sequence: 1, focal: true, coverage: { display: `${plan.name} • ${plan.grp}` } }],
    item: [{ sequence: 1, productOrService: drug, quantity: { value: req.order.qtyValue } }],
  };
  const sent = ["SUBMITTED", "PENDING_PAYER", "APPROVED", "DENIED", "APPEAL"].includes(cs.fsm);
  const response = { resourceType: "ClaimResponse", status: "active", use: "preauthorization", patient: { reference: pid }, created: isoDay(cs.history[cs.history.length - 1][1]), insurer: { display: plan.name } };
  if (cs.fsm === "APPROVED") Object.assign(response, { outcome: "complete", disposition: "Certified in total", preAuthRef: req.authNo });
  else if (cs.fsm === "DENIED" || cs.fsm === "APPEAL") Object.assign(response, { outcome: "complete", disposition: `Not certified: ${cs.denied}` });
  else Object.assign(response, { outcome: "queued", disposition: "Pended for payer review" });
  return {
    submit: {
      Claim: claim, Patient: patient,
      ...(dx && { Condition: { resourceType: "Condition", id: "dx", clinicalStatus: { coding: [{ code: "active" }] }, verificationStatus: { coding: [{ code: "confirmed" }] }, code: { coding: [{ system: ICD, code: dx.code, display: dx.label }] }, subject: { reference: pid } } }),
      ...(req.prior && { MedicationRequest: { resourceType: "MedicationRequest", id: "prior", status: "completed", intent: "order", medicationCodeableConcept: { text: req.prior.name, ...(req.prior.rxnorm && { coding: [{ system: RXNORM, code: req.prior.rxnorm, display: req.prior.name }] }) }, subject: { reference: pid }, note: [{ text: req.prior.note }] } }),
      ...(lab && { Observation: lab }),
      QuestionnaireResponse: {
        resourceType: "QuestionnaireResponse", id: "dtr", status: attested ? "completed" : "in-progress", subject: { reference: pid },
        item: cs.criteria.map((k) => ({ linkId: k.id, text: k.title, answer: isDone(k) ? [k.id === "c4" ? { valueString: attested.rationale } : { valueBoolean: true }] : [] })),
      },
    },
    inquire: sent ? { ClaimResponse: response, Claim: { ...claim, supportingInfo: undefined } } : { Claim: { ...claim, supportingInfo: undefined } },
    sent,
  };
}
