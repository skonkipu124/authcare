import { BASE, ts } from "../lib/time.js";

/* The office fax machine: everything received or sent, whichever patient is open. All synthetic. */
export const LAB_LIMIT = 90;
export const CORR_MAYA = "CORR-MAYA-01";
export const PRESCRIBER = { name: "Dr. Daniel Okafor, MD", npi: "1000000004", fax: "(555) 014-2280" };

export const F = (k, v, extra) => ({ k, v, ...extra });
const MAYA = [F("patientName", "Maya Alvarez"), F("dob", "1978-04-12")];
const BIND_ORDER = { crit: "c1", page: 1, label: "Order sheet, page 1" };
const BIND_HISTORY = { crit: "c2", page: 2, label: "Medication history, page 2" };

const PAGE_ORDER = {
  title: "Referral / Order Sheet", from: "(555) 014-2280", rows: [
    ["Patient", "Maya Alvarez"], ["DOB", "1978-04-12"], ["Drug", "Mounjaro 2.5 mg/0.5 mL", true], ["NDC", "0002-1506-80", true],
    ["Sig", "2.5 mg SQ once weekly x 4 weeks"], ["Qty", "2 mL (4 pens) / 28 days"], ["Dx", "E11.65, Z79.84"]], sign: "D. Okafor",
};
const PAGE_HISTORY = {
  title: "Medication & Lab History", from: "(555) 014-2280", rows: [
    ["Patient", "Maya Alvarez"], ["Current", "Metformin HCl 1000 mg tab", true], ["Fills", "120 days, Aug–Nov 2026", true],
    ["HbA1c", "8.4%  (2026-06-14)"], ["Allergies", "None recorded"]], body: 4,
};

export const QUEUE = [
  {
    id: "FAX-101", dir: "INBOUND", channel: "FAX", cat: "FAX_RX", status: "NEW", conf: 0.97, at: ts("2026-12-08T09:12"), who: "Maya Alvarez",
    title: "Referral and order sheet (2 pages)", pages: [PAGE_ORDER, PAGE_HISTORY], splittable: true, binds: [BIND_ORDER, BIND_HISTORY],
    fields: [...MAYA, F("drugName", "Mounjaro 2.5 mg/0.5 mL"), F("ndc", "0002-1506-80"), F("4548-4 / HbA1c", "8.4%")],
  },
  {
    id: "FAX-102", dir: "INBOUND", channel: "FAX", cat: "INSURANCE_AUDIT", status: "NEW", conf: 0.95, at: ts("2026-12-08T08:31"), who: "Marcus Chen",
    title: "Insurance audit notice", deadline: BASE + (4 * 3600 + 18 * 60 + 22) * 1000,
    pages: [{ title: "Documentation Audit Notice", from: "Meridian Health PPO", rows: [["Member", "Marcus Chen"], ["Claim", "Ozempic 1 mg"], ["Request", "Proof of delivery + Rx image"], ["Respond by", "2026-12-08 13:59", true]], body: 5 }],
    fields: [F("patientName", "Marcus Chen"), F("drugName", "Ozempic 1 mg"), F("requestType", "Proof of delivery + Rx image"), F("responseDue", "2026-12-08 13:59")],
  },
  {
    id: "FAX-103", dir: "INBOUND", channel: "FAX", cat: "FAX_RX", status: "IN_PROGRESS", conf: 0.62, at: ts("2026-12-08T08:05"), who: "Maya Alvarez (unconfirmed)",
    title: "Handwritten metformin prescription", hitl: true, binds: [{ crit: "c2", page: 1, label: "Handwritten prescription, page 1" }],
    pages: [{ title: "Rx", hand: true, from: "(555) 014-2280", rows: [["Name", "Maya Alvar z"], ["DOB", "4/12/78"], ["Rx", "Metformin 10 0 mg", true], ["Sig", "1 tab BID w/ food"], ["Qty", "60"]], sign: "D Okafor" }],
    fields: [F("patientName", "Maya Alvar?z", { suggest: "Maya Alvarez" }), F("dob", "1978-04-12"), F("drugName", "Metformin HCl 10?0 mg", { suggest: "Metformin HCl 1000 mg" }), F("quantity", "60 tablets")],
  },
  {
    id: "FAX-104", dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at: ts("2026-12-07T15:41"), who: "Marcus Chen",
    title: "Request for two visit notes", corr: "CORR-77", disposition: "DELIVERED",
    pages: [{ title: "Chart Notes Request", from: "AuthCare Intake", rows: [["To", "Dr. Okafor"], ["Fax", "(555) 014-2280"], ["Patient", "Marcus Chen"], ["Need", "Nov + Dec visit notes", true], ["Ref", "CORR-77"]], body: 3 }],
    fields: [F("patientName", "Marcus Chen"), F("requested", "Nov + Dec visit notes"), F("correlationId", "CORR-77")],
  },
  {
    id: "FAX-108", dir: "OUTBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "WAITING_ON_CLINIC", conf: null, at: ts("2026-12-07T16:12"), who: "Priya Nair",
    title: "Request for earlier migraine records", corr: "CORR-82", disposition: "DELIVERED", canReply: true,
    pages: [{ title: "Medication Records Request", from: "AuthCare Intake", rows: [["To", "Lakeside Clinic"], ["Fax", "(555) 016-7741"], ["Patient", "Priya Nair"], ["Need", "Rizatriptan dates and dose", true], ["Ref", "CORR-82"]], body: 3 }],
    fields: [F("patientName", "Priya Nair"), F("requested", "Rizatriptan dates and dose"), F("correlationId", "CORR-82")],
  },
  {
    id: "FAX-105", dir: "INBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "ATTACHED_TO_PA", conf: 0.94, at: ts("2026-12-08T07:52"), who: "Marcus Chen",
    title: "November visit note from clinic", corr: "CORR-77",
    pages: [{ title: "Chart Note Reply", from: "(555) 014-2280", rows: [["Patient", "Marcus Chen"], ["Visit", "2026-11-30"], ["HbA1c", "8.9%  (2026-11-10)", true], ["Dec note", "To follow after visit"], ["Ref", "CORR-77"]], sign: "D. Okafor", body: 2 }],
    fields: [F("patientName", "Marcus Chen"), F("visitDate", "2026-11-30"), F("4548-4 / HbA1c", "8.9%"), F("correlationId", "CORR-77")],
  },
  {
    id: "VM-106", dir: "INBOUND", channel: "VOICEMAIL", cat: "REFILL_REQUEST", status: "NEW", conf: 0.91, at: ts("2026-12-08T07:18"), who: "Maya Alvarez",
    title: "Metformin refill request", refill: "med-alvarez-metformin-1000-mg",
    transcript: [["Hi, this is", 0], ["Maya Alvarez", 2, 1], ["calling about my", 5], ["metformin", 8, 1], ["refill. I have about", 10], ["five days left", 13, 1], ["and I'd like to", 16], ["pick it up Thursday", 18, 1], ["if that works. Thank you.", 21]],
    fields: [...MAYA.slice(0, 1), F("drugName", "Metformin HCl 1000 mg"), F("daysRemaining", "5"), F("pickup", "Thursday")],
  },
  {
    id: "EM-107", dir: "INBOUND", channel: "EMAIL", cat: "PROMOTIONAL_SPAM", status: "RESOLVED", conf: 0.99, at: ts("2026-12-07T17:26"), who: "Vendor mailing list",
    title: "Webinar flyer: “Fax less in 2027”", low: true,
    pages: [{ title: "Fax Less in 2027", from: "Vendor mailing list", rows: [["Type", "Promotional webinar", true], ["Action", "None required"]], body: 5 }],
    fields: [F("sender", "Vendor mailing list"), F("actionRequired", "None")],
  },
];

