import { MAIN } from "../data/requests.js";
import { REPLIES } from "../data/fixtures.js";
import { isDone } from "../state/reducer.js";
import { human } from "./labels.js";
import { coverageOf, requestsOf } from "./records.js";
import { addDays, clockTime, daysOld, isoDay, niceDay } from "./time.js";

/* What a specialist has to do next on each request. The list, its filters and the footer all read this. */
export const RENEW_WITHIN = 60;
/* The levels of work, most pressing first. Each has one color on every screen: red, blue, orange, gray and green. */
export const LEVELS = [["urgent", "Urgent", "bad"], ["ready", "Ready to submit", "info"], ["work", "Needs work", "gap"], ["wait", "Waiting", "plain"], ["done", "Complete", "ok"]];
export const WORK_FILTERS = [["all", "All"], ...LEVELS];
const ORDER = LEVELS.map(([k]) => k);
export const levelTone = (level) => (LEVELS.find(([k]) => k === level) || [])[2];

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
  const to = (level, text) => ({ level, text });
  const act = (text) => to("work", text);
  const days = (step) => { const n = daysOld(isoDay(lastAt(cs, step)), now); return n ? `${n} ${n === 1 ? "day" : "days"}` : "today"; };
  switch (cs.fsm) {
    case "READY_TO_SUBMIT": return to("ready", "Submit to payer");
    case "SUBMITTED": case "PENDING_PAYER":
      return infoRequest(s, cs.id) ? to("urgent", "Respond to payer today") : to("wait", `Submitted ${days("SUBMITTED")}${days("SUBMITTED") === "today" ? "" : " ago"}`);
    case "DENIED": return cs.p2p === "REQUESTED" ? to("wait", "Peer-to-peer requested") : act(`Appeal by ${niceDay(appealBy(s, cs))}`);
    case "APPEAL": return to("wait", `Appeal sent ${days("APPEAL")}${days("APPEAL") === "today" ? "" : " ago"}`);
    case "APPROVED": {
      const open = followUps(cs).filter((f) => !f.at);
      const auth = authOf(cs, now);
      if (open.length) return act(open[0].label);
      return renewalDue(cs, now) ? act(`Renew by ${niceDay(auth.to)}`) : to("done", `Valid through ${niceDay(auth.to)}`);
    }
    default: {
      const c = cs.criteria.find((k) => !isDone(k));
      if (!c || c.id === "c4") return act("Get provider signature");
      const reply = c.fax && REPLIES[c.fax] && s.queue.some((q) => q.id === REPLIES[c.fax].item.id);
      if (reply) return act("Attach the reply");
      return c.fax && s.queue.some((q) => q.id === c.fax) ? to("wait", "Records requested") : act(`Missing: ${c.title}`);
    }
  }
}

/* The color and words for a request, the same wherever it is listed. */
export function requestStatus(s, cs, now) {
  const { level } = nextStep(s, cs, now);
  const label = level === "urgent" ? "Information requested" : cs.fsm === "MISSING_DOCS" && level === "wait" ? "Awaiting records" : renewalDue(cs, now) && followUps(cs).every((f) => f.at) ? "Renewal due" : human(cs.fsm);
  return [levelTone(level), label];
}

/* What finishing the next step takes, in one sentence. */
function howTo(s, cs, now) {
  const ask = infoRequest(s, cs.id);
  switch (cs.fsm) {
    case "READY_TO_SUBMIT": return "All 4 criteria are met.";
    case "SUBMITTED": case "PENDING_PAYER": return ask ? `The payer asked for more information. Send it by ${clockTime(ask.deadline)}.` : "Nothing to do until the payer decides.";
    case "DENIED": return cs.p2p === "REQUESTED" ? "Record the outcome of the peer-to-peer." : `Denied: ${cs.denied}. ${cs.p2p ? "Start an appeal." : "Request a peer-to-peer or start an appeal."}`;
    case "APPEAL": return "Nothing to do until the payer decides.";
    case "APPROVED": {
      const open = followUps(cs).filter((f) => !f.at).map((f) => f.label.toLowerCase());
      if (open.length) return `Approved. To close it: ${open.join(", then ")}.`;
      return renewalDue(cs, now) ? `The approval ends in ${authOf(cs, now).left} days.` : "Complete. Nothing left to do.";
    }
    default: {
      const c = cs.criteria.find((k) => !isDone(k));
      return !c || c.id === "c4" ? "The other 3 criteria are met." : c.why || c.rule;
    }
  }
}

/* Every patient's requests by level, the most pressing first. Within a level, missing documents come before approvals to close,
   and what has a later date comes last. An expedited request goes before others of its kind. */
export function worklist(s, now) {
  const rank = (cs) => (["MISSING_DOCS", "DRAFT"].includes(cs.fsm) ? 0 : cs.fsm === "APPROVED" && followUps(cs).some((f) => !f.at) ? 1 : 2);
  const due = (cs) => (cs.fsm === "DENIED" ? appealBy(s, cs) : cs.fsm === "APPROVED" ? authOf(cs, now).to : isoDay(cs.history[0][1]));
  return Object.values(s.cases).filter((cs) => !s.records[cs.patient].removed)
    .map((cs) => ({ cs, ...nextStep(s, cs, now), how: howTo(s, cs, now), rank: rank(cs), due: due(cs) }))
    .sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || a.rank - b.rank || (b.cs.priority === "expedited") - (a.cs.priority === "expedited") || a.due.localeCompare(b.due));
}

/* The request to show first for a patient: the most pressing one, unless a level is asked for. */
export function relevantRequest(s, pid, now, level) {
  const mine = requestsOf(s.cases, pid).map((cs) => ({ id: cs.id, level: nextStep(s, cs, now).level }));
  if (level && level !== "all") return (mine.find((r) => r.level === level) || {}).id || null;
  if (mine.some((r) => r.id === MAIN)) return MAIN;
  return (ORDER.map((k) => mine.find((r) => r.level === k)).find(Boolean) || {}).id || null;
}
/* A patient with no requests has nothing left to do, so they count as complete. */
export const inLevel = (s, pid, now, level) => level === "all" || !!relevantRequest(s, pid, now, level) || (level === "done" && !requestsOf(s.cases, pid).length);
