import { MAIN } from "../data/requests.js";
import { REPLIES } from "../data/fixtures.js";
import { isDone } from "../state/reducer.js";
import { human } from "./labels.js";
import { providerOf } from "./appeal.js";
import { coverageOf, orderOf, requestsOf } from "./records.js";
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

/* When to expect the payer's answer, or the later date the payer gave on a call. Medicare drug plans have 72 hours, 24 if expedited, and
   7 days for an appeal, 72 hours if expedited. The rest are demo values: 7 days, 3 if expedited, and 30 for an appeal, 3 if expedited. */
export function decisionDue(s, cs) {
  if (!["SUBMITTED", "PENDING_PAYER", "APPEAL"].includes(cs.fsm)) return null;
  if (cs.calls.length) return cs.calls[0].next;
  const plan = coverageOf(s.records, cs.patient);
  const partD = !cs.service && plan && /medicare/i.test(plan.name);
  const [standard, expedited] = cs.fsm === "APPEAL" ? [partD ? 7 : 30, 3] : partD ? [3, 1] : [7, 3];
  const days = cs.priority === "expedited" ? expedited : standard;
  return addDays(isoDay(lastAt(cs, cs.fsm === "APPEAL" ? "APPEAL" : "SUBMITTED")), days);
}
export const overdue = (s, cs, now) => { const due = decisionDue(s, cs); return !!due && due < isoDay(now); };

/* The surgery, infusion or scan a request is for, while it is still ahead. `soon` moves the request up its list. */
export const SOON = 14;
export function plannedFor(s, cs, now) {
  const { planned, event } = orderOf(s.records, cs);
  const left = planned ? -daysOld(planned, now) : -1;
  return left < 0 ? null : { day: planned, event, soon: left <= SOON, text: `${event} ${niceDay(planned)}` };
}
/* The provider has had a request since an earlier day, the date is close, and nobody has asked about it today. */
export const needsReminder = (s, cs, now) => {
  const plan = plannedFor(s, cs, now);
  const asked = Math.max(cs.toSign || 0, cs.reminded || 0);
  return !!cs.toSign && !!plan && plan.soon && isoDay(asked) < isoDay(now);
};

/* Who to tell once a request is decided for good. */
export const followUps = (cs) => (cs.final ? [["patient", "Tell patient about external review", "Patient told about external review"]] : [
  cs.service ? ["scheduling", "Release to scheduling", "Released to scheduling"] : ["pharmacy", "Notify pharmacy", "Pharmacy notified"],
  ["patient", "Notify patient", "Patient notified"],
]).map(([who, label, done]) => ({ who, label, done, at: cs.told[who] || null }));

export function nextStep(s, cs, now) {
  const to = (level, text) => ({ level, text });
  const act = (text) => to("work", text);
  const { short } = providerOf(cs);
  const waiting = () => (overdue(s, cs, now) ? act("Call the payer") : to("wait", `Decision expected ${niceDay(decisionDue(s, cs))}`));
  switch (cs.fsm) {
    case "READY_TO_SUBMIT": return to("ready", "Submit to payer");
    case "SUBMITTED": case "PENDING_PAYER":
      return infoRequest(s, cs.id) ? to("urgent", "Respond to payer today") : waiting();
    case "DENIED": {
      if (cs.final) return cs.told.patient ? to("done", "Closed after appeal") : act("Tell the patient");
      if (cs.p2p === "REQUESTED") return to("wait", "Peer-to-peer requested");
      if (cs.appeal && cs.appeal.signed) return to("ready", "Send the appeal");
      if (cs.appeal && cs.appeal.toSign) return to("wait", `Appeal letter with ${short}`);
      return act(`${cs.appeal ? "Finish appeal" : "Appeal"} by ${niceDay(appealBy(s, cs))}`);
    }
    case "APPEAL": return waiting();
    case "APPROVED": {
      const open = followUps(cs).filter((f) => !f.at);
      const auth = authOf(cs, now);
      if (open.length) return act(open[0].label);
      return renewalDue(cs, now) ? act(`Renew by ${niceDay(auth.to)}`) : to("done", `Valid through ${niceDay(auth.to)}`);
    }
    default: {
      const c = cs.criteria.find((k) => !isDone(k));
      if (!c || c.id === "c4") return needsReminder(s, cs, now) ? act(`Remind ${short} to sign`) : cs.toSign ? to("wait", `With ${short} for signature`) : act(`${cs.returned ? "Fix and resend" : "Send"} to ${short}`);
      const reply = c.fax && REPLIES[c.fax] && s.queue.some((q) => q.id === REPLIES[c.fax].item.id);
      if (reply) return act("Attach the reply");
      return c.fax && s.queue.some((q) => q.id === c.fax) ? to("wait", "Records requested") : act(`Missing: ${c.title}`);
    }
  }
}

