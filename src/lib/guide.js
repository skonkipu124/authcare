import { MAIN } from "../data/requests.js";
import { isDone } from "../state/reducer.js";

/* The guided path follows the case itself, so it stays right whichever button the visitor uses.
   `target` is the element to pulse: a criterion (c1 to c4) or the panel footer. */
export const GUIDE_STEPS = 6;

export function guideStep(s, requestId, patientId) {
  const cs = s.cases[MAIN];
  if (requestId !== MAIN) {
    const begun = s.queue.some((q) => q.id === "OUT-201");
    if (!patientId && !begun) return { n: 1, open: true, text: "Start with Maya Alvarez. The insurer rejected her Mounjaro." };
    return { other: true, text: begun ? "Go back to Maya Alvarez to carry on with her Mounjaro request." : "Look around, or open Maya Alvarez to follow the six steps." };
  }
  const out = s.queue.find((q) => q.id === "OUT-201");
  const reply = s.queue.some((q) => q.id === "FAX-202");
  switch (cs.fsm) {
    case "READY_TO_SUBMIT":
      return { n: 5, target: "footer", text: "Everything the insurer asked for is ready. Submit the request." };
    case "SUBMITTED":
      return { n: 5, wait: true, text: "Submitted. Waiting for the insurer to receive it." };
    case "PENDING_PAYER":
      return { n: 6, target: "footer", text: "Play the insurer: approve the request, or deny it to see the appeal." };
    case "DENIED":
      return { n: 6, target: "footer", text: "Denied. Start the appeal with the information already collected." };
    case "APPROVED":
      return { end: true, text: "Approved. Next, open any medication, test or visit, or start a request from another patient's medication." };
    case "APPEAL":
      return { end: true, text: "Appeal opened. Reset the demo to try the approval, or open the activity log to see every step." };
    default:
  }
  if (isDone(cs.criteria[2])) return { n: 4, target: "footer", text: "Only the prescriber's reason is left. Open it, choose a reason and sign." };
  if (reply) return { n: 3, target: "c3", text: "The clinic replied with a current HbA1c. Add it to the request." };
  if (out && out.disposition === "DELIVERED") return { n: 2, target: "c3", text: "The clinic has the request. Play its reply." };
  if (out) return { n: 2, wait: true, text: "Sending the request to the clinic." };
  return { n: 1, target: "c3", text: "Maya's Mounjaro was rejected because her HbA1c test is too old. Ask the clinic for a new one." };
}
