import { describe, expect, it } from "vitest";
import { BASE, daysOld, niceDay } from "../lib/time.js";
import { QUEUE, REPLIES } from "../data/fixtures.js";
import { MAIN, REQUESTS } from "../data/requests.js";
import { coverageOf, orderOf, problems, recordsOf, requestsOf } from "../lib/records.js";
import { buildFhir, patientBundle } from "../lib/fhir.js";
import { draftAppeal, enclosures, isRejected, notEnclosed } from "../lib/appeal.js";
import { appealBy, authOf, inLevel, decisionDue, nextStep, overdue, ownedBy, plannedFor, relevantRequest, renewalDue, requestStatus, worklist } from "../lib/worklist.js";
import { guideStep } from "../lib/guide.js";
import { PATIENTS } from "../data/patients.js";
import { historyOf } from "../lib/history.js";
import { bindBlocker, initialState, isDone, metCount, reducer } from "./reducer.js";

const ID = MAIN;
const run = (s, ...actions) => actions.reduce((acc, a) => reducer(acc, { at: BASE, ...a }), s);
const LAB = [{ type: "REQUEST_LAB" }, { type: "DISPOSITION", id: "OUT-201", to: "DELIVERED" }, { type: "REPLY", id: "OUT-201" }, { type: "BIND", id: "FAX-202" }];
const ATTEST = { type: "ATTEST", caseId: ID, rationale: REQUESTS[ID].reasons[0], note: "" };
const SEND = { type: "SEND_TO_SIGN", caseId: ID };
const SIGN = [SEND, ATTEST];
const move = (to) => ({ type: "MOVE", caseId: ID, to, role: "Tech", action: "test" });
const fhir = (s, id) => { const cs = s.cases[id]; return buildFhir(s.records[cs.patient], coverageOf(s.records, cs.patient), { ...cs, order: orderOf(s.records, cs) }, cs, s.records); };
const item = (s, id) => s.queue.find((q) => q.id === id);

describe("prior authorization workflow", () => {
  it("cannot be submitted while evidence is missing", () => {
    expect(run(initialState(), move("SUBMITTED")).cases[ID].fsm).toBe("MISSING_DOCS");
  });

  it("cannot be signed until the specialist has sent it to the provider", () => {
    expect(run(initialState(), SEND).cases[ID].toSign).toBeNull();
    expect(run(initialState(), ...LAB, ATTEST).cases[ID].attestation).toBeNull();
    expect(run(initialState(), ...LAB, ...SIGN).cases[ID]).toMatchObject({ fsm: "READY_TO_SUBMIT", toSign: null });
  });

  it("can be returned by the provider with a reason, and sent again", () => {
    const back = run(initialState(), ...LAB, SEND, { type: "RETURN", caseId: ID, reason: "Add the dose" });
    expect(back.cases[ID]).toMatchObject({ toSign: null, returned: { reason: "Add the dose" } });
    expect(nextStep(back, back.cases[ID], BASE)).toEqual({ level: "work", text: "Fix and resend to Dr. Okafor" });
    expect(run(back, SEND).cases[ID].toSign).toBe(BASE);
    expect(run(initialState(), ...LAB, SEND, { type: "RETURN", caseId: ID, reason: " " }).cases[ID].toSign).toBe(BASE);
  });

  it("cannot be attested before the lab is attached, or without a rationale", () => {
    expect(run(initialState(), ATTEST).cases[ID].attestation).toBeNull();
    expect(run(initialState(), ...LAB, { ...ATTEST, rationale: "" }).cases[ID].attestation).toBeNull();
  });

  it("attaching evidence never satisfies the provider criterion", () => {
    const cs = run(initialState(), ...LAB).cases[ID];
    expect(cs.criteria.map(isDone)).toEqual([true, true, true, false]);
    expect(cs.fsm).toBe("MISSING_DOCS");
  });

  it("reaches approval through every state in order", () => {
    const cs = run(initialState(), ...LAB, ...SIGN, move("SUBMITTED"), move("PENDING_PAYER"), move("APPROVED")).cases[ID];
    expect(cs.history.map((h) => h[0])).toEqual(["DRAFT", "MISSING_DOCS", "READY_TO_SUBMIT", "SUBMITTED", "PENDING_PAYER", "APPROVED"]);
  });

  it("only allows an appeal after a denial, with a signed letter and records", () => {
    const pending = run(initialState(), ...LAB, ...SIGN, move("SUBMITTED"), move("PENDING_PAYER"));
    expect(run(pending, move("APPEAL")).cases[ID].fsm).toBe("PENDING_PAYER");
    const on = (type, extra) => ({ type, caseId: ID, ...extra });
    expect(run(pending, on("START_APPEAL"))).toBe(pending);
    const denied = run(pending, move("DENIED"));
    expect(run(denied, move("APPEAL"))).toBe(denied);
    const draft = run(denied, on("START_APPEAL"));
    expect(run(draft, on("SEND_APPEAL"))).toBe(draft);
    const empty = run(draft, on("EDIT_APPEAL", { patch: { enc: [] } }));
    expect(run(empty, on("SEND_TO_SIGN"))).toBe(empty);
    const sent = run(draft, on("SEND_TO_SIGN"), on("SIGN_APPEAL"), on("SEND_APPEAL"));
    expect(sent.cases[ID].fsm).toBe("APPEAL");
    expect(sent.queue[0].pages[1].text).toBe(sent.cases[ID].appeal.letter);
    expect(run(sent, on("EDIT_APPEAL", { patch: { letter: "Changed" } }))).toBe(sent);
    const lost = run(sent, move("DENIED"));
    expect(lost.cases[ID].final).toBe(true);
    expect(run(lost, on("START_APPEAL"))).toBe(lost);
    expect(run(sent, move("APPROVED")).cases[ID].fsm).toBe("APPROVED");
  });

  it("appends to the audit log without changing earlier rows", () => {
    const before = initialState();
    const after = run(before, ...LAB, ...SIGN);
    expect(after.audit.slice(0, before.audit.length)).toEqual(before.audit);
    expect(after.audit.map((e) => e.seq)).toEqual(after.audit.map((_, i) => i + 1));
  });
});

