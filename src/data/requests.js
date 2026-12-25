import { LAB_LIMIT } from "./fixtures.js";

/* Synthetic prior authorizations. Each belongs to one patient and one of that patient's medications or orders.
   `needs` lists the three requirements staff can prove; the provider's signature is always the fourth.
   `steps` is what has already happened. The current state is the last step. */
export const MAIN = "pa-mounjaro";

/* What proves a requirement, as a rule over the patient's records: the newest active record of a type whose key matches
   (`latest` matches any part of the name). `maxAge`, `min` and `is` are the payer's limits. */
export const docEv = (label, id, page) => ({ label, type: "doc", id, page });
const need = (title, rule, fact, link, extra) => ({ title, rule, fact, link, ...extra });
const by = (type, key, label) => ({ type, key, label });
const cond = (code) => by("condition", code, "Problem list");
const refills = (label, med) => by("med", med, label);
const lab = (label, test, limits) => ({ ...by("test", test, label), ...limits });
const visit = (label, day) => by("visit", day, `Progress note, ${label}`);
const HBA1C = { type: "test", latest: "hba1c", maxAge: LAB_LIMIT };

const METFORMIN = { name: "Metformin HCl 1000 mg Oral Tablet", rxnorm: "861004" };
const T2D = { code: "E11.65", label: "Type 2 diabetes mellitus with hyperglycemia" };

