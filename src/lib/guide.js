import { isDone } from "../state/reducer.js";

/* The guided path follows the case itself, so it stays right whichever button the visitor uses.
   `target` is the element to pulse: a criterion (c1 to c4) or the panel footer. */
export const GUIDE_STEPS = 6;

export function guideStep(s, caseId) {
  if (caseId !== "case-glp1") return { other: true, text: "Marcus Chen's case is already approved. Maya Alvarez's case is the one to work through." };
  const cs = s.cases[caseId];
  const out = s.queue.find((q) => q.id === "OUT-201");
  const reply = s.queue.some((q) => q.id === "FAX-202");
  switch (cs.fsm) {
    case "READY_TO_SUBMIT":
      return { n: 5, target: "footer", text: "Everything the payer asked for is in place. Submit the PA." };
    case "SUBMITTED":
      return { n: 5, wait: true, text: "Submitted. Waiting for the payer to acknowledge it." };
    case "PENDING_PAYER":
      return { n: 6, target: "footer", text: "Play the payer: approve the request, or deny it to see the appeal." };
    case "DENIED":
      return { n: 6, target: "footer", text: "Denied. Start the appeal with the evidence already in the packet." };
    case "APPROVED":
      return { end: true, text: "Approved. Next, try Phase 2, open the audit log, or verify the smudged fax in the queue." };
    case "APPEAL":
      return { end: true, text: "Appeal opened. Reset the demo to try the approval, or open the audit log to see every step." };
    default:
  }
  if (isDone(cs.criteria[2])) return { n: 4, target: "footer", text: "Only clinical judgment is left. Send it to the prescriber, then choose a rationale and sign." };
  if (reply) return { n: 3, target: "c3", text: "The clinic replied with a current HbA1c. Attach it to the prior authorization." };
  if (out && out.disposition === "DELIVERED") return { n: 2, target: "c3", text: "The clinic has the request. Simulate its reply." };
  if (out) return { n: 2, wait: true, text: "Sending the request to the clinic." };
  return { n: 1, target: "c3", text: "Maya's Mounjaro claim was rejected because her HbA1c is out of date. Request a new lab." };
}
