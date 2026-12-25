import { LAB_LIMIT } from "./fixtures.js";

/* Synthetic prior authorizations. Each belongs to one patient and one of that patient's medications.
   `needs` lists the three requirements staff can prove; the prescriber's signature is always the fourth.
   `steps` is what has already happened. The current state is the last step. */
export const MAIN = "pa-mounjaro";

/* What proves a requirement, as a rule over the patient's records: the newest active record of a type whose key matches
   (`latest` matches any part of the name). `maxAge`, `min` and `is` are the insurer's limits. */
export const docEv = (label, id, page) => ({ label, type: "doc", id, page });
const need = (title, rule, fact, link, extra) => ({ title, rule, fact, link, ...extra });
const by = (type, key, label) => ({ type, key, label });
const cond = (code) => by("condition", code, "Conditions list");
const refills = (label, med) => by("med", med, label);
const lab = (label, test, limits) => ({ ...by("test", test, label), ...limits });
const visit = (label, day) => by("visit", day, `Visit note, ${label}`);
const HBA1C = { type: "test", latest: "hba1c", maxAge: LAB_LIMIT };

const METFORMIN = { name: "Metformin HCl 1000 mg Oral Tablet", rxnorm: "861004" };
const T2D = { code: "E11.65", label: "Type 2 diabetes mellitus with hyperglycemia" };

