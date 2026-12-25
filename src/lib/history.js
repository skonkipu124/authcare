import { isoDay } from "./time.js";
import { STEP_NEWS } from "./labels.js";
import { codeName, orderOf, recordsOf, requestsOf, titleOf } from "./records.js";

/* One patient's history, newest first, built from every record, fax and prior authorization. Each row knows what to open. */
export const HISTORY_KINDS = [["all", "All"], ["visit", "Encounters"], ["test", "Results"], ["med", "Medications"], ["service", "Orders"], ["doc", "Faxes"], ["pa", "Prior auths"]];
/* Office steps in between stay in the audit log. */
const MILESTONES = ["DRAFT", "SUBMITTED", "APPROVED", "DENIED", "APPEAL"];

export function historyOf(p, { records, cases, queue }) {
  const rows = [];
  const add = (day, kind, title, detail, open, at) => day && rows.push({ day, kind, title, detail, open, at });
  recordsOf(records, p.id, "visit").forEach((r) => add(r.date, "visit", titleOf(r), r.note, { rec: r.id }));
  recordsOf(records, p.id, "test").forEach((r) => add(r.date, "test", `${r.name} ${r.value}`, r.flag, { rec: r.id }));
  recordsOf(records, p.id, "med").forEach((r) => {
    add(r.written, "med", `${r.name} prescribed`, r.sig, { rec: r.id });
    r.fills.forEach(([d, n]) => add(d, "med", `${r.name} filled`, `${n}-day supply`, { rec: r.id }));
  });
  recordsOf(records, p.id, "service").forEach((r) => add(r.written, "service", `${r.name} ordered`, codeName(r.code), { rec: r.id }));
  queue.filter((q) => !q.low && q.who.startsWith(p.name)).forEach((q) => add(isoDay(q.at), "doc", q.title, `${{ VOICEMAIL: "Voicemail", PORTAL: "Portal message" }[q.channel] || "Fax"} ${q.dir === "OUTBOUND" ? "sent" : "received"}`, { doc: q.id }, q.at));
  requestsOf(cases, p.id).forEach((cs) => cs.history.filter(([step]) => MILESTONES.includes(step)).forEach(([step, at]) => add(isoDay(at), "pa", STEP_NEWS[step], orderOf(records, cs).brief, { pa: cs.id }, at)));
  return rows.map((r, i) => ({ ...r, i })).sort((a, b) => b.day.localeCompare(a.day) || (b.at || 0) - (a.at || 0) || b.i - a.i);
}
