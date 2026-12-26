import { BASE, ts } from "../lib/time.js";

/* The prior authorization team's fax machine: everything received or sent, whichever patient is open. All synthetic. */
export const LAB_LIMIT = 90;
export const CORR_MAYA = "CORR-MAYA-01";
/* Each request is signed by the provider who ordered it. */
export const PROVIDERS = {
  okafor: { id: "okafor", name: "Dr. Daniel Okafor, MD", short: "Dr. Okafor", dept: "Internal Medicine", npi: "1000000004", fax: "(555) 014-2280" },
  whitfield: { id: "whitfield", name: "Dr. Lena Whitfield, MD", short: "Dr. Whitfield", dept: "Orthopedic Surgery", npi: "1000000012", fax: "(555) 014-2281" },
  rao: { id: "rao", name: "Dr. Amit Rao, MD", short: "Dr. Rao", dept: "Gastroenterology", npi: "1000000020", fax: "(555) 014-2282" },
  santos: { id: "santos", name: "Dr. Maria Santos, MD", short: "Dr. Santos", dept: "Oncology", npi: "1000000038", fax: "(555) 014-2283" },
};
/* The specialists who share the work. The first one is signed in. */
export const STAFF = ["Jamie Reed", "Chris Dalton", "Nina Flores"];
export const ME = STAFF[0];

export const TEAM = "Prior Authorization Team";
export const TEAM_FAX = "(555) 012-4100";
/* The line printed at the top of every fax the team sends. */
export const SENDER = `${TEAM} ${TEAM_FAX}`;
export const HOSPITAL = "Fairhaven Demo Hospital";
export const PHARMACY = "Elm Street Pharmacy, (555) 019-3300";
export const LAB = { name: "Cedar Lane Laboratory", fax: "(555) 017-4402" };

export const F = (k, v, extra) => ({ k, v, ...extra });
const MAYA = [F("patientName", "Maya Alvarez"), F("dob", "1978-04-12")];
const BIND_PROBLEMS = { crit: "c1", page: 1, label: "Outside problem list, page 1" };
const BIND_HISTORY = { crit: "c2", page: 2, label: "Medication history, page 2" };

const PAGE_PROBLEMS = {
  title: "Problem List", from: "Westbrook Family Medicine", rows: [
    ["Patient", "Maya Alvarez"], ["DOB", "1978-04-12"], ["Diagnosis", "Type 2 diabetes", true], ["ICD-10-CM", "E11.65", true],
    ["Also listed", "L70.0, Z79.84"], ["Allergies", "None documented"]], sign: "R. Lindholm",
};
const PAGE_HISTORY = {
  title: "Medication & Lab History", from: "Westbrook Family Medicine", rows: [
    ["Patient", "Maya Alvarez"], ["Current", "Metformin HCl 1000 mg tab", true], ["Fills", "120 days, Aug–Nov 2026", true],
    ["HbA1c", "8.4%  (2026-06-14)"]], body: 4,
};

