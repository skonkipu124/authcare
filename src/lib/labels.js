/* Tones and readable labels */
/* 3px semantic bar on the left edge of a flat row. */
export const bar = (t, name) => ({ borderLeft: `3px solid ${name ? tone(t, name).color : "transparent"}` });

/* Readable names for enum codes. The codes stay in chip tooltips, the FHIR JSON and the audit log. */
const LABEL = {
  FAX_RX: "Rx order", INSURANCE_AUDIT: "Insurance audit", PA_CORRESPONDENCE: "PA correspondence", REFILL_REQUEST: "Refill request", PROMOTIONAL_SPAM: "Promotional",
  AUTO_FILLED: "Auto-filled", MISSING_DOC: "Missing document", NEEDS_CLINICAL_ATTESTATION: "Needs attestation", ATTACHED_TO_PA: "Attached to PA", FAILED_FAX: "Failed", PENDING_PAYER: "Pending payer",
};
/* Solid tag color for each document category. */
export const CAT_TAG = { FAX_RX: "accent", PA_CORRESPONDENCE: "violet", INSURANCE_AUDIT: "slate", REFILL_REQUEST: "ok", PROMOTIONAL_SPAM: "slate" };
export const human = (code) => LABEL[code] || code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, " ");

export const tone = (t, name) => ({
  ok: { color: t.ok, backgroundColor: t.okBg }, gap: { color: t.gap, backgroundColor: t.gapBg }, bad: { color: t.bad, backgroundColor: t.badBg },
  info: { color: t.info, backgroundColor: t.infoBg }, accent: { color: t.accent, backgroundColor: t.accentBg }, plain: { color: t.text2, backgroundColor: t.sub },
}[name]);

export const STEPS = ["DRAFT", "MISSING_DOCS", "READY_TO_SUBMIT", "SUBMITTED", "PENDING_PAYER", "DECISION"];
export const STEP_LABEL = { DRAFT: "Draft", MISSING_DOCS: "Missing docs", READY_TO_SUBMIT: "Ready to submit", SUBMITTED: "Submitted", PENDING_PAYER: "Pending payer", APPROVED: "Approved", DENIED: "Denied", APPEAL: "Appeal", DECISION: "Decision" };
export const FSM_TONE = { DRAFT: "plain", MISSING_DOCS: "gap", READY_TO_SUBMIT: "accent", SUBMITTED: "info", PENDING_PAYER: "info", APPROVED: "ok", DENIED: "bad", APPEAL: "gap" };
