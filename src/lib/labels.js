/* Tones and readable labels */
/* 3px semantic bar on the left edge of a flat row. */
export const bar = (t, name) => ({ borderLeft: `3px solid ${name ? t.edge[name] : "transparent"}` });

/* Plain names for the codes used in state, the FHIR data and the activity log. */
const LABEL = {
  FAX_RX: "Prescription", INSURANCE_AUDIT: "Insurance audit", PA_CORRESPONDENCE: "Prior authorization", REFILL_REQUEST: "Refill request", PROMOTIONAL_SPAM: "Advertising",
  AUTO_FILLED: "Done", ATTESTED: "Signed", MISSING_DOC: "Missing", NEEDS_CLINICAL_ATTESTATION: "Needs signature", ATTACHED_TO_PA: "Added to prior authorization", FAILED_FAX: "Failed",
  WAITING_ON_CLINIC: "Waiting for the clinic", RESOLVED: "Done", IN_PROGRESS: "Being checked", CLAIMED: "Assigned to you", UNCLAIMED: "Not assigned",
  MISSING_DOCS: "Missing information", READY_TO_SUBMIT: "Ready to submit", PENDING_PAYER: "With the insurer", APPEAL: "Appeal started", ON_FILE: "On file",
};
export const human = (code) => LABEL[code] || code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, " ");

export const tone = (t, name) => ({
  ok: { color: t.ok, backgroundColor: t.okBg }, gap: { color: t.gap, backgroundColor: t.gapBg }, bad: { color: t.badInk, backgroundColor: t.badFill },
  info: { color: t.info, backgroundColor: t.infoBg }, accent: { color: t.accent, backgroundColor: t.accentBg }, plain: { color: t.text2, backgroundColor: t.sub },
}[name]);

export const STEPS = ["DRAFT", "MISSING_DOCS", "READY_TO_SUBMIT", "SUBMITTED", "PENDING_PAYER", "DECISION"];
export const STEP_LABEL = { DRAFT: "Draft", MISSING_DOCS: "Missing info", READY_TO_SUBMIT: "Ready", SUBMITTED: "Sent", PENDING_PAYER: "In review", APPROVED: "Approved", DENIED: "Denied", APPEAL: "Appeal", DECISION: "Decision" };
export const FSM_TONE = { DRAFT: "plain", MISSING_DOCS: "gap", READY_TO_SUBMIT: "info", SUBMITTED: "info", PENDING_PAYER: "info", APPROVED: "ok", DENIED: "bad", APPEAL: "gap" };
/* How each step reads in a patient's history. */
export const STEP_NEWS = { DRAFT: "Prior authorization started", MISSING_DOCS: "Prior authorization needs more information", READY_TO_SUBMIT: "Prior authorization signed and ready", SUBMITTED: "Prior authorization sent", PENDING_PAYER: "Insurer is reviewing", APPROVED: "Prior authorization approved", DENIED: "Prior authorization denied", APPEAL: "Appeal started" };
export const ROLE = { "System OCR": "AuthCare", "FHIR Adapter": "AuthCare", Tech: "Staff", Prescriber: "Prescriber" };
