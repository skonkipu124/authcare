import { isoDay } from "./time.js";
import { STEP_NEWS } from "./labels.js";
import { REQUESTS, requestsOf } from "../data/requests.js";

/* One patient's history, newest first, built from the chart, the faxes and the prior authorizations. */
export const HISTORY_KINDS = [["all", "All"], ["visit", "Visits"], ["test", "Tests"], ["med", "Medications"], ["doc", "Faxes"], ["pa", "Approvals"]];

/* Office steps in between stay in the activity log. */
const MILESTONES = ["DRAFT", "SUBMITTED", "APPROVED", "DENIED", "APPEAL"];

export function historyOf(p, cases, queue) {
  const rows = [];
  const add = (day, kind, title, detail, extra) => rows.push({ day, kind, title, detail, ...extra });
  p.notes.forEach(([d, who, body]) => add(d, "visit", who.replace(" • ", " with "), body));
  const tests = {};
  if (p.lab) (tests[p.lab.date] = tests[p.lab.date] || []).push(`HbA1c ${p.lab.value}%`);
  p.labs.forEach(([n, v, d]) => (tests[d] = tests[d] || []).push(`${n} ${v}`));
  Object.entries(tests).forEach(([d, list]) => add(d, "test", "Lab results", list.join(", ")));
  p.meds.forEach((m) => (m.fills || []).forEach(([d, n]) => add(d, "med", `${m.pa ? REQUESTS[m.pa].order.brief : m.name} refilled`, `${n}-day supply`)));
  requestsOf(p.id).forEach(({ id, order }) => {
    add(order.written, "med", `${order.brief} prescribed`, order.sig);
    cases[id].history.filter(([step]) => MILESTONES.includes(step)).forEach(([step, at]) => add(isoDay(at), "pa", STEP_NEWS[step], order.brief, { at }));
  });
  queue.filter((q) => !q.low && q.who.startsWith(p.name)).forEach((q) => add(isoDay(q.at), "doc", q.title, `${q.channel === "VOICEMAIL" ? "Voicemail" : "Fax"} ${q.dir === "OUTBOUND" ? "sent" : "received"}`, { at: q.at, doc: q.id }));
  return rows.map((r, i) => ({ ...r, i })).sort((a, b) => b.day.localeCompare(a.day) || (b.at || 0) - (a.at || 0) || b.i - a.i);
}
