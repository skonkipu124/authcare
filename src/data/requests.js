import { LAB_LIMIT } from "./fixtures.js";

/* Synthetic prior authorizations. Each belongs to one patient and one of that patient's medications or orders.
   `needs` lists the three requirements staff can prove; the provider's signature is always the fourth.
   `rejects` is the requirement a denial points to. When the payer asks for something new instead, `adds` is that extra requirement.
   `argue` is the body of an appeal letter, and `cites` ties words in it to the chart records that back them, so they are enclosed. `toSign` is when it went to the provider.
   `owner` is a place in STAFF. `steps` is what has already happened. The current state is the last step. */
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
    rejects: "c2", argue: "The pharmacy record shows 120 days of metformin 1000 mg twice daily, filled from August to November 2026. HbA1c stayed above goal on that dose.", cites: [["HbA1c", HBA1C]],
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
    rejects: "c2", argue: "The pharmacy record shows 120 days of atorvastatin 80 mg, a high-intensity dose, filled from July to October 2026. LDL cholesterol was still 118 mg/dL on Nov 10, 2026.", cites: [["LDL cholesterol", { type: "test", key: "LDL cholesterol" }]],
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
    rejects: "c2", argue: "The pharmacy record shows 90 days of metformin 1000 mg, filled on Sep 25, Oct 25 and Nov 24, 2026. HbA1c was still 7.6% on Oct 6, 2026.", cites: [["HbA1c", HBA1C]],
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
    rejects: "c2", argue: "The pharmacy record shows 90 days of fluticasone, filled on Sep 19, Oct 19 and Nov 18, 2026. On that treatment the patient still needed albuterol four times a week, and peak flow was 380 L/min on Nov 30, 2026.", cites: [["peak flow", { type: "test", key: "Peak flow" }], ["albuterol", { type: "visit", key: "2026-11-30" }]],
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
    denial: "The outside trial of a second triptan was not documented", rejects: "c3",
    argue: "The outside clinic's records of the rizatriptan trial are enclosed. Sumatriptan helps only half the time, as documented on Dec 2, 2026.", cites: [["Sumatriptan helps", { type: "visit", key: "2026-12-02" }]],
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
    adds: need("Step therapy: second preventive", "At least 60 days of a second oral preventive", "Propranolol 40 mg, 120 days filled, Sep to Dec 2026", refills("Fill history, 120 days", "Propranolol 40 mg")),
    argue: "The patient has now tried two oral preventives. Three months of amitriptyline did not help, as documented on Aug 20, 2026. After the denial, propranolol was filled from Sep 3 to Dec 2, 2026, and the patient still had five migraine days a month on Dec 2, 2026.",
    cites: [["amitriptyline", { type: "visit", key: "2026-08-20" }], ["five migraine days", { type: "visit", key: "2026-12-02" }]],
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
    denial: "The methotrexate dose and length of treatment were not documented",
    rejects: "c2", argue: "The pharmacy record shows 120 days of methotrexate, filled from Aug 11 to Nov 9, 2026, at 15 mg weekly. The patient still had six swollen joints on Nov 20, 2026.", cites: [["six swollen joints", { type: "visit", key: "2026-11-20" }]],
    steps: [["DRAFT", "2026-11-20T13:40"], ["MISSING_DOCS", "2026-11-20T13:41"], ["READY_TO_SUBMIT", "2026-11-23T09:15"], ["SUBMITTED", "2026-11-23T09:18"], ["PENDING_PAYER", "2026-11-23T09:19"], ["DENIED", "2026-12-01T10:05"], ["APPEAL", "2026-12-03T14:50"]],
  },
  {
    id: "pa-mri-wrist", patient: "pt-rossi", short: "MRI wrist", accessKey: "EPA-DEMO-58M2", ref: "AUTH-DEMO-2219", term: 90, dx: { code: "M06.9", label: "Rheumatoid arthritis, unspecified" }, prior: null,
    order: { name: "MRI right wrist without contrast", brief: "MRI right wrist without contrast", cpt: "73221", site: "Outpatient Imaging", planned: "2026-12-16", written: "2026-12-04" },
    needs: [
      need("Diagnosis: rheumatoid arthritis", "Active on the problem list (M06.9)", "Active on the problem list (M06.9)", cond("M06.9")),
      need("X-ray first", "X-ray of the same joint within the last 90 days", "X-ray of the right wrist, taken Dec 1, 2026", lab("X-ray report, Dec 1", "X-ray, right wrist", { maxAge: 90 })),
      need("Conservative treatment", "At least 6 weeks, in the progress note", "Eight weeks of methotrexate and splinting", visit("Dec 4", "2026-12-04")),
    ],
    signed: "Imaging result will change treatment",
    denial: "Conservative treatment was not documented",
    rejects: "c3", argue: "The progress note of Dec 4, 2026 documents eight weeks of methotrexate and splinting without relief. The X-ray of Dec 1, 2026 shows no erosions, so MRI is needed to look for early joint damage.", cites: [["X-ray", { type: "test", key: "X-ray, right wrist" }]],
    steps: [["DRAFT", "2026-12-04T15:05"], ["MISSING_DOCS", "2026-12-04T15:06"], ["READY_TO_SUBMIT", "2026-12-07T11:20"]],
  },
  {
    id: "pa-infliximab", patient: "pt-hayes", provider: "rao", owner: 1, short: "Infliximab", accessKey: "EPA-DEMO-27F6", ref: "AUTH-DEMO-2191", term: 365, dx: { code: "K50.90", label: "Crohn's disease, unspecified, without complications" }, prior: { name: "Azathioprine 50 mg Oral Tablet", note: "120 days filled, Aug to Nov 2026" },
    order: { name: "Infliximab infusion, 5 mg/kg", brief: "Infliximab infusion", cpt: "J1745", site: "Infusion Center", planned: "2026-12-14", written: "2026-11-27" },
    needs: [
      need("Diagnosis: Crohn's disease", "Active on the problem list (K50.90)", "Active on the problem list (K50.90)", cond("K50.90")),
      need("Step therapy: azathioprine", "At least 90 days of conventional treatment", "Azathioprine 150 mg daily, 120 days filled", refills("Fill history, 120 days", "Azathioprine 50 mg")),
      need("Negative TB screening", "Collected within the last 12 months", "Negative, taken Nov 24, 2026", lab("Lab result, negative", "TB blood test (IGRA)", { is: "negative", maxAge: 365 })),
    ],
    signed: "Active disease on conventional treatment",
    denial: "Three months of conventional treatment was not documented",
    rejects: "c2", argue: "The pharmacy record shows 120 days of azathioprine, filled from August to November 2026. CT in November 2026 still showed active inflammation of the terminal ileum.", cites: [["CT in November", { type: "visit", key: "2026-11-27" }]],
    steps: [["DRAFT", "2026-11-27T14:20"], ["MISSING_DOCS", "2026-11-27T14:21"], ["READY_TO_SUBMIT", "2026-11-30T09:10"], ["SUBMITTED", "2026-11-30T09:40"], ["PENDING_PAYER", "2026-11-30T09:41"]],
  },
  {
    id: "pa-ct-abdomen", patient: "pt-hayes", provider: "rao", owner: 1, short: "CT abdomen", accessKey: "EPA-DEMO-39C8", ref: "AUTH-DEMO-2134", dx: { code: "K50.90", label: "Crohn's disease, unspecified, without complications" }, prior: null,
    order: { name: "CT abdomen and pelvis with contrast", brief: "CT abdomen and pelvis with contrast", cpt: "74177", site: "Outpatient Imaging", planned: "2026-11-20", written: "2026-11-17" },
    needs: [
      need("Diagnosis: Crohn's disease", "Active on the problem list (K50.90)", "Active on the problem list (K50.90)", cond("K50.90")),
      need("Sign of active disease", "Raised inflammatory marker within the last 90 days", "C-reactive protein 38 mg/L, taken Nov 16, 2026", lab("Lab result, 38 mg/L", "C-reactive protein", { min: 10, maxAge: 90 })),
      need("Clinical indication", "Reason for imaging in the progress note", "Abdominal pain and weight loss", visit("Nov 17", "2026-11-17")),
    ],
    signed: "Imaging result will change treatment",
    steps: [["DRAFT", "2026-11-17T11:05"], ["MISSING_DOCS", "2026-11-17T11:06"], ["READY_TO_SUBMIT", "2026-11-17T13:30"], ["SUBMITTED", "2026-11-17T13:42"], ["PENDING_PAYER", "2026-11-17T13:43"], ["APPROVED", "2026-11-19T10:15"]],
  },
  {
    id: "pa-knee", patient: "pt-carter", provider: "whitfield", owner: 2, short: "Knee replacement", accessKey: "EPA-DEMO-64K1", ref: "AUTH-DEMO-2222", dx: { code: "M17.11", label: "Unilateral primary osteoarthritis, right knee" }, prior: null,
    order: { name: "Total knee replacement, right", brief: "Total knee replacement, right", cpt: "27447", site: "Main Operating Room", planned: "2026-12-18", written: "2026-12-04" },
    needs: [
      need("Diagnosis: knee osteoarthritis", "Active on the problem list (M17.11)", "Active on the problem list (M17.11)", cond("M17.11")),
      need("X-ray of the knee", "Joint damage on an X-ray within the last 12 months", "Severe joint space narrowing, Oct 6, 2026", lab("X-ray report, Oct 6", "X-ray, right knee", { maxAge: 365 })),
      need("Conservative treatment", "At least 12 weeks, in the progress note", "Twelve weeks of physical therapy, meloxicam and an injection", visit("Dec 4", "2026-12-04")),
    ],
    question: "Why is surgery needed now?", reasons: ["Pain limits daily activity after conservative treatment", "Joint damage is progressing on imaging"],
    denial: "Physical therapy dates were not documented",
    rejects: "c3", argue: "The progress note of Dec 4, 2026 documents twelve weeks of physical therapy, from Sep 8 to Dec 1, 2026, along with daily meloxicam and a steroid injection. Pain still limits walking to one block.",
    toSign: "2026-12-07T15:20",
    steps: [["DRAFT", "2026-12-04T14:10"], ["MISSING_DOCS", "2026-12-04T14:11"]],
  },
  {
    id: "pa-mri-knee", patient: "pt-carter", provider: "whitfield", owner: 2, short: "MRI knee", accessKey: "EPA-DEMO-48M7", ref: "AUTH-DEMO-2041", dx: { code: "M17.11", label: "Unilateral primary osteoarthritis, right knee" }, prior: null,
    order: { name: "MRI right knee without contrast", brief: "MRI right knee without contrast", cpt: "73721", site: "Outpatient Imaging", planned: "2026-10-15", written: "2026-10-08" },
    needs: [
      need("Diagnosis: knee osteoarthritis", "Active on the problem list (M17.11)", "Active on the problem list (M17.11)", cond("M17.11")),
      need("X-ray first", "X-ray of the same joint within the last 90 days", "X-ray of the right knee, taken Oct 6, 2026", lab("X-ray report, Oct 6", "X-ray, right knee", { maxAge: 90 })),
      need("Clinical indication", "Reason for imaging in the progress note", "Pain and locking", visit("Oct 8", "2026-10-08")),
    ],
    signed: "Imaging result will change treatment",
    steps: [["DRAFT", "2026-10-08T16:02"], ["MISSING_DOCS", "2026-10-08T16:03"], ["READY_TO_SUBMIT", "2026-10-09T09:15"], ["SUBMITTED", "2026-10-09T09:20"], ["PENDING_PAYER", "2026-10-09T09:21"], ["APPROVED", "2026-10-13T14:32"]],
  },
  {
    id: "pa-trastuzumab", patient: "pt-brooks", provider: "santos", priority: "expedited", short: "Trastuzumab", accessKey: "EPA-DEMO-82B4", ref: "AUTH-DEMO-2225", term: 365, dx: { code: "C50.911", label: "Malignant neoplasm of unspecified site of right female breast" }, prior: null,
    order: { name: "Trastuzumab infusion", brief: "Trastuzumab infusion", cpt: "J9355", site: "Infusion Center", planned: "2026-12-11", written: "2026-12-04" },
    needs: [
      need("Diagnosis: breast cancer", "Active on the problem list (C50.911)", "Active on the problem list (C50.911)", cond("C50.911")),
      need("HER2-positive result", "Positive HER2 test on file", "HER2 3+, positive, Nov 20, 2026", lab("Pathology result, HER2 3+", "HER2 (IHC)", { is: "positive" })),
      need("Heart function", "Ejection fraction of 50% or more within the last 90 days", "Ejection fraction 62%, Nov 30, 2026", lab("Echocardiogram, 62%", "Echocardiogram, LVEF", { min: 50, maxAge: 90 })),
    ],
    signed: "HER2-positive disease, treatment indicated",
    denial: "The echocardiogram report was not received",
    rejects: "c3", argue: "The echocardiogram of Nov 30, 2026 is enclosed. It shows an ejection fraction of 62%, above the plan's limit of 50%.",
    steps: [["DRAFT", "2026-12-04T15:30"], ["MISSING_DOCS", "2026-12-04T15:31"], ["READY_TO_SUBMIT", "2026-12-07T11:45"], ["SUBMITTED", "2026-12-07T14:05"], ["PENDING_PAYER", "2026-12-07T14:06"]],
  },
];

export const REQUESTS = Object.fromEntries(LIST.map((r) => [r.id, r]));

/* Demo approval periods, in days. A real one is on the payer's determination letter. */
export const TERM = { med: 365, service: 90 };

/* A renewal asks whether treatment should go on, not why it started. */
export const renewalQuestion = (name) => ({
  question: `Why should ${name} continue?`, reasons: ["Documented benefit on current therapy", "Stopping therapy would put the patient at risk"],
  denial: "Response to treatment was not documented", rejects: null, adds: need("Response to treatment", "Documented in a progress note", null, { type: "visit", latest: "" }),
  argue: "The most recent progress note is enclosed. It documents how the patient is doing on treatment.", cites: [],
});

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
  denial: "The progress note from the last 12 months was not received", rejects: "c3",
  argue: "The most recent progress note is enclosed. This request is based on that encounter.",
});
