import { describe, expect, it } from "vitest";
import { BASE, daysOld } from "../lib/time.js";
import { QUEUE } from "../data/fixtures.js";
import { MAIN, REQUESTS } from "../data/requests.js";
import { coverageOf, orderOf, problems, recordsOf, relevantRequest, requestsOf } from "../lib/records.js";
import { buildFhir, patientBundle } from "../lib/fhir.js";
import { guideStep } from "../lib/guide.js";
import { PATIENTS } from "../data/patients.js";
import { historyOf } from "../lib/history.js";
import { bindBlocker, initialState, isDone, reducer } from "./reducer.js";

const ID = MAIN;
const run = (s, ...actions) => actions.reduce((acc, a) => reducer(acc, { at: BASE, ...a }), s);
const LAB = [{ type: "REQUEST_LAB" }, { type: "DISPOSITION", id: "OUT-201", to: "DELIVERED" }, { type: "REPLY", id: "OUT-201" }, { type: "BIND", id: "FAX-202" }];
const ATTEST = { type: "ATTEST", caseId: ID, rationale: REQUESTS[ID].reasons[0], note: "" };
const move = (to) => ({ type: "MOVE", caseId: ID, to, role: "Tech", action: "test" });
const fhir = (s, id) => { const cs = s.cases[id]; return buildFhir(s.records[cs.patient], coverageOf(s.records, cs.patient), { ...cs, order: orderOf(s.records, cs) }, cs, s.records); };
const item = (s, id) => s.queue.find((q) => q.id === id);

describe("prior authorization workflow", () => {
  it("cannot be submitted while evidence is missing", () => {
    expect(run(initialState(), move("SUBMITTED")).cases[ID].fsm).toBe("MISSING_DOCS");
  });

  it("cannot be attested before the lab is attached, or without a rationale", () => {
    expect(run(initialState(), ATTEST).cases[ID].attestation).toBeNull();
    expect(run(initialState(), ...LAB, { ...ATTEST, rationale: "" }).cases[ID].attestation).toBeNull();
  });

  it("attaching evidence never satisfies the prescriber criterion", () => {
    const cs = run(initialState(), ...LAB).cases[ID];
    expect(cs.criteria.map(isDone)).toEqual([true, true, true, false]);
    expect(cs.fsm).toBe("MISSING_DOCS");
  });

  it("reaches approval through every state in order", () => {
    const cs = run(initialState(), ...LAB, ATTEST, move("SUBMITTED"), move("PENDING_PAYER"), move("APPROVED")).cases[ID];
    expect(cs.history.map((h) => h[0])).toEqual(["DRAFT", "MISSING_DOCS", "READY_TO_SUBMIT", "SUBMITTED", "PENDING_PAYER", "APPROVED"]);
  });

  it("only allows an appeal after a denial", () => {
    const pending = run(initialState(), ...LAB, ATTEST, move("SUBMITTED"), move("PENDING_PAYER"));
    expect(run(pending, move("APPEAL")).cases[ID].fsm).toBe("PENDING_PAYER");
    expect(run(pending, move("DENIED"), move("APPEAL")).cases[ID].fsm).toBe("APPEAL");
  });

  it("appends to the audit log without changing earlier rows", () => {
    const before = initialState();
    const after = run(before, ...LAB, ATTEST);
    expect(after.audit.slice(0, before.audit.length)).toEqual(before.audit);
    expect(after.audit.map((e) => e.seq)).toEqual(after.audit.map((_, i) => i + 1));
  });
});

describe("evidence checks", () => {
  const replied = run(initialState(), ...LAB.slice(0, 3));
  const edit = (k, v) => run(replied, { type: "EDIT", id: "FAX-202", k, v });
  const blocker = (s, id = "FAX-202") => bindBlocker(s, item(s, id), BASE);

  it("accepts the clinic's lab report as received", () => expect(blocker(replied)).toBeNull());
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

  it("matches the order on the fax", () => {
    expect(page("FAX-101", 0).Drug).toBe(REQUESTS[ID].order.brief);
    expect(page("FAX-101", 0).NDC).toBe(REQUESTS[ID].order.ndc);
  });
  it("leaves the metformin supply the voicemail describes", () => {
    const [last, days] = metformin.fills[0];
    const left = days - daysOld(last, BASE);
    expect(String(left)).toBe(QUEUE.find((q) => q.id === "VM-106").fields.find((f) => f.k === "daysRemaining").v);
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
    const s = run(initialState(), ...LAB, ATTEST);
    Object.values(PATIENTS).forEach((p) => {
      const days = historyOf(p, s).map((r) => r.day);
      expect(days.length, p.name).toBeGreaterThan(2);
      expect(days).toEqual([...days].sort().reverse());
    });
    expect(historyOf(PATIENTS["pt-alvarez"], s).some((r) => r.title === "Request for a new HbA1c test")).toBe(true);
  });
});

describe("prior authorizations belong to patients", () => {
  const s = initialState();
  it("each covers one medication of its own patient", () => {
    const fromMeds = Object.values(PATIENTS).flatMap((p) => p.meds.filter((m) => m.pa).map((m) => [m.pa, p.id]));
    expect(Object.fromEntries(fromMeds)).toEqual(Object.fromEntries(Object.values(REQUESTS).map((r) => [r.id, r.patient])));
    expect(fromMeds.length).toBe(Object.keys(REQUESTS).length);
  });
  it("start with every requirement met once submitted", () => {
    Object.values(s.cases).filter((c) => c.fsm !== "MISSING_DOCS").forEach((c) => expect(c.criteria.every(isDone)).toBe(true));
  });
  it("open on the one that still needs work", () => {
    expect(relevantRequest(s.cases, "pt-alvarez")).toBe(MAIN);
    expect(relevantRequest(s.cases, "pt-chen")).toBe("pa-repatha");
    expect(relevantRequest(s.cases, "pt-lee")).toBeNull();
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
  const A1C = { id: "test-new", type: "test", pid: "pt-alvarez", name: "HbA1c", value: "7.9%", date: "2026-12-05", flag: "Out of range", source: "Entered by staff" };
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
  it("file a clinic fax to the chart", () => {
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
    const done = run(n, { type: "ATTEST", caseId: id, rationale: "It is working", note: "" }, go("SUBMITTED"), go("PENDING_PAYER"), go("APPROVED"));
    expect(done.cases[id].fsm).toBe("APPROVED");
  });
  it("refill once a day, and not before the insurer approves", () => {
    const n = run(s, { type: "REFILL", id: met });
    expect(n.records[met].fills[0]).toEqual(["2026-12-08", 30]);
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
    expect(run(s, save({ ...old, status: "Stopped" }), { type: "UNDO", record: old }).records[met]).toBe(old);
  });
  it("export every record of a patient", () => {
    const { entry } = patientBundle(s.records, "pt-chen");
    expect(entry.length).toBe(Object.values(s.records).filter((r) => r.pid === "pt-chen").length);
  });
});

describe("guide", () => {
  it("starts by opening the main patient", () => {
    expect(guideStep(initialState(), null, null)).toMatchObject({ n: 1, open: true });
    expect(guideStep(initialState(), "pa-repatha", "pt-chen").other).toBe(true);
  });
  it("moves forward with the case", () => {
    const n = (...a) => guideStep(run(initialState(), ...a), ID).n;
    expect([n(), n(...LAB.slice(0, 2)), n(...LAB.slice(0, 3)), n(...LAB), n(...LAB, ATTEST)]).toEqual([1, 2, 3, 4, 5]);
  });
});
