import { MAIN } from "../data/requests.js";
import { isDone } from "../state/reducer.js";
import { followUps } from "./worklist.js";

/* The guided path follows the case itself, so it stays right whichever button the visitor uses.
   `target` is the element to pulse: a criterion (c1 to c4) or the panel footer. `fax` is the fax to work on in Faxes. */
export const GUIDE_STEPS = 7;

export function guideStep(s, requestId, patientId) {
  const cs = s.cases[MAIN];
  if (requestId !== MAIN) {
    const begun = s.queue.some((q) => q.id === "OUT-201");
    if (!patientId && !begun) return { n: 1, open: true, text: "Start with Maya Alvarez. Her Mounjaro needs prior authorization." };
    if (cs.fsm === "APPROVED" && followUps(cs).every((f) => f.at)) return { end: true, text: "Maya's request is closed. Filter the patients by Needs action to pick up the next one." };
    return { other: true, text: begun ? "Go back to Maya Alvarez to carry on with her Mounjaro request." : "Look around, or open Maya Alvarez to follow the seven steps." };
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
      return { n: 6, target: "footer", text: "Denied. Request a peer-to-peer review, or start the appeal." };
    case "APPROVED":
      if (followUps(cs).some((f) => !f.at)) return { n: 7, target: "footer", text: "Approved. Notify the pharmacy and the patient to close the request." };
      return { end: true, text: "Approved, and everyone is notified. Next, filter the patients by Needs action and pick up another request." };
    case "APPEAL":
      return { end: true, text: "Appeal started. Reset the demo to try the approval, or open the audit log to see every step." };
    default:
  }
  if (isDone(cs.criteria[2])) return { n: 4, target: "footer", text: "Only the provider attestation is left. Choose the clinical rationale and sign." };
  if (reply) return { n: 3, fax: "FAX-202", text: "The lab replied with a current HbA1c. Attach it to the prior authorization." };
  if (out && out.disposition === "DELIVERED") return { n: 2, fax: "OUT-201", text: "The lab has the request. Simulate its reply in Faxes." };
  if (out) return { n: 2, wait: true, text: "Sending the request to the lab." };
  return { n: 1, target: "c3", text: "The HbA1c on file is over 90 days old. Request the new result from the outside lab." };
}
