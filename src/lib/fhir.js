import { isoDay } from "./time.js";
import { PRESCRIBER } from "../data/fixtures.js";
import { isDone } from "../state/reducer.js";

/* FHIR preview builder (reflects live case state) */
export function buildFhir(c, req, cs) {
  const pid = `Patient/${c.mrn}`;
  const lab = cs.criteria[2].lab;
  const info = [
    req.prior && ["Step therapy", "MedicationRequest/prior"], lab && ["Lab", "Observation/hba1c"], ["Attestation", "QuestionnaireResponse/dtr"],
  ].filter(Boolean);
  const drug = { text: req.order.name, coding: [] };
  if (req.order.rxnorm) drug.coding.push({ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: req.order.rxnorm });
  if (req.order.ndc) drug.coding.push({ system: "http://hl7.org/fhir/sid/ndc", code: req.order.ndc });
  if (!drug.coding.length) delete drug.coding;
  const [given, family] = c.name.split(" ");
  const patient = { resourceType: "Patient", id: c.mrn, identifier: [{ system: "urn:meridian-chart:synthetic-mrn", value: c.mrn }], name: [{ family, given: [given] }] };
  if (c.dob) Object.assign(patient, { gender: c.sex.toLowerCase(), birthDate: c.dob });
  const attested = cs.attestation;
  const claim = {
    resourceType: "Claim", status: "active", type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/claim-type", code: "professional" }] },
    use: "preauthorization", patient: { reference: pid }, created: isoDay(cs.history[0][1]), insurer: { display: c.plan },
    provider: { display: PRESCRIBER.name, identifier: { system: "http://hl7.org/fhir/sid/us-npi", value: PRESCRIBER.npi } },
    priority: { coding: [{ code: "normal" }] },
    diagnosis: [{ sequence: 1, diagnosisReference: { reference: "Condition/dx" } }],
    supportingInfo: info.map(([text, reference], i) => ({ sequence: i + 1, category: { text }, valueReference: { reference } })),
    insurance: [{ sequence: 1, focal: true, coverage: { display: `${c.plan} • ${c.grp}` } }],
    item: [{ sequence: 1, productOrService: drug, quantity: { value: req.order.qtyValue } }],
  };
  const sent = ["SUBMITTED", "PENDING_PAYER", "APPROVED", "DENIED", "APPEAL"].includes(cs.fsm);
  const response = { resourceType: "ClaimResponse", status: "active", use: "preauthorization", patient: { reference: pid }, created: isoDay(cs.history[cs.history.length - 1][1]), insurer: { display: c.plan } };
  if (cs.fsm === "APPROVED") Object.assign(response, { outcome: "complete", disposition: "Certified in total", preAuthRef: req.ref });
  else if (cs.fsm === "DENIED" || cs.fsm === "APPEAL") Object.assign(response, { outcome: "complete", disposition: `Not certified: ${cs.denial}` });
  else Object.assign(response, { outcome: "queued", disposition: "Pended for payer review" });
  return {
    submit: {
      Claim: claim, Patient: patient,
      Condition: { resourceType: "Condition", id: "dx", clinicalStatus: { coding: [{ code: "active" }] }, verificationStatus: { coding: [{ code: "confirmed" }] }, code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10-cm", code: req.dx.code, display: req.dx.label }] }, subject: { reference: pid } },
      ...(req.prior && { MedicationRequest: { resourceType: "MedicationRequest", id: "prior", status: "completed", intent: "order", medicationCodeableConcept: { text: req.prior.name, ...(req.prior.rxnorm && { coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: req.prior.rxnorm, display: req.prior.name }] }) }, subject: { reference: pid }, note: [{ text: req.prior.note }] } }),
      ...(lab && { Observation: { resourceType: "Observation", id: "hba1c", status: "final", category: [{ coding: [{ code: "laboratory" }] }], code: { coding: [{ system: "http://loinc.org", code: "4548-4", display: "HbA1c" }] }, subject: { reference: pid }, effectiveDateTime: lab.date, valueQuantity: { value: Number(lab.value), unit: "%", system: "http://unitsofmeasure.org", code: "%" } } }),
      QuestionnaireResponse: {
        resourceType: "QuestionnaireResponse", id: "dtr", status: attested ? "completed" : "in-progress", subject: { reference: pid },
        item: cs.criteria.map((k) => ({ linkId: k.id, text: k.title, answer: isDone(k) ? [k.id === "c4" ? { valueString: attested.rationale } : { valueBoolean: true }] : [] })),
      },
    },
    inquire: sent ? { ClaimResponse: response, Claim: { ...claim, supportingInfo: undefined } } : { Claim: { ...claim, supportingInfo: undefined } },
    sent,
  };
}