const LIST = [
  {
    id: MAIN, patient: "pt-alvarez", short: "Mounjaro", accessKey: "EPA-DEMO-84K9", ref: "AUTH-DEMO-2207", dx: T2D, prior: { ...METFORMIN, note: "120 days filled, Aug to Nov 2026" },
    order: {
      name: "Mounjaro (tirzepatide) 2.5 mg/0.5 mL Auto-Injector", brief: "Mounjaro 2.5 mg/0.5 mL", rxnorm: "2601764", ndc: "0002-1506-80",
      sig: "Inject 2.5 mg subcutaneously once a week for 4 weeks", qty: "2 mL (4 pens) / 28 days", qtyValue: 2, written: "2026-12-07",
    },
    trigger: "Prior authorization required, with step therapy history and a recent HbA1c.",
    needs: [
      need("Diagnosis: type 2 diabetes", "Active on the problem list (E11.65)", "Active on the problem list (E11.65)", cond("E11.65")),
      need("Step therapy: metformin", "At least 90 days of metformin 1000 mg", "Metformin 1000 mg, 120 days filled, Aug to Nov 2026. Last fill Nov 13, 2026", refills("Fill history, 120 days", "Metformin 1000 mg")),
      need("Recent HbA1c", `Collected within the last ${LAB_LIMIT} days`, null, HBA1C, { fax: "OUT-201" }),
    ],
    question: "Why is metformin alone not adequate for this patient?",
    reasons: ["Inadequate glycemic control on maximum tolerated metformin", "Documented intolerance"],
    waiting: "The HbA1c on file is over 90 days old. A current result is needed first.",
    denial: "The highest metformin dose tried was not documented",
    appeal: "The appeal includes the metformin history, the new HbA1c and the signed attestation. The provider adds a note on the maximum dose.",
    steps: [["DRAFT", "2026-12-08T09:13"], ["MISSING_DOCS", "2026-12-08T09:14"]],
  },
  {
    id: "pa-tretinoin", patient: "pt-alvarez", short: "Tretinoin", accessKey: "EPA-DEMO-12T5", ref: "AUTH-DEMO-1140", dx: { code: "L70.0", label: "Acne vulgaris" }, prior: { name: "Benzoyl peroxide 5% wash", note: "12 weeks of use, in the progress note" },
    order: { name: "Tretinoin 0.05% topical cream", brief: "Tretinoin 0.05% cream", sig: "Apply a thin layer topically to the face at bedtime", qty: "45 g / 90 days", qtyValue: 45, written: "2026-02-18" },
    needs: [
      need("Diagnosis: acne vulgaris", "Active on the problem list (L70.0)", "Active on the problem list (L70.0)", cond("L70.0")),
      need("Step therapy: OTC treatment", "At least 8 weeks of benzoyl peroxide", "12 weeks of benzoyl peroxide", visit("Feb 18", "2026-02-18")),
      need("Medical necessity", "Progress note documents non-cosmetic use", "Active acne on the face and jaw", visit("Feb 18", "2026-02-18")),
    ],
    signed: "Benzoyl peroxide alone did not control the acne",
    steps: [["DRAFT", "2026-02-18T15:10"], ["MISSING_DOCS", "2026-02-18T15:11"], ["READY_TO_SUBMIT", "2026-02-19T09:20"], ["SUBMITTED", "2026-02-19T09:24"], ["PENDING_PAYER", "2026-02-19T09:25"], ["APPROVED", "2026-02-24T13:05"]],
  },
  {
    id: "pa-repatha", patient: "pt-chen", short: "Repatha", accessKey: "EPA-DEMO-57H3", ref: "AUTH-DEMO-2198", dx: { code: "I25.10", label: "Coronary artery disease" }, prior: { name: "Atorvastatin 80 mg Oral Tablet", note: "120 days filled, Jul to Nov 2026" },
    order: { name: "Repatha (evolocumab) 140 mg/mL pen", brief: "Repatha 140 mg/mL", sig: "Inject 140 mg subcutaneously every 2 weeks", qty: "2 pens / 28 days", qtyValue: 2, written: "2026-11-30" },
    needs: [
      need("Diagnosis: coronary artery disease", "Active on the problem list (I25.10)", "Active on the problem list (I25.10)", cond("I25.10")),
      need("Step therapy: statin", "At least 90 days of a high-intensity statin", "Atorvastatin 80 mg, 120 days filled", refills("Fill history, 120 days", "Atorvastatin 80 mg")),
      need("LDL cholesterol above goal", "LDL of 70 mg/dL or more while taking a statin", "LDL 118 mg/dL, taken Nov 10, 2026", lab("Lab result, 118 mg/dL", "LDL cholesterol", { min: 70 })),
    ],
    signed: "LDL is above goal on the highest statin dose",
    denial: "The statin dose and dates were not documented",
    appeal: "The appeal includes the statin refill history, the LDL result and the signed attestation.",
    steps: [["DRAFT", "2026-12-03T09:05"], ["MISSING_DOCS", "2026-12-03T09:06"], ["READY_TO_SUBMIT", "2026-12-04T11:30"], ["SUBMITTED", "2026-12-04T11:34"], ["PENDING_PAYER", "2026-12-04T11:35"]],
  },
  {
    id: "pa-ozempic", patient: "pt-chen", short: "Ozempic", accessKey: "EPA-DEMO-31R2", ref: "AUTH-DEMO-2163", dx: T2D, prior: { ...METFORMIN, note: "120 days filled, Jul to Nov 2026" },
    order: { name: "Ozempic (semaglutide) 1 mg dose pen", brief: "Ozempic 1 mg", sig: "Inject 1 mg subcutaneously once a week", qty: "1 pen / 28 days", qtyValue: 1, written: "2026-11-30" },
    needs: [
      need("Diagnosis: type 2 diabetes", "Active on the problem list (E11.65)", "Active on the problem list (E11.65)", cond("E11.65")),
      need("Step therapy: metformin", "At least 90 days of metformin 1000 mg", "Metformin 1000 mg, 120 days filled", refills("Fill history, 120 days", "Metformin 1000 mg")),
      need("Recent HbA1c", `Collected within the last ${LAB_LIMIT} days`, null, HBA1C),
    ],
    signed: "Inadequate glycemic control on maximum tolerated metformin",
    steps: [["DRAFT", "2026-11-30T14:02"], ["MISSING_DOCS", "2026-11-30T14:03"], ["READY_TO_SUBMIT", "2026-12-01T10:22"], ["SUBMITTED", "2026-12-01T10:25"], ["PENDING_PAYER", "2026-12-01T10:26"], ["APPROVED", "2026-12-03T16:48"]],
  },
  {
    id: "pa-jardiance", patient: "pt-thompson", short: "Jardiance", accessKey: "EPA-DEMO-66J1", ref: "AUTH-DEMO-2211", dx: { code: "E11.9", label: "Type 2 diabetes mellitus without complications" }, prior: { ...METFORMIN, note: "90 days filled, Sep to Nov 2026" },
    order: { name: "Jardiance (empagliflozin) 10 mg tablet", brief: "Jardiance 10 mg", sig: "1 tablet each morning", qty: "30 tablets / 30 days", qtyValue: 30, written: "2026-12-04" },
    needs: [
      need("Diagnosis: type 2 diabetes", "Active on the problem list (E11.9)", "Active on the problem list (E11.9)", cond("E11.9")),
      need("Step therapy: metformin", "At least 90 days of metformin", "Metformin 1000 mg, 90 days filled", refills("Fill history, 90 days", "Metformin 1000 mg")),
      need("Renal function", "eGFR of 30 or more, collected within the last 90 days", "eGFR 74, taken Oct 6, 2026", lab("Lab result, eGFR 74", "eGFR", { min: 30, maxAge: 90 })),
    ],
    signed: "HbA1c is above goal on metformin",
    denial: "The metformin refill dates were not documented",
    appeal: "The appeal includes the metformin refill history, the eGFR and the signed attestation.",
    question: "Why is metformin alone not adequate for this patient?", reasons: ["HbA1c is above goal on metformin", "Documented intolerance"],
    steps: [["DRAFT", "2026-12-04T10:40"], ["MISSING_DOCS", "2026-12-04T10:41"], ["READY_TO_SUBMIT", "2026-12-07T16:02"]],
  },
  {
    id: "pa-symbicort", patient: "pt-ortiz", short: "Symbicort", accessKey: "EPA-DEMO-20S8", ref: "AUTH-DEMO-2185", dx: { code: "J45.40", label: "Moderate persistent asthma, uncomplicated" }, prior: { name: "Fluticasone HFA 44 mcg inhaler", note: "90 days filled, Sep to Nov 2026" },
    order: { name: "Symbicort (budesonide and formoterol) 160/4.5 mcg inhaler", brief: "Symbicort 160/4.5 mcg", sig: "2 puffs twice daily", qty: "1 inhaler / 30 days", qtyValue: 1, written: "2026-11-30" },
    needs: [
      need("Diagnosis: persistent asthma", "Active on the problem list (J45.40)", "Active on the problem list (J45.40)", cond("J45.40")),
      need("Step therapy: inhaled corticosteroid", "At least 60 days of an inhaled corticosteroid", "Fluticasone 44 mcg, 90 days filled", refills("Fill history, 90 days", "Fluticasone HFA 44 mcg")),
      need("Recent peak flow", "Collected within the last 12 months", "Peak flow 380 L/min, taken Nov 30, 2026", lab("Test result, 380 L/min", "Peak flow", { maxAge: 365 })),
    ],
    signed: "Uncontrolled on daily inhaled corticosteroid",
    denial: "Adherence to the inhaled corticosteroid was not documented",
    appeal: "The appeal includes the inhaler refill history, the peak flow and the signed attestation.",
    steps: [["DRAFT", "2026-11-30T16:20"], ["MISSING_DOCS", "2026-11-30T16:21"], ["READY_TO_SUBMIT", "2026-12-01T12:10"], ["SUBMITTED", "2026-12-01T12:14"], ["PENDING_PAYER", "2026-12-01T12:15"], ["DENIED", "2026-12-04T15:32"]],
  },
  {
    id: "pa-nurtec", patient: "pt-nair", short: "Nurtec", accessKey: "EPA-DEMO-73N4", ref: "AUTH-DEMO-2216", dx: { code: "G43.009", label: "Migraine without aura, not intractable" }, prior: { name: "Sumatriptan 50 mg Oral Tablet", note: "Refilled Oct 19, 2026" },
    order: { name: "Nurtec ODT (rimegepant) 75 mg tablet", brief: "Nurtec ODT 75 mg", sig: "Dissolve 1 tablet on the tongue at migraine onset", qty: "8 tablets / 30 days", qtyValue: 8, written: "2026-12-02" },
    trigger: "Payer requires trials of two other acute migraine agents.",
    needs: [
      need("Diagnosis: migraine", "Active on the problem list (G43.009)", "Active on the problem list (G43.009)", cond("G43.009")),
      need("Step therapy: sumatriptan", "On the medication list", "Sumatriptan 50 mg, refilled Oct 19, 2026", refills("Medication list", "Sumatriptan 50 mg")),
      need("Step therapy: second triptan", "Outside records of a rizatriptan trial", null, { type: "med", latest: "rizatriptan" }, { gap: "Rizatriptan trial at an outside clinic. Records requested Dec 7, not received.", fax: "FAX-108" }),
    ],
    question: "Why is sumatriptan alone not adequate for this patient?", reasons: ["Inconsistent response to sumatriptan", "Documented adverse effects"],
    waiting: "Records of the second acute agent are still outstanding.",
    steps: [["DRAFT", "2026-12-07T16:04"], ["MISSING_DOCS", "2026-12-07T16:05"]],
  },
  {
    id: "pa-aimovig", patient: "pt-nair", short: "Aimovig", accessKey: "EPA-DEMO-45A9", ref: "AUTH-DEMO-1874", dx: { code: "G43.009", label: "Migraine without aura, not intractable" }, prior: { name: "Amitriptyline 25 mg Oral Tablet", note: "3 months of use, in the progress note" },
    order: { name: "Aimovig (erenumab) 70 mg/mL autoinjector", brief: "Aimovig 70 mg/mL", sig: "Inject 70 mg subcutaneously once a month", qty: "1 pen / 30 days", qtyValue: 1, written: "2026-08-20" },
    needs: [
      need("Diagnosis: migraine", "Active on the problem list (G43.009)", "Active on the problem list (G43.009)", cond("G43.009")),
      need("Step therapy: oral preventive", "At least 60 days of an oral preventive", "3 months of amitriptyline", visit("Aug 20", "2026-08-20")),
      need("Monthly migraine days", "At least 4 migraine days a month", "Six migraine days a month", visit("Aug 20", "2026-08-20")),
    ],
    signed: "Amitriptyline did not reduce migraine days",
    denial: "Trial of a second oral preventive required",
    appeal: "The appeal includes the amitriptyline history, the migraine days and the signed attestation.",
    steps: [["DRAFT", "2026-08-20T11:15"], ["MISSING_DOCS", "2026-08-20T11:16"], ["READY_TO_SUBMIT", "2026-08-21T09:02"], ["SUBMITTED", "2026-08-21T09:06"], ["PENDING_PAYER", "2026-08-21T09:07"], ["DENIED", "2026-08-26T14:40"]],
  },
  {
    id: "pa-eliquis", patient: "pt-briggs", short: "Eliquis", accessKey: "EPA-DEMO-08E6", ref: "AUTH-DEMO-1022", dx: { code: "I48.91", label: "Unspecified atrial fibrillation" }, prior: null,
    order: { name: "Eliquis (apixaban) 5 mg tablet", brief: "Eliquis 5 mg", sig: "1 tablet twice daily", qty: "60 tablets / 30 days", qtyValue: 60, written: "2026-01-12" },
    needs: [
      need("Diagnosis: atrial fibrillation", "Active on the problem list (I48.91)", "Active on the problem list (I48.91)", cond("I48.91")),
      need("Stroke risk score", "CHA₂DS₂-VASc score in the progress note", "CHA₂DS₂-VASc score 2", visit("Jan 12", "2026-01-12")),
      need("Renal function", "Creatinine in the progress note", "Creatinine 1.0 mg/dL", visit("Jan 12", "2026-01-12")),
    ],
    signed: "Anticoagulation indicated for stroke prevention",
    steps: [["DRAFT", "2026-01-12T10:30"], ["MISSING_DOCS", "2026-01-12T10:31"], ["READY_TO_SUBMIT", "2026-01-12T14:18"], ["SUBMITTED", "2026-01-12T14:22"], ["PENDING_PAYER", "2026-01-12T14:23"], ["APPROVED", "2026-01-14T11:47"]],
  },
  {
    id: "pa-humira", patient: "pt-rossi", short: "Humira", accessKey: "EPA-DEMO-91H7", ref: "AUTH-DEMO-2150", dx: { code: "M06.9", label: "Rheumatoid arthritis, unspecified" }, prior: { name: "Methotrexate 2.5 mg Oral Tablet", note: "120 days filled, Aug to Nov 2026" },
    order: { name: "Humira (adalimumab) 40 mg/0.4 mL pen", brief: "Humira 40 mg/0.4 mL", sig: "Inject 40 mg subcutaneously every 2 weeks", qty: "2 pens / 28 days", qtyValue: 2, written: "2026-11-20" },
    needs: [
      need("Diagnosis: rheumatoid arthritis", "Active on the problem list (M06.9)", "Active on the problem list (M06.9)", cond("M06.9")),
      need("Step therapy: methotrexate", "At least 90 days of methotrexate", "Methotrexate 15 mg weekly, 120 days filled", refills("Fill history, 120 days", "Methotrexate 2.5 mg")),
      need("Negative TB screening", "Collected within the last 12 months", "Negative, taken Nov 17, 2026", lab("Lab result, negative", "TB blood test (IGRA)", { is: "negative", maxAge: 365 })),
    ],
    signed: "Active synovitis on methotrexate",
    denial: "Preferred biosimilar was not tried",
    appeal: "The appeal includes the methotrexate history, the TB screening and the signed attestation.",
    steps: [["DRAFT", "2026-11-20T13:40"], ["MISSING_DOCS", "2026-11-20T13:41"], ["READY_TO_SUBMIT", "2026-11-23T09:15"], ["SUBMITTED", "2026-11-23T09:18"], ["PENDING_PAYER", "2026-11-23T09:19"], ["DENIED", "2026-12-01T10:05"], ["APPEAL", "2026-12-03T14:50"]],
  },
  {
    id: "pa-mri-wrist", patient: "pt-rossi", short: "MRI wrist", accessKey: "EPA-DEMO-58M2", ref: "AUTH-DEMO-2219", term: 90, dx: { code: "M06.9", label: "Rheumatoid arthritis, unspecified" }, prior: null,
    order: { name: "MRI right wrist without contrast", brief: "MRI right wrist without contrast", cpt: "73221", site: "Outpatient Imaging", written: "2026-12-04" },
    needs: [
      need("Diagnosis: rheumatoid arthritis", "Active on the problem list (M06.9)", "Active on the problem list (M06.9)", cond("M06.9")),
      need("X-ray first", "X-ray of the same joint within the last 90 days", "X-ray of the right wrist, taken Dec 1, 2026", lab("X-ray report, Dec 1", "X-ray, right wrist", { maxAge: 90 })),
      need("Conservative treatment", "At least 6 weeks, in the progress note", "Eight weeks of methotrexate and splinting", visit("Dec 4", "2026-12-04")),
    ],
    signed: "Imaging result will change treatment",
    denial: "Conservative treatment was not documented",
    appeal: "The appeal includes the X-ray report, the progress note and the signed attestation.",
    steps: [["DRAFT", "2026-12-04T15:05"], ["MISSING_DOCS", "2026-12-04T15:06"], ["READY_TO_SUBMIT", "2026-12-07T11:20"]],
  },
];

