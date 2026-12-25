import { MAIN } from "../data/requests.js";
import { isDone } from "../state/reducer.js";

/* The guided path follows the case itself, so it stays right whichever button the visitor uses.
   `target` is the element to pulse: a criterion (c1 to c4) or the panel footer. `fax` is the fax to work on in Faxes. */
export const GUIDE_STEPS = 6;

export function guideStep(s, requestId, patientId) {
  const cs = s.cases[MAIN];
  if (requestId !== MAIN) {
    const begun = s.queue.some((q) => q.id === "OUT-201");
    if (!patientId && !begun) return { n: 1, open: true, text: "Start with Maya Alvarez. The payer rejected the claim for her Mounjaro." };
    return { other: true, text: begun ? "Go back to Maya Alvarez to carry on with her Mounjaro request." : "Look around, or open Maya Alvarez to follow the six steps." };
  }
  const out = s.queue.find((q) => q.id === "OUT-201");
  const reply = s.queue.some((q) => q.id === "FAX-202");
  switch (cs.fsm) {
    case "READY_TO_SUBMIT":
      return { n: 5, target: "footer", text: "All payer criteria are met. Submit the request." };
    case "SUBMITTED":
      return { n: 5, wait: true, text: "Submitted. Waiting for payer receipt." };
    case "PENDING_PAYER":
      return { n: 6, target: "footer", text: "Simulate the payer: approve the request, or deny it to see the appeal." };
    case "DENIED":
      return { n: 6, target: "footer", text: "Denied. Start the appeal with the documentation already on file." };
    case "APPROVED":
      return { end: true, text: "Approved. Next, open any medication, result or encounter, or start a prior authorization from another patient's medication." };
    case "APPEAL":
      return { end: true, text: "Appeal started. Reset the demo to try the approval, or open the audit log to see every step." };
    default:
  }
  if (isDone(cs.criteria[2])) return { n: 4, target: "footer", text: "Only the prescriber attestation is left. Choose the clinical rationale and sign." };
  if (reply) return { n: 3, fax: "FAX-202", text: "The clinic replied with a current HbA1c. Attach it to the prior authorization." };
  if (out && out.disposition === "DELIVERED") return { n: 2, fax: "OUT-201", text: "The clinic has the request. Simulate its reply in Faxes." };
  if (out) return { n: 2, wait: true, text: "Sending the request to the clinic." };
  return { n: 1, target: "c3", text: "Mounjaro was rejected because the HbA1c on file is over 90 days old. Request a new result from the clinic." };
}