describe("denials and appeals", () => {
  const s = initialState();
  it("never count the rejected criterion as met", () => {
    Object.values(s.cases).filter((c) => ["DENIED", "APPEAL"].includes(c.fsm)).forEach((c) => {
      expect(metCount(c), c.id).toBe(c.criteria.length - 1);
      expect(c.criteria.filter((k) => isRejected(c, k)).length, c.id).toBe(1);
    });
  });
  /* Every request that can be denied in the demo: sent ones, renewals of approvals, and one started from a medication. */
  const denied = () => {
    const started = run(s, { type: "REPLY", id: "FAX-108" }, { type: "BIND", id: REPLIES["FAX-108"].item.id }, { type: "START_PA", id: "med-briggs-metoprolol-succinate-50-mg" });
    return Object.keys(started.cases).filter((id) => started.cases[id].fsm !== "APPROVED" || !started.cases[id].service).map((id) => {
      const at = started.cases[id].fsm === "APPROVED" ? run(started, { type: "RENEW", caseId: id }) : started;
      const pending = { ...at, cases: { ...at.cases, [id]: { ...at.cases[id], fsm: "PENDING_PAYER" } } };
      return [id, run(pending, { type: "MOVE", caseId: id, to: "DENIED", role: "x", action: "x" })];
    });
  };
  it("point to one requirement with proof on file, for every request", () => {
    denied().forEach(([id, n]) => {
      const cs = n.cases[id];
      const c = cs.criteria.find((k) => isRejected(cs, k));
      expect([!!cs.denied, !!c && c.ev.length > 0], id).toEqual([true, true]);
      expect(cs.criteria.length, id).toBe(cs.adds ? 5 : 4);
    });
  });
  it("draft a letter that encloses every record it cites, for every request", () => {
    denied().forEach(([id, n]) => {
      const cs = run(n, { type: "START_APPEAL", caseId: id }).cases[id];
      const { appeal } = cs;
      expect(appeal.cites.length, id).toBe((cs.cites || []).length);
      appeal.cites.forEach((c) => expect(appeal.letter, id).toContain(c.words));
      expect(notEnclosed(appeal), id).toEqual([]);
      const proof = appeal.enc.map((k) => n.records[k]);
      const days = proof.flatMap((r) => [r.date, ...(r.fills || []).map((x) => x[0])]).filter(Boolean).map(niceDay);
      (cs.argue.match(/[A-Z][a-z]{2} \d{1,2}, \d{4}/g) || []).forEach((d) => expect(days.includes(d) || proof.some((r) => (r.note || "").includes(d.split(",")[0])), `${id} ${d}`).toBe(true));
      if (appeal.cites.length) expect(notEnclosed({ ...appeal, enc: [] }).length, id).toBe(appeal.cites.length);
    });
  });
  it("can add a requirement the payer did not ask for before", () => {
    const cs = s.cases["pa-aimovig"];
    expect(cs.criteria[4]).toMatchObject({ added: true, title: "Step therapy: second preventive" });
    expect([metCount(cs), cs.criteria.length]).toEqual([4, 5]);
  });
  it("offer proof of the rejected criterion first, then what is new", () => {
    const list = enclosures(s.records, s.cases["pa-symbicort"]);
    expect(list[0]).toMatchObject({ title: "Fluticasone HFA 44 mcg", proves: true });
    expect(enclosures(s.records, s.cases["pa-aimovig"]).find((r) => r.title === "Propranolol 40 mg").fresh).toBe(true);
    const { letter } = draftAppeal(s.records, s.cases["pa-symbicort"]);
    expect(letter).toContain("Samuel Ortiz");
    expect(letter).toContain("Adherence to the inhaled corticosteroid was not documented");
  });
});