export const QUEUE = [
  {
    id: "FAX-101", dir: "INBOUND", channel: "FAX", cat: "MEDICAL_RECORDS", status: "NEW", conf: 0.97, at: ts("2026-12-08T09:12"), who: "Maya Alvarez",
    title: "Outside records (2 pages)", pages: [PAGE_PROBLEMS, PAGE_HISTORY], splittable: true, binds: [BIND_PROBLEMS, BIND_HISTORY],
    fields: [...MAYA, F("diagnosis", "E11.65 Type 2 diabetes"), F("4548-4 / HbA1c", "8.4%")],
  },
  {
    id: "FAX-109", dir: "INBOUND", channel: "FAX", cat: "PAYER_REQUEST", status: "NEW", conf: 0.96, at: ts("2026-12-08T09:20"), who: "Angela Brooks", asks: "pa-trastuzumab", request: "pa-trastuzumab",
    title: "Urgent payer request: echocardiogram", deadline: ts("2026-12-08T12:30"),
    pages: [{ title: "Expedited Review: Records Needed", from: "Meridian Health PPO", rows: [["Member", "Angela Brooks"], ["Request", "Trastuzumab infusion"], ["Send", "Echocardiogram + HER2 result", true], ["Respond by", "2026-12-08 12:30", true]], body: 5 }],
    fields: [F("patientName", "Angela Brooks"), F("drugName", "Trastuzumab infusion"), F("requestType", "Echocardiogram + HER2 result"), F("responseDue", "2026-12-08 12:30")],
  },
  {
    id: "FAX-102", dir: "INBOUND", channel: "FAX", cat: "PAYER_REQUEST", status: "NEW", conf: 0.95, at: ts("2026-12-08T08:31"), who: "Marcus Chen", asks: "pa-repatha", request: "pa-repatha",
    title: "Payer request for information", deadline: BASE + (4 * 3600 + 18 * 60 + 22) * 1000,
    pages: [{ title: "Request for Additional Information", from: "Meridian Health PPO", rows: [["Member", "Marcus Chen"], ["Request", "Repatha 140 mg/mL"], ["Send", "Statin fill history + LDL result", true], ["Respond by", "2026-12-08 13:59", true]], body: 5 }],
    fields: [F("patientName", "Marcus Chen"), F("drugName", "Repatha 140 mg/mL"), F("requestType", "Statin fill history + LDL result"), F("responseDue", "2026-12-08 13:59")],
  },
  {
    id: "FAX-103", dir: "INBOUND", channel: "FAX", cat: "MEDICAL_RECORDS", status: "IN_PROGRESS", conf: 0.62, at: ts("2026-12-08T08:05"), who: "Maya Alvarez (unconfirmed)",
    title: "Handwritten record: metformin", hitl: true, binds: [{ crit: "c2", page: 1, label: "Handwritten medication record, page 1" }],
    pages: [{ title: "Medication record", hand: true, from: "Westbrook Family Medicine", rows: [["Name", "Maya Alvar z"], ["DOB", "4/12/78"], ["Drug", "Metformin 10 0 mg", true], ["Sig", "1 tab BID w/ food"], ["Qty", "60"]], sign: "R Lindholm" }],
    fields: [F("patientName", "Maya Alvar?z", { suggest: "Maya Alvarez" }), F("dob", "1978-04-12"), F("drugName", "Metformin HCl 10?0 mg", { suggest: "Metformin HCl 1000 mg" }), F("quantity", "60 tablets")],
  },
  {
    id: "FAX-104", dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at: ts("2026-12-07T15:41"), who: "Marcus Chen",
    request: "pa-repatha", title: "Cardiology notes request", corr: "CORR-77", disposition: "DELIVERED",
    pages: [{ title: "Chart Notes Request", from: SENDER, rows: [["To", "Harbor Cardiology"], ["Fax", "(555) 018-3310"], ["Patient", "Marcus Chen"], ["Need", "Nov + Dec visit notes", true], ["Ref", "CORR-77"]], body: 3 }],
    fields: [F("patientName", "Marcus Chen"), F("requested", "Nov + Dec visit notes"), F("correlationId", "CORR-77")],
  },
  {
    id: "FAX-108", dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at: ts("2026-12-07T16:12"), who: "Priya Nair",
    title: "Outside records request: rizatriptan", corr: "CORR-82", disposition: "DELIVERED", canReply: true,
    pages: [{ title: "Medication Records Request", from: SENDER, rows: [["To", "Lakeside Clinic"], ["Fax", "(555) 016-7741"], ["Patient", "Priya Nair"], ["Need", "Rizatriptan dates and dose", true], ["Ref", "CORR-82"]], body: 3 }],
    fields: [F("patientName", "Priya Nair"), F("requested", "Rizatriptan dates and dose"), F("correlationId", "CORR-82")],
  },
  {
    id: "FAX-105", dir: "INBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "ATTACHED_TO_PA", conf: 0.94, at: ts("2026-12-08T07:52"), who: "Marcus Chen",
    request: "pa-repatha", title: "Cardiology note, Nov 18", corr: "CORR-77",
    pages: [{ title: "Chart Note Reply", from: "Harbor Cardiology", rows: [["Patient", "Marcus Chen"], ["Visit", "2026-11-18"], ["LDL", "118 mg/dL  (2026-11-10)", true], ["Dec note", "To follow after visit"], ["Ref", "CORR-77"]], sign: "T. Reyes", body: 2 }],
    fields: [F("patientName", "Marcus Chen"), F("visitDate", "2026-11-18"), F("ldl", "118 mg/dL"), F("correlationId", "CORR-77")],
  },
  {
    id: "VM-106", dir: "INBOUND", channel: "VOICEMAIL", cat: "PATIENT_CALL", status: "NEW", conf: 0.91, at: ts("2026-12-08T07:18"), who: "Maya Alvarez",
    title: "Patient call: Mounjaro status", request: "pa-mounjaro",
    transcript: [["Hi, this is", 0], ["Maya Alvarez", 2, 1], ["calling about my", 5], ["Mounjaro", 8, 1], ["prescription. The pharmacy says it", 10], ["needs approval", 13, 1], ["from my insurance. Can you", 16], ["call me back", 18, 1], ["with an update? Thank you.", 21]],
    fields: [...MAYA.slice(0, 1), F("drugName", "Mounjaro 2.5 mg/0.5 mL"), F("requested", "Call back with prior authorization status")],
  },
  {
    id: "EM-107", dir: "INBOUND", channel: "EMAIL", cat: "PROMOTIONAL_SPAM", status: "RESOLVED", conf: 0.99, at: ts("2026-12-07T17:26"), who: "Vendor mailing list",
    title: "Webinar flyer: “Fax less in 2027”", low: true,
    pages: [{ title: "Fax Less in 2027", from: "Vendor mailing list", rows: [["Type", "Promotional webinar", true], ["Action", "None required"]], body: 5 }],
    fields: [F("sender", "Vendor mailing list"), F("actionRequired", "None")],
  },
];