const LIST = [
  {
    id: MAIN, patient: "pt-alvarez", short: "Mounjaro", accessKey: "CMM-DEMO-84K9", ref: "AUTH-DEMO-2207", dx: T2D, prior: { ...METFORMIN, note: "120 days filled, Aug to Nov 2026" },
    order: {
      name: "Mounjaro (tirzepatide) 2.5 mg/0.5 mL Auto-Injector", brief: "Mounjaro 2.5 mg/0.5 mL", rxnorm: "2601764", ndc: "0002-1506-80",
      sig: "Inject 2.5 mg under the skin once a week for 4 weeks", qty: "2 mL (4 pens) / 28 days", qtyValue: 2, written: "2026-12-07",
    },
    trigger: "The insurer needs prior authorization, with proof of earlier treatment and a recent HbA1c.",
    needs: [
      need("Type 2 diabetes diagnosis", "Listed in the patient's active conditions (E11.65)", "On the active conditions list (E11.65)", cond("E11.65")),
      need("Tried metformin first", "At least 90 days of metformin 1000 mg", "Metformin 1000 mg, 120 days filled, Aug to Nov 2026. Last refill Nov 13, 2026", refills("Refill history, 120 days", "Metformin 1000 mg")),
      need("Recent HbA1c test", `Taken in the last ${LAB_LIMIT} days`, null, HBA1C, { fax: "OUT-201" }),
    ],
    question: "Why is metformin alone not adequate for this patient?",
    reasons: ["Inadequate glycemic control on max tolerated metformin", "Patient intolerance documented"],
    waiting: "The HbA1c on file is out of date. AuthCare waits for a new result, so the prescriber is asked only once.",
    denial: "The highest metformin dose tried was not documented",
    appeal: "The appeal includes the metformin history, the new HbA1c and the signed reason. The prescriber adds a note on the maximum dose.",
    steps: [["DRAFT", "2026-12-08T09:13"], ["MISSING_DOCS", "2026-12-08T09:14"]],
  },
  {
    id: "pa-tretinoin", patient: "pt-alvarez", short: "Tretinoin", accessKey: "CMM-DEMO-12T5", ref: "AUTH-DEMO-1140", dx: { code: "L70.0", label: "Acne vulgaris" }, prior: { name: "Benzoyl peroxide 5% wash", note: "12 weeks of use, in the visit note" },
    order: { name: "Tretinoin 0.05% topical cream", brief: "Tretinoin 0.05% cream", sig: "Apply a thin layer to the face at bedtime", qty: "45 g / 90 days", qtyValue: 45, written: "2026-02-18" },
    needs: [
      need("Acne diagnosis", "Listed in the patient's active conditions (L70.0)", "On the active conditions list (L70.0)", cond("L70.0")),
      need("Tried a store-bought treatment first", "At least 8 weeks of benzoyl peroxide", "12 weeks of benzoyl peroxide", visit("Feb 18", "2026-02-18")),
      need("Medical reason for use", "The visit note shows it is not cosmetic", "Active acne on the face and jaw", visit("Feb 18", "2026-02-18")),
    ],
    signed: "Benzoyl peroxide alone did not control the acne",
    steps: [["DRAFT", "2026-02-18T15:10"], ["MISSING_DOCS", "2026-02-18T15:11"], ["READY_TO_SUBMIT", "2026-02-19T09:20"], ["SUBMITTED", "2026-02-19T09:24"], ["PENDING_PAYER", "2026-02-19T09:25"], ["APPROVED", "2026-02-24T13:05"]],
  },
  {
    id: "pa-repatha", patient: "pt-chen", short: "Repatha", accessKey: "CMM-DEMO-57H3", ref: "AUTH-DEMO-2198", dx: { code: "I25.10", label: "Coronary artery disease" }, prior: { name: "Atorvastatin 80 mg Oral Tablet", note: "120 days filled, Jul to Nov 2026" },
    order: { name: "Repatha (evolocumab) 140 mg/mL pen", brief: "Repatha 140 mg/mL", sig: "Inject 140 mg under the skin every 2 weeks", qty: "2 pens / 28 days", qtyValue: 2, written: "2026-11-30" },
    needs: [
      need("Heart disease diagnosis", "Listed in the patient's active conditions (I25.10)", "On the active conditions list (I25.10)", cond("I25.10")),
      need("Tried a statin first", "At least 90 days of a high-dose statin", "Atorvastatin 80 mg, 120 days filled", refills("Refill history, 120 days", "Atorvastatin 80 mg")),
      need("LDL cholesterol still high", "LDL of 70 mg/dL or more while taking a statin", "LDL 118 mg/dL, taken Nov 10, 2026", lab("Lab result, 118 mg/dL", "LDL cholesterol", { min: 70 })),
    ],
    signed: "LDL is above goal on the highest statin dose",
    denial: "The statin dose and dates were not documented",
    appeal: "The appeal includes the statin refill history, the LDL result and the signed reason.",
    steps: [["DRAFT", "2026-12-03T09:05"], ["MISSING_DOCS", "2026-12-03T09:06"], ["READY_TO_SUBMIT", "2026-12-04T11:30"], ["SUBMITTED", "2026-12-04T11:34"], ["PENDING_PAYER", "2026-12-04T11:35"]],
  },
  {
    id: "pa-ozempic", patient: "pt-chen", short: "Ozempic", accessKey: "CMM-DEMO-31R2", ref: "AUTH-DEMO-2163", dx: T2D, prior: { ...METFORMIN, note: "120 days filled, Jul to Nov 2026" },
    order: { name: "Ozempic (semaglutide) 1 mg dose pen", brief: "Ozempic 1 mg", sig: "Inject 1 mg under the skin once a week", qty: "1 pen / 28 days", qtyValue: 1, written: "2026-11-30" },
    needs: [
      need("Type 2 diabetes diagnosis", "Listed in the patient's active conditions (E11.65)", "On the active conditions list (E11.65)", cond("E11.65")),
      need("Tried metformin first", "At least 90 days of metformin 1000 mg", "Metformin 1000 mg, 120 days filled", refills("Refill history, 120 days", "Metformin 1000 mg")),
      need("Recent HbA1c test", `Taken in the last ${LAB_LIMIT} days`, null, HBA1C),
    ],
    signed: "Inadequate glycemic control on max tolerated metformin",
    steps: [["DRAFT", "2026-11-30T14:02"], ["MISSING_DOCS", "2026-11-30T14:03"], ["READY_TO_SUBMIT", "2026-12-01T10:22"], ["SUBMITTED", "2026-12-01T10:25"], ["PENDING_PAYER", "2026-12-01T10:26"], ["APPROVED", "2026-12-03T16:48"]],
  },
  {
    id: "pa-jardiance", patient: "pt-thompson", short: "Jardiance", accessKey: "CMM-DEMO-66J1", ref: "AUTH-DEMO-2211", dx: { code: "E11.9", label: "Type 2 diabetes mellitus without complications" }, prior: { ...METFORMIN, note: "90 days filled, Sep to Nov 2026" },
    order: { name: "Jardiance (empagliflozin) 10 mg tablet", brief: "Jardiance 10 mg", sig: "1 tablet each morning", qty: "30 tablets / 30 days", qtyValue: 30, written: "2026-12-04" },
    needs: [
      need("Type 2 diabetes diagnosis", "Listed in the patient's active conditions (E11.9)", "On the active conditions list (E11.9)", cond("E11.9")),
      need("Tried metformin first", "At least 90 days of metformin", "Metformin 1000 mg, 90 days filled", refills("Refill history, 90 days", "Metformin 1000 mg")),
      need("Kidney function checked", "eGFR of 30 or more, taken in the last 90 days", "eGFR 74, taken Oct 6, 2026", lab("Lab result, eGFR 74", "eGFR", { min: 30, maxAge: 90 })),
    ],
    signed: "HbA1c is above goal on metformin",
    denial: "The metformin refill dates were not documented",
    appeal: "The appeal includes the metformin refill history, the kidney test and the signed reason.",
    question: "Why is metformin alone not adequate for this patient?", reasons: ["HbA1c is above goal on metformin", "Patient intolerance documented"],
    steps: [["DRAFT", "2026-12-04T10:40"], ["MISSING_DOCS", "2026-12-04T10:41"], ["READY_TO_SUBMIT", "2026-12-07T16:02"]],
  },
  {
    id: "pa-symbicort", patient: "pt-ortiz", short: "Symbicort", accessKey: "CMM-DEMO-20S8", ref: "AUTH-DEMO-2185", dx: { code: "J45.40", label: "Moderate persistent asthma, uncomplicated" }, prior: { name: "Fluticasone HFA 44 mcg inhaler", note: "90 days filled, Sep to Nov 2026" },
    order: { name: "Symbicort (budesonide and formoterol) 160/4.5 mcg inhaler", brief: "Symbicort 160/4.5 mcg", sig: "2 puffs twice daily", qty: "1 inhaler / 30 days", qtyValue: 1, written: "2026-11-30" },
    needs: [
      need("Asthma diagnosis", "Listed in the patient's active conditions (J45.40)", "On the active conditions list (J45.40)", cond("J45.40")),
      need("Tried a daily inhaler first", "At least 60 days of a steroid inhaler", "Fluticasone 44 mcg, 90 days filled", refills("Refill history, 90 days", "Fluticasone HFA 44 mcg")),
      need("Recent breathing test", "Taken in the last 12 months", "Peak flow 380 L/min, taken Nov 30, 2026", lab("Test result, 380 L/min", "Peak flow", { maxAge: 365 })),
    ],
    signed: "Symptoms continue on a daily steroid inhaler",
    denial: "The insurer wants proof that the daily inhaler was used as directed",
    appeal: "The appeal includes the inhaler refill history, the breathing test and the signed reason.",
    steps: [["DRAFT", "2026-11-30T16:20"], ["MISSING_DOCS", "2026-11-30T16:21"], ["READY_TO_SUBMIT", "2026-12-01T12:10"], ["SUBMITTED", "2026-12-01T12:14"], ["PENDING_PAYER", "2026-12-01T12:15"], ["DENIED", "2026-12-04T15:32"]],
  },
  {
    id: "pa-nurtec", patient: "pt-nair", short: "Nurtec", accessKey: "CMM-DEMO-73N4", ref: "AUTH-DEMO-2216", dx: { code: "G43.009", label: "Migraine without aura, not intractable" }, prior: { name: "Sumatriptan 50 mg Oral Tablet", note: "Refilled Oct 19, 2026" },
    order: { name: "Nurtec ODT (rimegepant) 75 mg tablet", brief: "Nurtec ODT 75 mg", sig: "1 tablet on the tongue at the start of a migraine", qty: "8 tablets / 30 days", qtyValue: 8, written: "2026-12-02" },
    trigger: "The insurer needs proof that two other migraine medicines were tried.",
    needs: [
      need("Migraine diagnosis", "Listed in the patient's active conditions (G43.009)", "On the active conditions list (G43.009)", cond("G43.009")),
      need("Tried sumatriptan first", "Listed in the patient's medications", "Sumatriptan 50 mg, refilled Oct 19, 2026", refills("Medication list", "Sumatriptan 50 mg")),
      need("Tried a second migraine medicine", "Records of rizatriptan from an earlier clinic", null, { type: "med", latest: "rizatriptan" }, { gap: "Rizatriptan was tried at an earlier clinic, but its records are not here yet. The clinic was asked on Dec 7.", fax: "FAX-108" }),
    ],
    question: "Why is sumatriptan alone not adequate for this patient?", reasons: ["Sumatriptan does not work reliably", "Side effects documented"],
    waiting: "Records of the second medicine have not arrived. AuthCare waits for them, so the prescriber is asked only once.",
    steps: [["DRAFT", "2026-12-07T16:04"], ["MISSING_DOCS", "2026-12-07T16:05"]],
  },
  {
    id: "pa-aimovig", patient: "pt-nair", short: "Aimovig", accessKey: "CMM-DEMO-45A9", ref: "AUTH-DEMO-1874", dx: { code: "G43.009", label: "Migraine without aura, not intractable" }, prior: { name: "Amitriptyline 25 mg Oral Tablet", note: "3 months of use, in the visit note" },
    order: { name: "Aimovig (erenumab) 70 mg/mL autoinjector", brief: "Aimovig 70 mg/mL", sig: "Inject 70 mg under the skin once a month", qty: "1 pen / 30 days", qtyValue: 1, written: "2026-08-20" },
    needs: [
      need("Migraine diagnosis", "Listed in the patient's active conditions (G43.009)", "On the active conditions list (G43.009)", cond("G43.009")),
      need("Tried a preventive tablet first", "At least 60 days of a preventive tablet", "3 months of amitriptyline", visit("Aug 20", "2026-08-20")),
      need("Migraine days recorded", "At least 4 migraine days a month", "Six migraine days a month", visit("Aug 20", "2026-08-20")),
    ],
    signed: "Amitriptyline did not reduce migraine days",
    denial: "The insurer wants a second preventive tablet to be tried",
    appeal: "The appeal includes the amitriptyline history, the migraine days and the signed reason.",
    steps: [["DRAFT", "2026-08-20T11:15"], ["MISSING_DOCS", "2026-08-20T11:16"], ["READY_TO_SUBMIT", "2026-08-21T09:02"], ["SUBMITTED", "2026-08-21T09:06"], ["PENDING_PAYER", "2026-08-21T09:07"], ["DENIED", "2026-08-26T14:40"]],
  },
  {
    id: "pa-eliquis", patient: "pt-briggs", short: "Eliquis", accessKey: "CMM-DEMO-08E6", ref: "AUTH-DEMO-1022", dx: { code: "I48.91", label: "Unspecified atrial fibrillation" }, prior: null,
    order: { name: "Eliquis (apixaban) 5 mg tablet", brief: "Eliquis 5 mg", sig: "1 tablet twice daily", qty: "60 tablets / 30 days", qtyValue: 60, written: "2026-01-12" },
    needs: [
      need("Atrial fibrillation diagnosis", "Listed in the patient's active conditions (I48.91)", "On the active conditions list (I48.91)", cond("I48.91")),
      need("Stroke risk recorded", "The score is in the visit note", "Stroke risk score of 2", visit("Jan 12", "2026-01-12")),
      need("Kidney function checked", "Creatinine is in the visit note", "Creatinine 1.0 mg/dL", visit("Jan 12", "2026-01-12")),
    ],
    signed: "A blood thinner is needed to lower stroke risk",
    steps: [["DRAFT", "2026-01-12T10:30"], ["MISSING_DOCS", "2026-01-12T10:31"], ["READY_TO_SUBMIT", "2026-01-12T14:18"], ["SUBMITTED", "2026-01-12T14:22"], ["PENDING_PAYER", "2026-01-12T14:23"], ["APPROVED", "2026-01-14T11:47"]],
  },
  {
    id: "pa-humira", patient: "pt-rossi", short: "Humira", accessKey: "CMM-DEMO-91H7", ref: "AUTH-DEMO-2150", dx: { code: "M06.9", label: "Rheumatoid arthritis, unspecified" }, prior: { name: "Methotrexate 2.5 mg Oral Tablet", note: "120 days filled, Aug to Nov 2026" },
    order: { name: "Humira (adalimumab) 40 mg/0.4 mL pen", brief: "Humira 40 mg/0.4 mL", sig: "Inject 40 mg under the skin every 2 weeks", qty: "2 pens / 28 days", qtyValue: 2, written: "2026-11-20" },
    needs: [
      need("Rheumatoid arthritis diagnosis", "Listed in the patient's active conditions (M06.9)", "On the active conditions list (M06.9)", cond("M06.9")),
      need("Tried methotrexate first", "At least 90 days of methotrexate", "Methotrexate 15 mg weekly, 120 days filled", refills("Refill history, 120 days", "Methotrexate 2.5 mg")),
      need("Negative tuberculosis test", "Taken in the last 12 months", "Negative, taken Nov 17, 2026", lab("Lab result, negative", "Tuberculosis blood test", { is: "negative", maxAge: 365 })),
    ],
    signed: "Joint swelling continues on methotrexate",
    denial: "A lower-cost version was not tried first",
    appeal: "The appeal includes the methotrexate history, the tuberculosis test and the signed reason.",
    steps: [["DRAFT", "2026-11-20T13:40"], ["MISSING_DOCS", "2026-11-20T13:41"], ["READY_TO_SUBMIT", "2026-11-23T09:15"], ["SUBMITTED", "2026-11-23T09:18"], ["PENDING_PAYER", "2026-11-23T09:19"], ["DENIED", "2026-12-01T10:05"], ["APPEAL", "2026-12-03T14:50"]],
  },
];

export const REQUESTS = Object.fromEntries(LIST.map((r) => [r.id, r]));

/* A request started from any medication. Its proof comes straight from the patient's records. */
export const newRequest = ({ id, pid, med, n }) => ({
  id, patient: pid, med: med.id, short: med.name.split(" ")[0], accessKey: `CMM-DEMO-N${100 + n}`, ref: `AUTH-DEMO-${3000 + n}`, dx: null, prior: null,
  needs: [
    need("Diagnosis on file", "An active condition in the patient's record", null, { type: "condition", of: "med" }, { gap: "Choose the active condition this medication is for." }),
    need("Active insurance", "The plan is active today", null, { type: "coverage", latest: "" }, { gap: "There is no active insurance on file. Add the plan." }),
    need("Visit in the last 12 months", "A recent visit or note", null, { type: "visit", latest: "", maxAge: 365 }, { gap: "There is no visit in the last 12 months. Add the visit note." }),
  ],
  question: `Why does this patient need ${med.name}?`, reasons: ["It is working and should continue", "Lower-cost options are not suitable"],
  denial: "The insurer wants more detail on earlier treatment", appeal: "The appeal includes the diagnosis, the latest visit note and the signed reason.",
});
