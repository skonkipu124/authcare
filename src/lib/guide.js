import { MAIN } from "../data/requests.js";
import { isDone } from "../state/reducer.js";
import { followUps } from "./worklist.js";

/* The guided path follows the case itself, so it stays right whichever button the visitor uses.
   `target` is the element to pulse: a criterion (c1 to c4), the appeal or the panel footer. `fax` is the fax to work on in Faxes.
   `view` is the other view to switch to, the provider's or the specialist's. */
export const GUIDE_STEPS = 8;

export function guideStep(s, requestId, patientId, view = "specialist") {
  const cs = s.cases[MAIN];
  const signing = cs.toSign || (cs.appeal && cs.appeal.toSign);
  if (view === "provider") {
    if (signing) return { n: cs.toSign ? 5 : 7, text: cs.toSign ? "You are Dr. Okafor now. Check the evidence, choose the clinical rationale and sign." : "You are Dr. Okafor now. Read Maya's appeal letter and sign it." };
    return { other: true, view: "specialist", text: "This is what a provider sees: only what needs their signature." };
  }
  if (requestId !== MAIN) {
    const begun = s.queue.some((q) => q.id === "OUT-201");
    if (!patientId && !begun) return { n: 1, open: true, text: "Follow Maya Alvarez from a missing lab result to an approval." };
    if (cs.fsm === "APPROVED" && followUps(cs).every((f) => f.at)) return { end: true, text: "Maya's request is closed. The next patient to work on is at the top of the list." };
    return { other: true, text: begun ? "Go back to Maya Alvarez to carry on with her Mounjaro request." : `Look around, or open Maya Alvarez to follow the ${GUIDE_STEPS} steps.` };
  }
  const out = s.queue.find((q) => q.id === "OUT-201");
  const reply = s.queue.some((q) => q.id === "FAX-202");
  switch (cs.fsm) {
    case "READY_TO_SUBMIT":
      return { n: 6, target: "footer", text: "Signed, and all payer criteria are met. Submit the request." };
    case "SUBMITTED":
      return { n: 6, wait: true, text: "Submitted. Waiting for payer receipt." };
    case "PENDING_PAYER":
      return { n: 7, target: "footer", text: "Simulate the payer: approve the request, or deny it to work on an appeal." };
    case "DENIED":
      if (cs.final) return { end: true, text: "The appeal was turned down. Reset the demo to try the approval." };
      if (signing) return { n: 7, view: "provider", text: "The appeal letter is with Dr. Okafor. Switch to the provider view to sign it." };
      if (cs.appeal) return cs.appeal.signed ? { n: 7, target: "footer", text: "The letter is signed. Send the appeal to the payer." } : { n: 7, target: "appeal", text: "Check the letter, choose what to enclose, then send it to Dr. Okafor to sign." };
      return { n: 7, target: "footer", text: "Denied. See which criterion the payer turned down, then start an appeal or request a peer-to-peer." };
    case "APPEAL":
      return { n: 7, target: "footer", text: "The appeal is with the payer. Simulate the decision." };
    case "APPROVED":
      if (followUps(cs).some((f) => !f.at)) return { n: 8, target: "footer", text: "Approved. Notify the pharmacy and the patient to close the request." };
      return { end: true, text: "Approved, and everyone is notified. Close the patient, and the next one to work on is at the top." };
    default:
  }
  if (cs.toSign) return { n: 5, view: "provider", text: "Only the provider can sign. Switch to Dr. Okafor's view to do it." };
  if (isDone(cs.criteria[2])) return { n: 4, target: "c4", text: "Only the provider attestation is left. Send the request to Dr. Okafor." };
  if (reply) return { n: 3, fax: "FAX-202", text: "The lab replied. Compare the result with the payer criterion, then attach it." };
  if (out && out.disposition === "DELIVERED") return { n: 2, fax: "OUT-201", text: "The lab has the request. Simulate its reply in Faxes." };
  if (out) return { n: 2, wait: true, text: "Sending the request to the lab." };
  return { n: 1, target: "c3", text: "The HbA1c on file is over 90 days old. Request the new result from the outside lab." };
}