/* What the clinic sends back when the demo plays a reply. `adds` is the record filed to the chart once staff accept the fax. */
export const REPLIES = {
  "OUT-201": {
    toast: "The clinic replied: HbA1c 8.1%",
    item: {
      id: "FAX-202", dir: "INBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "NEW", conf: 0.96, who: "Maya Alvarez",
      title: "HbA1c lab report from clinic", corr: CORR_MAYA, binds: [{ crit: "c3", page: 1 }],
      pages: [{ title: "Laboratory Report", from: "(555) 014-2280", rows: [["Patient", "Maya Alvarez"], ["DOB", "1978-04-12"], ["Collected", "2026-12-02"], ["LOINC", "4548-4"], ["HbA1c", "8.1%   HIGH", true], ["Ref range", "4.0 – 5.6%"], ["Ref", CORR_MAYA]], sign: "D. Okafor", body: 2 }],
      fields: [...MAYA, F("loinc", "4548-4"), F("value", "8.1%"), F("collected", "2026-12-02")],
    },
  },
  "FAX-108": {
    toast: "The clinic replied with the rizatriptan records",
    item: {
      id: "FAX-203", dir: "INBOUND", channel: "FAX", cat: "PA_CORRESPONDENCE", status: "NEW", conf: 0.95, who: "Priya Nair", request: "pa-nurtec",
      title: "Rizatriptan records from Lakeside Clinic", corr: "CORR-82", binds: [{ crit: "c3", page: 1 }],
      pages: [{ title: "Medication Record", from: "(555) 016-7741", rows: [["Patient", "Priya Nair"], ["DOB", "1990-05-17"], ["Drug", "Rizatriptan 10 mg", true], ["Used", "Jan to Jun 2025"], ["Result", "Little relief, stopped"], ["Ref", "CORR-82"]], sign: "L. Moreau", body: 2 }],
      fields: [F("patientName", "Priya Nair"), F("dob", "1990-05-17"), F("drugName", "Rizatriptan 10 mg"), F("sig", "1 tablet at the start of a migraine"), F("collected", "2025-01-14")],
    },
  },
};
