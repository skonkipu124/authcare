import { isoDay } from "./time.js";
import { PRESCRIBER } from "../data/fixtures.js";
import { isDone } from "../state/reducer.js";

/* FHIR preview builder (reflects live case state) */
export function buildFhir(c, cs) {
  const pid = `Patient/${c.mrn}`;
  const lab = cs.criteria[2].lab;
  const drug = { text: c.order.name, coding: [] };
  if (c.order.rxnorm) drug.coding.push({ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: c.order.rxnorm });
  if (c.order.ndc) drug.coding.push({ system: "http://hl7.org/fhir/sid/ndc", code: c.order.ndc });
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
    diagnosis: [{ sequence: 1, diagnosisReference: { reference: "Condition/t2dm" } }],
    supportingInfo: [
      { sequence: 1, category: { text: "Step therapy" }, valueReference: { reference: "MedicationRequest/metformin" } },
      { sequence: 2, category: { text: "Lab" }, valueReference: { reference: "Observation/hba1c" } },
      { sequence: 3, category: { text: "Attestation" }, valueReference: { reference: "QuestionnaireResponse/dtr" } }],
    insurance: [{ sequence: 1, focal: true, coverage: { display: `${c.plan} • ${c.grp}` } }],
    item: [{ sequence: 1, productOrService: drug, quantity: { value: c.order.qtyValue } }],
  };
  const sent = ["SUBMITTED", "PENDING_PAYER", "APPROVED", "DENIED", "APPEAL"].includes(cs.fsm);
  const response = { resourceType: "ClaimResponse", status: "active", use: "preauthorization", patient: { reference: pid }, created: isoDay(cs.history[cs.history.length - 1][1]), insurer: { display: c.plan } };
  if (cs.fsm === "APPROVED") Object.assign(response, { outcome: "complete", disposition: "Certified in total", preAuthRef: "AUTH-DEMO-2207" });
  else if (cs.fsm === "DENIED" || cs.fsm === "APPEAL") Object.assign(response, { outcome: "complete", disposition: `Not certified: ${cs.denial}` });
  else Object.assign(response, { outcome: "queued", disposition: "Pended for payer review" });
  return {
    submit: {
      Claim: claim, Patient: patient,
      Condition: { resourceType: "Condition", id: "t2dm", clinicalStatus: { coding: [{ code: "active" }] }, verificationStatus: { coding: [{ code: "confirmed" }] }, code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10-cm", code: "E11.65", display: "Type 2 diabetes mellitus with hyperglycemia" }] }, subject: { reference: pid } },
      MedicationRequest: { resourceType: "MedicationRequest", id: "metformin", status: "completed", intent: "order", medicationCodeableConcept: { coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: "861004", display: "Metformin HCl 1000 mg Oral Tablet" }] }, subject: { reference: pid }, note: [{ text: c.fillNote }] },
      Observation: { resourceType: "Observation", id: "hba1c", status: "final", category: [{ coding: [{ code: "laboratory" }] }], code: { coding: [{ system: "http://loinc.org", code: "4548-4", display: "HbA1c" }] }, subject: { reference: pid }, effectiveDateTime: lab.date, valueQuantity: { value: Number(lab.value), unit: "%", system: "http://unitsofmeasure.org", code: "%" } },
      QuestionnaireResponse: {
        resourceType: "QuestionnaireResponse", id: "dtr", status: attested ? "completed" : "in-progress", subject: { reference: pid },
        item: cs.criteria.map((k) => ({ linkId: k.id, text: k.title, answer: isDone(k) ? [k.id === "c4" ? { valueString: attested.rationale } : { valueBoolean: true }] : [] })),
      },
    },
    inquire: sent ? { ClaimResponse: response, Claim: { ...claim, supportingInfo: undefined } } : { Claim: { ...claim, supportingInfo: undefined } },
    sent,
  };
}
