/* Tones and readable labels */
/* 3px semantic bar on the left edge of a flat row. */
export const bar = (t, name) => ({ borderLeft: `3px solid ${name ? t.edge[name] : "transparent"}` });

/* Plain names for the codes used in state, the FHIR data and the audit log. */
const LABEL = {
  MEDICAL_RECORDS: "Medical records", PAYER_REQUEST: "Payer request", DETERMINATION: "Payer determination", NOTICE: "Approval notice", PA_CORRESPONDENCE: "Prior authorization", PATIENT_CALL: "Patient call", PROMOTIONAL_SPAM: "Advertising",
  AUTO_FILLED: "Met", ATTESTED: "Signed", MISSING_DOC: "Not met", NEEDS_CLINICAL_ATTESTATION: "Signature needed", ATTACHED_TO_PA: "Attached to prior authorization", FAILED_FAX: "Failed",
  WAITING_ON_CLINIC: "Awaiting reply", RESOLVED: "Complete", IN_PROGRESS: "In review", CLAIMED: "Assigned to you", UNCLAIMED: "Unassigned",
  MISSING_DOCS: "Documentation needed", READY_TO_SUBMIT: "Ready to submit", PENDING_PAYER: "Pending payer review", APPEAL: "In appeal", ON_FILE: "On file",
};
export const human = (code) => LABEL[code] || code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, " ");

export const tone = (t, name) => ({
  ok: { color: t.ok, backgroundColor: t.okBg }, gap: { color: t.gap, backgroundColor: t.gapBg }, bad: { color: t.badInk, backgroundColor: t.badFill },
  info: { color: t.info, backgroundColor: t.infoBg }, accent: { color: t.accent, backgroundColor: t.accentBg }, plain: { color: t.text2, backgroundColor: t.sub },
}[name]);

export const STEPS = ["DRAFT", "MISSING_DOCS", "READY_TO_SUBMIT", "SUBMITTED", "PENDING_PAYER", "DECISION"];
export const STEP_LABEL = { DRAFT: "Draft", MISSING_DOCS: "Docs needed", READY_TO_SUBMIT: "Ready", SUBMITTED: "Submitted", PENDING_PAYER: "Pending", APPROVED: "Approved", DENIED: "Denied", APPEAL: "Appeal", DECISION: "Decision" };
export const FSM_TONE = { DRAFT: "plain", MISSING_DOCS: "gap", READY_TO_SUBMIT: "info", SUBMITTED: "info", PENDING_PAYER: "info", APPROVED: "ok", DENIED: "bad", APPEAL: "gap" };
/* How each step reads in a patient's history. */
export const STEP_NEWS = { DRAFT: "Prior authorization started", MISSING_DOCS: "Prior authorization needs documentation", READY_TO_SUBMIT: "Prior authorization ready to submit", SUBMITTED: "Prior authorization submitted", PENDING_PAYER: "Prior authorization pending with payer", APPROVED: "Prior authorization approved", DENIED: "Prior authorization denied", APPEAL: "Appeal started" };
export const ROLE = { "System OCR": "System", "FHIR Adapter": "System", Tech: "PA specialist", Prescriber: "Provider" };