describe("following up with the payer", () => {
  const s = initialState();
  const id = "pa-infliximab";
  const call = (extra) => ({ type: "LOG_CALL", caseId: id, note: "In medical review", ref: "R-1", next: "2026-12-10", ...extra });
  it("flags a decision that is late, until a call sets a new date", () => {
    expect([decisionDue(s, s.cases[id]), overdue(s, s.cases[id], BASE)]).toEqual(["2026-12-07", true]);
    expect(requestStatus(s, s.cases[id], BASE)).toEqual(["gap", "Decision overdue"]);
    const n = run(s, call());
    expect(nextStep(n, n.cases[id], BASE)).toEqual({ level: "wait", text: "Decision expected Dec 10, 2026" });
    expect(run(s, call({ note: " " }))).toBe(s);
    expect(run(s, call({ next: "2026-12-01" }))).toBe(s);
  });
  it("gives a Medicare drug plan 72 hours, or 24 if expedited", () => {
    const go = (...first) => { const n = run(s, ...first, { type: "MOVE", caseId: "pa-jardiance", to: "SUBMITTED", role: "x", action: "x" }); return decisionDue(n, n.cases["pa-jardiance"]); };
    expect([go(), go({ type: "PRIORITY", caseId: "pa-jardiance", to: "expedited" })]).toEqual(["2026-12-11", "2026-12-09"]);
  });
  it("gives an appeal 30 days", () => expect(decisionDue(s, s.cases["pa-humira"])).toBe("2027-01-02"));
  it("assigns only to people on the team", () => {
    expect(run(s, { type: "SET_OWNER", caseId: id, to: "Jamie Reed" }).cases[id].owner).toBe("Jamie Reed");
    expect(run(s, { type: "SET_OWNER", caseId: id, to: "Nobody" })).toBe(s);
  });
});

describe("evidence checks", () => {
  const replied = run(initialState(), ...LAB.slice(0, 3));
  const edit = (k, v) => run(replied, { type: "EDIT", id: "FAX-202", k, v });
  const blocker = (s, id = "FAX-202") => bindBlocker(s, item(s, id), BASE);

  it("accepts the lab report as received", () => expect(blocker(replied)).toBeNull());
  it("rejects a different patient", () => expect(blocker(edit("patientName", "Marcus Chen"))).toMatch(/name does not match/));
  it("rejects a stale lab", () => expect(blocker(edit("collected", "2026-06-14"))).toMatch(/within the last 90 days/));
  it("rejects a future lab", () => expect(blocker(edit("collected", "2027-01-01"))).toMatch(/within the last 90 days/));
  it("holds low-confidence faxes until staff verify them", () => {
    const s = initialState();
    expect(blocker(s, "FAX-103")).toMatch(/verified first/);
    expect(run(s, { type: "VERIFY", id: "FAX-103" }).queue).toEqual(s.queue);
  });
});