export const REQUESTS = Object.fromEntries(LIST.map((r) => [r.id, r]));

/* Demo approval periods, in days. A real one is on the payer's determination letter. */
export const TERM = { med: 365, service: 90 };

/* A renewal asks whether treatment should go on, not why it started. */
export const renewalQuestion = (name) => ({ question: `Why should ${name} continue?`, reasons: ["Documented benefit on current therapy", "Stopping therapy would put the patient at risk"] });

/* A request started from any medication or order. Its proof comes straight from the patient's records. */
export const newRequest = ({ id, pid, med, n }) => ({
  id, patient: pid, med: med.id, short: med.name.split(" ")[0], accessKey: `EPA-DEMO-N${100 + n}`, ref: `AUTH-DEMO-${3000 + n}`, dx: null, prior: null,
  service: med.type === "service", term: TERM[med.type],
  needs: [
    need("Indication on file", "Active problem linked to the order", null, { type: "condition", of: "med" }, { gap: "Select the active problem this order treats." }),
    need("Active coverage", "Coverage is active today", null, { type: "coverage", latest: "" }, { gap: "No active coverage on file. Add insurance." }),
    need("Encounter within 12 months", "Recent encounter or note", null, { type: "visit", latest: "", maxAge: 365 }, { gap: "No encounter in the last 12 months. Add one." }),
  ],
  question: `Why does this patient need ${med.name}?`, reasons: med.type === "service" ? ["Result will change treatment", "Needed before a planned procedure"] : ["Stable on current therapy", "Formulary alternatives not appropriate"],
  denial: "Prior treatment history is insufficient", appeal: "The appeal includes the diagnosis, the latest progress note and the signed attestation.",
});