/* The color and words for a request, the same wherever it is listed. */
export function requestStatus(s, cs, now) {
  const { level } = nextStep(s, cs, now);
  const label = level === "urgent" ? "Information requested" : overdue(s, cs, now) ? "Decision overdue" : cs.toSign || (cs.appeal && cs.appeal.toSign) ? "Awaiting signature"
    : cs.returned ? "Returned by provider" : cs.fsm === "DENIED" && level === "ready" ? "Appeal ready to send" : cs.final ? "Denied after appeal" : cs.fsm === "MISSING_DOCS" && level === "wait" ? "Awaiting records" : renewalDue(cs, now) && followUps(cs).every((f) => f.at) ? "Renewal due" : human(cs.fsm);
  return [levelTone(level), label];
}

/* What finishing the next step takes, in one sentence. */
function howTo(s, cs, now) {
  const ask = infoRequest(s, cs.id);
  const late = overdue(s, cs, now) && `A decision was expected ${niceDay(decisionDue(s, cs))}. Log the call to set a new date.`;
  switch (cs.fsm) {
    case "READY_TO_SUBMIT": return "All 4 criteria are met.";
    case "SUBMITTED": case "PENDING_PAYER": return ask ? `The payer asked for more information. Send it by ${clockTime(ask.deadline)}.` : late || `Submitted ${niceDay(isoDay(lastAt(cs, "SUBMITTED")))}.`;
    case "DENIED": return cs.final ? "The appeal was turned down. An independent external review is the last option." : cs.p2p === "REQUESTED" ? "Record the outcome of the peer-to-peer." : cs.appeal ? `Denied: ${cs.denied}.` : `Denied: ${cs.denied}. ${cs.p2p ? "Start an appeal." : "Request a peer-to-peer or start an appeal."}`;
    case "APPEAL": return late || `Appeal sent ${niceDay(isoDay(lastAt(cs, "APPEAL")))}.`;
    case "APPROVED": {
      const open = followUps(cs).filter((f) => !f.at).map((f) => f.label.toLowerCase());
      if (open.length) return `Approved. To close it: ${open.join(", then ")}.`;
      return renewalDue(cs, now) ? `The approval ends in ${authOf(cs, now).left} days.` : "Complete. Nothing left to do.";
    }
    default: {
      const c = cs.criteria.find((k) => !isDone(k));
      return !c || c.id === "c4" ? (cs.returned ? `${providerOf(cs).short}: ${cs.returned.reason}` : cs.toSign ? `Sent for signature ${niceDay(isoDay(cs.toSign))}.${cs.reminded ? ` Reminder sent ${niceDay(isoDay(cs.reminded))}.` : ""}` : "The other 3 criteria are met.") : c.why || c.rule;
    }
  }
}

/* The state with only one person's requests in it. */
export const ownedBy = (s, owner) => (owner === "all" ? s : { ...s, cases: Object.fromEntries(Object.entries(s.cases).filter(([, cs]) => cs.owner === owner)) });

/* Every patient's requests by level, the most pressing first. Within a level, an overdue decision comes first, then a planned date in the next two weeks. Missing documents come before approvals to close,
   and what has a later date comes last. An expedited request goes before others of its kind. */
export function worklist(s, now) {
  const rank = (cs) => (overdue(s, cs, now) ? -2 : (plannedFor(s, cs, now) || {}).soon ? -1 : ["MISSING_DOCS", "DRAFT"].includes(cs.fsm) ? 0 : cs.fsm === "APPROVED" && followUps(cs).some((f) => !f.at) ? 1 : 2);
  const due = (cs) => (plannedFor(s, cs, now) || {}).day || decisionDue(s, cs) || (cs.fsm === "DENIED" ? appealBy(s, cs) : cs.fsm === "APPROVED" ? authOf(cs, now).to : isoDay(cs.history[0][1]));
  /* What the payer needs today goes by the hour. */
  const by = (cs) => (infoRequest(s, cs.id) || { deadline: 0 }).deadline;
  return Object.values(s.cases).filter((cs) => !s.records[cs.patient].removed)
    .map((cs) => ({ cs, ...nextStep(s, cs, now), how: howTo(s, cs, now), rank: rank(cs), due: due(cs) }))
    .sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || (a.level === "urgent" ? by(a.cs) - by(b.cs) : 0) || a.rank - b.rank || (b.cs.priority === "expedited") - (a.cs.priority === "expedited") || a.due.localeCompare(b.due));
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
/* A patient's requests that are not finished, and the one to show first whatever the guide is about. */
export const openRequests = (s, pid, now) => requestsOf(s.cases, pid).filter((cs) => nextStep(s, cs, now).level !== "done").map((cs) => cs.id);
export const topRequest = (s, pid, now) => (worklist(s, now).find((w) => w.cs.patient === pid) || { cs: {} }).cs.id || null;