describe("synthetic data stays consistent", () => {
  const maya = PATIENTS["pt-alvarez"];
  const metformin = maya.meds.find((m) => m.name === "Metformin 1000 mg");
  const page = (id, n) => Object.fromEntries(QUEUE.find((q) => q.id === id).pages[n].rows);

  it("matches the diagnosis on the outside records", () => {
    expect(page("FAX-101", 0)["ICD-10-CM"]).toBe(REQUESTS[ID].dx.code);
  });
  it("asks the payer's question about a request that is under review", () => {
    const { asks } = QUEUE.find((q) => q.id === "FAX-102");
    expect(initialState().cases[asks].fsm).toBe("PENDING_PAYER");
  });
  it("has unbroken fills that cover the payer's 90 days", () => {
    const { fills } = metformin;
    expect(fills.reduce((n, f) => n + f[1], 0)).toBe(120);
    fills.slice(1).forEach(([d, n], i) => expect(daysOld(d, Date.parse(fills[i][0]))).toBe(n));
  });
});

describe("FHIR preview", () => {
  it("follows the live case", () => {
    const s = run(initialState(), ...LAB);
    const { submit } = fhir(s, ID);
    expect(submit.Observation.valueQuantity.value).toBe(8.1);
    expect(submit.QuestionnaireResponse.status).toBe("in-progress");
  });
});

describe("patients", () => {
  it("have a history sorted newest first, including the live request", () => {
    const s = run(initialState(), ...LAB, ...SIGN);
    Object.values(PATIENTS).forEach((p) => {
      const days = historyOf(p, s).map((r) => r.day);
      expect(days.length, p.name).toBeGreaterThan(2);
      expect(days).toEqual([...days].sort().reverse());
    });
    expect(historyOf(PATIENTS["pt-alvarez"], s).some((r) => r.title === "HbA1c request")).toBe(true);
  });
});

describe("prior authorizations belong to patients", () => {
  const s = initialState();
  it("each covers one order of its own patient", () => {
    const fromMeds = Object.values(PATIENTS).flatMap((p) => [...p.meds, ...(p.services || [])].filter((m) => m.pa).map((m) => [m.pa, p.id]));
    expect(Object.fromEntries(fromMeds)).toEqual(Object.fromEntries(Object.values(REQUESTS).map((r) => [r.id, r.patient])));
    expect(fromMeds.length).toBe(Object.keys(REQUESTS).length);
  });
  it("start with every requirement met once submitted", () => {
    Object.values(s.cases).filter((c) => c.fsm !== "MISSING_DOCS").forEach((c) => expect(c.criteria.every(isDone)).toBe(true));
  });
  it("open on the one that still needs work", () => {
    expect(relevantRequest(s, "pt-alvarez", BASE)).toBe(MAIN);
    expect(relevantRequest(s, "pt-chen", BASE)).toBe("pa-repatha");
    expect(relevantRequest(s, "pt-lee", BASE)).toBeNull();
    expect(requestsOf(s.cases, "pt-chen").length).toBe(2);
  });
  it("have proof that opens a real record or fax", () => {
    Object.values(s.cases).forEach((c) => {
      expect(s.records[c.med], c.id).toBeTruthy();
      c.criteria.flatMap((k) => k.ev).forEach((e) => expect(s.records[e.id], `${c.id} ${e.label}`).toBeTruthy());
      c.criteria.filter((k) => k.link && isDone(k)).forEach((k) => expect(k.ev.length, `${c.id} ${k.title}`).toBe(1));
    });
  });
  it("build insurer data for every request", () => {
    Object.values(REQUESTS).forEach((r) => expect(fhir(s, r.id).submit.Condition.code.coding[0].code).toBe(r.dx.code));
  });
});

