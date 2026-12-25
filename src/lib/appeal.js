import { PROVIDERS } from "../data/fixtures.js";
import { coverageOf, matching, orderOf, recordsOf } from "./records.js";
import { isoDay, niceDay } from "./time.js";

/* The provider who ordered a request is the only one who can sign it. */
export const providerOf = (cs) => PROVIDERS[cs.provider || "okafor"];

/* The one requirement the payer turned down. The proof stays on file, but it no longer counts as met. */
export const isRejected = (cs, c) => cs.rejected === c.id && (cs.fsm === "DENIED" || cs.fsm === "APPEAL");

/* Everything waiting for a provider's signature: a request, or the letter of an appeal. */
export const signatures = (cases) => Object.values(cases).flatMap((cs) => (cs.toSign ? [{ cs, kind: "request", at: cs.toSign }] : cs.appeal && cs.appeal.toSign ? [{ cs, kind: "appeal", at: cs.appeal.toSign }] : []))
  .sort((a, b) => a.at - b.at);

const deniedAt = (cs) => cs.history.reduce((at, [step, t]) => (step === "DENIED" ? t : at), null);

/* The records the letter relies on, each with the words that refer to it. */
const cited = (records, cs) => (cs.cites || []).map(([words, link]) => ({ words, rec: matching(records, cs, link) })).filter((c) => c.rec).map(({ words, rec }) => ({ words, id: rec.id }));
/* Cited records that are not enclosed, while the letter still mentions them. */
export const notEnclosed = (appeal) => appeal.cites.filter((c) => !appeal.enc.includes(c.id) && appeal.letter.includes(c.words));

/* Chart records that can be enclosed with an appeal. Proof of the rejected requirement comes first, then what the letter cites and what is new since the denial. */
export function enclosures(records, cs) {
  const day = isoDay(deniedAt(cs));
  const about = cs.criteria.filter((c) => c.id === cs.rejected).map((c) => c.rec);
  const named = cited(records, cs).map((c) => c.id);
  return ["med", "test", "visit"].flatMap((type) => recordsOf(records, cs.patient, type)).filter((r) => r.id !== cs.med && (r.type !== "med" || r.fills.length > 0 || r.status === "Discontinued"))
    .map((r) => {
      const latest = r.type === "med" ? (r.fills[0] || [])[0] || r.written : r.date;
      const detail = r.type === "med" ? (r.fills.length ? `Fill history, ${r.fills.reduce((n, f) => n + f[1], 0)} days` : "Past medication") : r.type === "test" ? `${r.value}, ${niceDay(r.date)}` : niceDay(r.date);
      return { id: r.id, title: r.type === "visit" ? `${r.name} note` : r.name, detail, proves: about.includes(r.id), cited: named.includes(r.id), fresh: !!latest && latest > day };
    })
    .sort((a, b) => b.proves - a.proves || b.cited - a.cited || b.fresh - a.fresh);
}

/* A first draft of the letter. It states only what is in the request and the chart, and staff can edit all of it. */
export function draftAppeal(records, cs) {
  const p = records[cs.patient];
  const plan = coverageOf(records, cs.patient);
  const cond = records[records[cs.med].reason];
  const letter = [
    `To: ${plan ? plan.name : "Payer"}, Appeals`,
    `Patient: ${p.name}, born ${niceDay(p.dob)}${plan ? `, member ID ${plan.member}` : ""}`,
    `Request: ${orderOf(records, cs).brief}`,
    ...(cond ? [`Diagnosis: ${cond.name} (${cond.code})`] : []),
    "",
    `We are appealing the denial of ${niceDay(isoDay(deniedAt(cs)))}. The reason given was: ${cs.denied}.`,
    "",
    cs.argue,
    "",
    "Please review the enclosed records and approve this request.",
    "",
    providerOf(cs).name,
  ].join("\n");
  return { letter, enc: enclosures(records, cs).filter((r) => r.proves || r.cited).map((r) => r.id), cites: cited(records, cs), toSign: null, signed: null, returned: null, sentAt: null };
}
