import { isoDay } from "./time.js";
import { STEP_NEWS } from "./labels.js";

/* One patient's history, newest first, built from the chart, the faxes and the prior authorization. */
export const HISTORY_KINDS = [["all", "All"], ["visit", "Visits"], ["test", "Tests"], ["med", "Medications"], ["doc", "Faxes"], ["pa", "Approvals"]];

export function historyOf(p, cs, queue) {
  const rows = [];
  const add = (day, kind, title, detail, extra) => rows.push({ day, kind, title, detail, ...extra });
  p.notes.forEach(([d, who, body]) => add(d, "visit", who.replace(" • ", " with "), body));
  const tests = {};
  if (p.lab) (tests[p.lab.date] = tests[p.lab.date] || []).push(`HbA1c ${p.lab.value}%`);
  p.labs.forEach(([n, v, d]) => (tests[d] = tests[d] || []).push(`${n} ${v}`));
  Object.entries(tests).forEach(([d, list]) => add(d, "test", "Lab results", list.join(", ")));
  (p.fills || []).forEach(([d, n]) => add(d, "med", "Metformin 1000 mg refilled", `${n}-day supply`));
  if (p.order) add(p.order.written, "med", `${p.order.brief} prescribed`, p.order.sig);
  if (!p.fills) p.meds.forEach(([n, , d]) => add(d, "med", `${n} refilled`));
  queue.filter((q) => !q.low && q.who.startsWith(p.name)).forEach((q) => add(isoDay(q.at), "doc", q.title, `${q.channel === "VOICEMAIL" ? "Voicemail" : "Fax"} ${q.dir === "OUTBOUND" ? "sent" : "received"}`, { at: q.at, doc: q.id }));
  if (cs) cs.history.forEach(([step, at]) => add(isoDay(at), "pa", STEP_NEWS[step], p.order.brief, { at }));
  return rows.map((r, i) => ({ ...r, i })).sort((a, b) => b.day.localeCompare(a.day) || (b.at || 0) - (a.at || 0) || b.i - a.i);
}