describe("records", () => {
  const save = (record) => ({ type: "SAVE", record });
  const A1C = { id: "test-new", type: "test", pid: "pt-alvarez", name: "HbA1c", value: "7.9%", date: "2026-12-05", flag: "Abnormal", source: "Entered manually" };
  const s = initialState();
  const met = "med-briggs-metoprolol-succinate-50-mg";

  it("complete a waiting request when the missing result is entered, and reopen it when removed", () => {
    const added = run(s, save(A1C));
    expect(isDone(added.cases[ID].criteria[2])).toBe(true);
    expect(isDone(run(added, { type: "REMOVE", id: A1C.id }).cases[ID].criteria[2])).toBe(false);
    expect(isDone(run(s, save({ ...A1C, date: "2026-07-01" })).cases[ID].criteria[2])).toBe(false);
  });
  it("send a signed request back when its proof is gone", () => {
    const cs = run(s, save({ ...s.records["condition-thompson-e11-9"], status: "Resolved" })).cases["pa-jardiance"];
    expect([cs.fsm, cs.attestation]).toEqual(["MISSING_DOCS", null]);
  });
  it("never change a request that was already sent", () => {
    const n = run(s, save({ ...s.records["condition-chen-i25-10"], status: "Resolved" }));
    expect(n.cases["pa-repatha"]).toEqual(s.cases["pa-repatha"]);
  });
  it("file a faxed result to the chart", () => {
    const n = run(s, ...LAB);
    expect(recordsOf(n.records, "pt-alvarez", "test")[0]).toMatchObject({ value: "8.1%", fax: "FAX-202" });
    const p = run(s, { type: "REPLY", id: "FAX-108" }, { type: "BIND", id: "FAX-203" });
    expect(isDone(p.cases["pa-nurtec"].criteria[2])).toBe(true);
  });
  it("carry an edit to the request and the insurer data", () => {
    const n = run(s, save({ ...s.records["med-alvarez-mounjaro-2-5-mg-0-5-ml"], sig: "New directions" }));
    expect(orderOf(n.records, n.cases[ID]).sig).toBe("New directions");
    const plan = run(s, save({ ...s.records["coverage-alvarez-plan"], name: "Other Plan" }));
    expect(fhir(plan, ID).submit.Claim.insurer.display).toBe("Other Plan");
  });
  it("start a request from any medication and take it to approval", () => {
    const id = `pa-${met}`;
    const go = (to) => ({ type: "MOVE", caseId: id, to, role: "Tech", action: "test" });
    const n = run(s, { type: "START_PA", id: met });
    expect(n.cases[id].criteria.map(isDone)).toEqual([true, true, true, false]);
    expect(run(n, { type: "START_PA", id: met })).toBe(n);
    const done = run(n, { type: "SEND_TO_SIGN", caseId: id }, { type: "ATTEST", caseId: id, rationale: "It is working", note: "" }, go("SUBMITTED"), go("PENDING_PAYER"), go("APPROVED"));
    expect(done.cases[id].fsm).toBe("APPROVED");
  });
  it("send a refill to the pharmacy once a day, and not before the payer approves", () => {
    const n = run(s, { type: "REFILL", id: met });
    expect(n.records[met].sent).toEqual(["2026-12-08"]);
    expect(n.records[met].fills).toEqual(s.records[met].fills);
    expect(run(n, { type: "REFILL", id: met })).toBe(n);
    expect(run(s, { type: "REFILL", id: "med-alvarez-mounjaro-2-5-mg-0-5-ml" })).toBe(s);
  });
  it("refuse incomplete or impossible entries", () => {
    expect(Object.keys(problems("test", { ...A1C, value: "", date: "2027-01-01" }, BASE))).toEqual(["value", "date"]);
    expect(problems("condition", { name: "x", code: "nope", status: "Active" }, BASE).code).toBeTruthy();
    expect(run(s, save({ ...A1C, value: "" }))).toBe(s);
  });
  it("protect the medication behind a request, and undo changes", () => {
    expect(run(s, { type: "REMOVE", id: "med-alvarez-mounjaro-2-5-mg-0-5-ml" })).toBe(s);
    const old = s.records[met];
    expect(run(s, save({ ...old, status: "Discontinued" }), { type: "UNDO", record: old }).records[met]).toBe(old);
  });
  it("export every record of a patient", () => {
    const { entry } = patientBundle(s.records, "pt-chen");
    expect(entry.length).toBe(Object.values(s.records).filter((r) => r.pid === "pt-chen").length);
  });
});

