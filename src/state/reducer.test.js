import { describe, expect, it } from "vitest";
import { BASE, daysOld } from "../lib/time.js";
import { QUEUE } from "../data/fixtures.js";
import { MAIN, REQUESTS, relevantRequest, requestsOf } from "../data/requests.js";
import { buildFhir } from "../lib/fhir.js";
import { guideStep } from "../lib/guide.js";
import { PATIENTS } from "../data/patients.js";
import { historyOf } from "../lib/history.js";
import { bindBlocker, initialState, isDone, reducer } from "./reducer.js";

const ID = MAIN;
const run = (s, ...actions) => actions.reduce((acc, a) => reducer(acc, { at: BASE, ...a }), s);
const LAB = [{ type: "REQUEST_LAB" }, { type: "DISPOSITION", id: "OUT-201", to: "DELIVERED" }, { type: "REPLY", id: "OUT-201" }, { type: "BIND", id: "FAX-202" }];
const ATTEST = { type: "ATTEST", caseId: ID, rationale: REQUESTS[ID].reasons[0], note: "" };
const move = (to) => ({ type: "MOVE", caseId: ID, to, role: "Tech", action: "test" });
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
    const { submit } = buildFhir(PATIENTS["pt-alvarez"], REQUESTS[ID], s.cases[ID]);
    expect(submit.Observation.valueQuantity.value).toBe(8.1);
    expect(submit.QuestionnaireResponse.status).toBe("in-progress");
  });
});

describe("patients", () => {
  it("have ages that match their birth dates", () => {
    Object.values(PATIENTS).forEach((p) => {
      const [y, m, d] = p.dob.split("-").map(Number);
      expect(p.age, p.name).toBe(2026 - y - (m > 12 || (m === 12 && d > 8) ? 1 : 0));
    });
  });
  it("have a history sorted newest first, including the live request", () => {
    const s = run(initialState(), ...LAB, ATTEST);
    Object.values(PATIENTS).forEach((p) => {
      const days = historyOf(p, s.cases, s.queue).map((r) => r.day);
      expect(days.length, p.name).toBeGreaterThan(2);
      expect(days).toEqual([...days].sort().reverse());
    });
    expect(historyOf(PATIENTS["pt-alvarez"], s.cases, s.queue).some((r) => r.title === "Request for a new HbA1c test")).toBe(true);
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
    expect(relevantRequest("pt-alvarez", s.cases)).toBe(MAIN);
    expect(relevantRequest("pt-chen", s.cases)).toBe("pa-repatha");
    expect(relevantRequest("pt-lee", s.cases)).toBeNull();
    expect(requestsOf("pt-chen").length).toBe(2);
  });
  it("point only at faxes, notes and medications that exist", () => {
    Object.values(REQUESTS).forEach((r) => {
      const p = PATIENTS[r.patient];
      const cards = ["condition", "a1c", "otherlabs", ...p.notes.map((n) => `note${n[0]}`), ...p.meds.map((m) => `med-${m.name}`)];
      r.needs.forEach((n) => n.ev.forEach((e) => expect(cards, r.id).toContain(e.card)));
      r.needs.filter((n) => n.fax).forEach((n) => expect(QUEUE.some((q) => q.id === n.fax)).toBe(true));
    });
  });
  it("build insurer data for every patient", () => {
    Object.values(REQUESTS).forEach((r) => expect(buildFhir(PATIENTS[r.patient], r, s.cases[r.id]).submit.Condition.code.coding[0].code).toBe(r.dx.code));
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
