import { MAIN } from "../data/requests.js";
import { REPLIES } from "../data/fixtures.js";
import { isDone } from "../state/reducer.js";
import { coverageOf, requestsOf } from "./records.js";
import { addDays, daysOld, isoDay, niceDay } from "./time.js";

/* What a specialist has to do next on each request. The list, its filters and the footer all read this. */
export const RENEW_WITHIN = 60;
export const WORK_FILTERS = [["all", "All"], ["action", "Needs action"], ["payer", "With payer"], ["approved", "Approved"]];

const lastAt = (cs, step) => cs.history.reduce((at, [s, t]) => (s === step ? t : at), null);

/* The approval in force, also while its renewal is being prepared. */
export function authOf(cs, now) {
  const at = lastAt(cs, "APPROVED");
  if (!at) return null;
  const from = isoDay(at);
  const to = addDays(from, cs.term);
  return { number: cs.authNo, from, to, left: -daysOld(to, now) };
}
export const renewalDue = (cs, now) => cs.fsm === "APPROVED" && !cs.service && authOf(cs, now).left <= RENEW_WITHIN;

/* Days to appeal, counted from the denial: 180 for most health plans, 65 for a Medicare drug plan. */
export function appealBy(s, cs) {
  const plan = coverageOf(s.records, cs.patient);
  const at = lastAt(cs, "DENIED");
  return at && addDays(isoDay(at), plan && /medicare/i.test(plan.name) ? 65 : 180);
}

/* A payer's open question about a request that is under review. */
export const infoRequest = (s, id) => s.queue.find((q) => q.asks === id && q.status !== "RESOLVED");

/* The two people to tell once a request is approved. */
export const followUps = (cs) => [
  cs.service ? ["scheduling", "Release to scheduling", "Released to scheduling"] : ["pharmacy", "Notify pharmacy", "Pharmacy notified"],
  ["patient", "Notify patient", "Patient notified"],
].map(([who, label, done]) => ({ who, label, done, at: cs.told[who] || null }));

export function nextStep(s, cs, now) {
  const act = (text) => ({ group: "action", text });
  const days = (step) => { const n = daysOld(isoDay(lastAt(cs, step)), now); return n ? `${n} ${n === 1 ? "day" : "days"}` : "today"; };
  switch (cs.fsm) {
    case "READY_TO_SUBMIT": return act("Submit to payer");
    case "SUBMITTED": case "PENDING_PAYER":
      return infoRequest(s, cs.id) ? act("Respond to payer today") : { group: "payer", text: `Submitted ${days("SUBMITTED")}${days("SUBMITTED") === "today" ? "" : " ago"}` };
    case "DENIED": return act(cs.p2p === "REQUESTED" ? "Peer-to-peer requested" : `Appeal by ${niceDay(appealBy(s, cs))}`);
    case "APPEAL": return { group: "payer", text: `Appeal sent ${days("APPEAL")}${days("APPEAL") === "today" ? "" : " ago"}` };
    case "APPROVED": {
      const open = followUps(cs).filter((f) => !f.at);
      const auth = authOf(cs, now);
      if (open.length) return act(open[0].label);
      return renewalDue(cs, now) ? act(`Renew by ${niceDay(auth.to)}`) : { group: "approved", text: `Valid through ${niceDay(auth.to)}` };
    }
    default: {
      const c = cs.criteria.find((k) => !isDone(k));
      if (!c || c.id === "c4") return act("Get provider signature");
      const reply = c.fax && REPLIES[c.fax] && s.queue.some((q) => q.id === REPLIES[c.fax].item.id);
      if (reply) return act("Attach the reply");
      return act(c.fax && s.queue.some((q) => q.id === c.fax) ? "Records requested" : `Missing: ${c.title}`);
    }
  }
}

/* The request to show first for a patient: one that needs action, then one with the payer, then the rest. */
export function relevantRequest(s, pid, now, group) {
  const mine = requestsOf(s.cases, pid).map((cs) => ({ id: cs.id, group: nextStep(s, cs, now).group }));
  if (group && group !== "all") return (mine.find((r) => r.group === group) || {}).id || null;
  if (mine.some((r) => r.id === MAIN)) return MAIN;
  return (["action", "payer", "approved"].map((g) => mine.find((r) => r.group === g)).find(Boolean) || {}).id || null;
}