describe("the specialist's work", () => {
  const s = initialState();
  const go = (caseId, to) => ({ type: "MOVE", caseId, to, role: "Tech", action: "test" });
  const next = (n, id) => nextStep(n, n.cases[id], BASE);

  it("gives every request one level", () => {
    const levels = Object.fromEntries(Object.keys(s.cases).map((id) => [id, next(s, id).level]));
    expect(levels).toEqual({
      "pa-mounjaro": "work", "pa-tretinoin": "done", "pa-repatha": "urgent", "pa-ozempic": "done", "pa-jardiance": "ready", "pa-symbicort": "work",
      "pa-nurtec": "wait", "pa-aimovig": "work", "pa-eliquis": "work", "pa-humira": "wait", "pa-mri-wrist": "ready",
      "pa-infliximab": "work", "pa-ct-abdomen": "done", "pa-knee": "work", "pa-mri-knee": "done", "pa-trastuzumab": "urgent",
    });
  });
  it("lists every request by priority, each with its next step", () => {
    const list = worklist(s, BASE);
    expect(list.map((w) => w.cs.id).slice(0, 6)).toEqual(["pa-trastuzumab", "pa-repatha", "pa-mri-wrist", "pa-jardiance", "pa-infliximab", "pa-knee"]);
    expect(list.length).toBe(Object.keys(s.cases).length);
    expect(list.every((w) => w.text && w.how)).toBe(true);
  });
  it("moves up a request whose surgery is close, and asks for the signature once a day", () => {
    const { records } = s;
    expect(plannedFor(s, s.cases["pa-knee"], BASE)).toMatchObject({ text: "Surgery Dec 18, 2026", soon: true });
    expect(plannedFor(s, s.cases["pa-ct-abdomen"], BASE)).toBeNull();
    expect(next(s, "pa-knee").text).toBe("Remind Dr. Whitfield to sign");
    const n = run(s, { type: "REMIND", caseId: "pa-knee" });
    expect(next(n, "pa-knee").level).toBe("wait");
    expect(run(n, { type: "REMIND", caseId: "pa-knee" })).toBe(n);
    const id = s.cases["pa-knee"].med;
    expect(plannedFor({ ...s, records: { ...records, [id]: { ...records[id], planned: "2027-03-01" } } }, s.cases["pa-knee"], BASE).soon).toBe(false);
  });
  it("can be narrowed to one owner", () => {
    expect(worklist(ownedBy(s, "Nina Flores"), BASE).map((w) => w.cs.id)).toEqual(["pa-knee", "pa-mri-knee"]);
    expect(ownedBy(s, "all")).toBe(s);
  });
  it("shows one color and label for each level", () => {
    const status = (n, id) => requestStatus(n, n.cases[id], BASE);
    expect(["pa-repatha", "pa-jardiance", "pa-nurtec", "pa-eliquis", "pa-ozempic"].map((id) => status(s, id))).toEqual([
      ["bad", "Information requested"], ["info", "Ready to submit"], ["plain", "Awaiting records"], ["gap", "Renewal due"], ["ok", "Approved"],
    ]);
    expect(status(run(s, { type: "P2P", caseId: "pa-symbicort" }), "pa-symbicort")).toEqual(["plain", "Denied"]);
    expect([inLevel(s, "pt-lee", BASE, "done"), inLevel(s, "pt-lee", BASE, "work")]).toEqual([true, false]);
  });
  it("answers the payer's question and hands the request back to the payer", () => {
    const n = run(s, { type: "RESPOND", id: "FAX-102" });
    expect(next(n, "pa-repatha").level).toBe("wait");
    expect(n.queue[0]).toMatchObject({ dir: "OUTBOUND", request: "pa-repatha", status: "RESOLVED" });
    expect(run(n, { type: "RESPOND", id: "FAX-102" })).toBe(n);
  });
  it("files the determination letter and closes the payer's question", () => {
    const n = run(s, go("pa-repatha", "APPROVED"));
    expect(n.queue[0]).toMatchObject({ cat: "DETERMINATION", request: "pa-repatha", status: "ATTACHED_TO_PA" });
    expect(item(n, "FAX-102").status).toBe("RESOLVED");
    expect(authOf(n.cases["pa-repatha"], BASE)).toMatchObject({ number: "AUTH-DEMO-2198", from: "2026-12-08", to: "2027-12-08" });
  });
  it("tells the pharmacy and the patient once each", () => {
    const tell = (who) => ({ type: "NOTIFY", caseId: "pa-repatha", who });
    expect(run(s, tell("patient"))).toBe(s);
    const n = run(s, go("pa-repatha", "APPROVED"), tell("pharmacy"), tell("patient"));
    expect(next(n, "pa-repatha")).toMatchObject({ level: "done", text: "Valid through Dec 8, 2027" });
    expect(run(n, tell("patient"))).toBe(n);
    expect(recordsOf(n.records, "pt-chen", "visit")).toEqual(recordsOf(s.records, "pt-chen", "visit"));
  });
  it("renews an approval that is about to end, and keeps the current one in view", () => {
    const id = "pa-eliquis";
    expect(renewalDue(s.cases[id], BASE)).toBe(true);
    expect(renewalDue(s.cases["pa-ozempic"], BASE)).toBe(false);
    expect(run(s, go(id, "DRAFT"))).toBe(s);
    const n = run(s, { type: "RENEW", caseId: id });
    expect([n.cases[id].fsm, n.cases[id].attestation]).toEqual(["MISSING_DOCS", null]);
    expect(authOf(n.cases[id], BASE)).toEqual(authOf(s.cases[id], BASE));
    const done = run(n, { type: "SEND_TO_SIGN", caseId: id }, { type: "ATTEST", caseId: id, rationale: n.cases[id].reasons[0], note: "" }, go(id, "SUBMITTED"), go(id, "PENDING_PAYER"), go(id, "APPROVED"));
    expect(authOf(done.cases[id], BASE)).toMatchObject({ number: "AUTH-DEMO-1022-R1", to: "2027-12-08" });
  });
  it("overturns a denial only after a peer-to-peer", () => {
    const id = "pa-symbicort";
    expect(run(s, go(id, "APPROVED"))).toBe(s);
    const asked = run(s, { type: "P2P", caseId: id });
    expect(run(asked, go(id, "APPROVED")).cases[id].fsm).toBe("APPROVED");
    const upheld = run(asked, { type: "P2P", caseId: id, upheld: true });
    expect(run(upheld, go(id, "APPROVED"))).toBe(upheld);
    expect(run(upheld, { type: "START_APPEAL", caseId: id }).cases[id].appeal.letter).toContain("Symbicort");
  });
  it("counts the appeal window from the denial, shorter for a Medicare drug plan", () => {
    expect(appealBy(s, s.cases["pa-symbicort"])).toBe("2027-06-02");
    const n = run(s, go("pa-jardiance", "SUBMITTED"), go("pa-jardiance", "PENDING_PAYER"), go("pa-jardiance", "DENIED"));
    expect(appealBy(n, n.cases["pa-jardiance"])).toBe("2027-02-11");
  });
  it("sends an imaging order with its CPT code, and an expedited review as urgent", () => {
    const n = run(s, { type: "PRIORITY", caseId: "pa-mri-wrist", to: "expedited" });
    const { Claim } = fhir(n, "pa-mri-wrist").submit;
    expect(Claim.item[0].productOrService.coding[0].code).toBe("73221");
    expect(Claim.priority.coding[0].code).toBe("stat");
    expect(run(s, { type: "PRIORITY", caseId: "pa-repatha", to: "expedited" })).toBe(s);
  });
});

describe("guide", () => {
  it("starts by opening the main patient", () => {
    expect(guideStep(initialState(), null, null)).toMatchObject({ n: 1, open: true });
    expect(guideStep(initialState(), "pa-repatha", "pt-chen").other).toBe(true);
  });
  it("moves forward with the case", () => {
    const n = (...a) => guideStep(run(initialState(), ...a), ID).n;
    expect([n(), n(...LAB.slice(0, 2)), n(...LAB.slice(0, 3)), n(...LAB), n(...LAB, SEND), n(...LAB, ...SIGN)]).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