/* What comes back when the demo plays a reply. `adds` is the record filed to the chart once staff accept the fax. */
export const REPLIES = {
  "OUT-201": {
    item: {
      id: "FAX-202", dir: "INBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "NEW", conf: 0.96, who: "Maya Alvarez",
      title: "Lab report: HbA1c", corr: CORR_MAYA, binds: [{ crit: "c3", page: 1 }],
      pages: [{ title: "Laboratory Report", from: LAB.name, rows: [["Patient", "Maya Alvarez"], ["DOB", "1978-04-12"], ["Collected", "2026-12-02"], ["LOINC", "4548-4"], ["HbA1c", "8.1%   HIGH", true], ["Ref range", "4.0 – 5.6%"], ["Ref", CORR_MAYA]], sign: "M. Abara", body: 2 }],
      fields: [...MAYA, F("loinc", "4548-4"), F("value", "8.1%"), F("collected", "2026-12-02")],
    },
  },
  "FAX-108": {
    item: {
      id: "FAX-203", dir: "INBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "NEW", conf: 0.95, who: "Priya Nair", request: "pa-nurtec",
      title: "Medication record: rizatriptan", corr: "CORR-82", binds: [{ crit: "c3", page: 1 }],
      pages: [{ title: "Medication Record", from: "(555) 016-7741", rows: [["Patient", "Priya Nair"], ["DOB", "1990-05-17"], ["Drug", "Rizatriptan 10 mg", true], ["Used", "Jan to Jun 2025"], ["Result", "Little relief, stopped"], ["Ref", "CORR-82"]], sign: "L. Moreau", body: 2 }],
      fields: [F("patientName", "Priya Nair"), F("dob", "1990-05-17"), F("drugName", "Rizatriptan 10 mg"), F("sig", "1 tablet at the start of a migraine"), F("collected", "2025-01-14")],
    },
  },
};
