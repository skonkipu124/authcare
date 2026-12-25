/* Synthetic patients. A medication with `pa` needs prior authorization (see requests.js).
   `fills` lists refill dates and days supplied. Requested medications have no refills until approved. */
const OKAFOR = "Office visit • Dr. Okafor";
const monthly = (...days) => days.map((d) => [d, 30]);

const LIST = [
  {
    id: "pt-alvarez", name: "Maya Alvarez", dob: "1978-04-12", age: 48, sex: "Female", mrn: "MRN-004821", allergies: "None recorded", reason: "Type 2 diabetes",
    plan: "Meridian Health PPO", bin: "000000", pcn: "DEMO", grp: "MER-2027",
    conditions: [["E11.65", "Type 2 diabetes with high blood sugar"], ["Z79.84", "Long-term use of diabetes tablets"], ["L70.0", "Acne"]],
    meds: [
      { pa: "pa-mounjaro" },
      { name: "Metformin 1000 mg", sig: "1 tablet twice daily with food", qty: "60 tablets / 30 days", fills: monthly("2026-11-13", "2026-10-14", "2026-09-14", "2026-08-15"), note: "120 days filled, Aug to Nov 2026" },
      { pa: "pa-tretinoin", fills: [["2026-11-16", 90]] },
    ],
    lab: { value: "8.4", date: "2026-06-14" },
    labs: [["Fasting glucose", "172 mg/dL", "2026-06-14", true], ["eGFR", "88 mL/min/1.73m²", "2026-06-14", false], ["Creatinine", "0.8 mg/dL", "2026-06-14", false]],
    notes: [
      ["2026-12-07", OKAFOR, "Home fasting readings 160–190 mg/dL while taking metformin 1000 mg twice daily. Starting weekly tirzepatide at the 2.5 mg initiation dose for 4 weeks. HbA1c redrawn at the clinic last week; report has not reached this chart."],
      ["2026-06-14", OKAFOR, "HbA1c 8.4%. Reinforced nutrition plan. Metformin to be titrated to 1000 mg twice daily."],
      ["2026-02-18", OKAFOR, "Active acne on the face and jaw. Twelve weeks of benzoyl peroxide with little change. Starting tretinoin 0.05% cream at bedtime."],
    ],
  },
  {
    id: "pt-chen", name: "Marcus Chen", dob: "1969-09-23", age: 57, sex: "Male", mrn: "MRN-009134", allergies: "None recorded", reason: "Type 2 diabetes, heart disease",
    plan: "Meridian Health PPO", bin: "000000", pcn: "DEMO", grp: "MER-2027",
    conditions: [["E11.65", "Type 2 diabetes with high blood sugar"], ["Z79.84", "Long-term use of diabetes tablets"], ["I25.10", "Coronary artery disease"]],
    meds: [
      { pa: "pa-repatha" },
      { pa: "pa-ozempic", fills: [["2026-12-04", 28]] },
      { name: "Metformin 1000 mg", sig: "1 tablet twice daily with food", qty: "60 tablets / 30 days", fills: monthly("2026-10-22", "2026-09-22", "2026-08-23", "2026-07-24"), note: "120 days filled, Jul to Nov 2026" },
      { name: "Atorvastatin 80 mg", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-10-22", "2026-09-22", "2026-08-23", "2026-07-24"), note: "120 days filled, Jul to Nov 2026" },
    ],
    lab: { value: "8.9", date: "2026-11-10" },
    labs: [["LDL cholesterol", "118 mg/dL", "2026-11-10", true], ["Fasting glucose", "181 mg/dL", "2026-11-10", true], ["eGFR", "79 mL/min/1.73m²", "2026-11-10", false]],
    notes: [["2026-11-30", OKAFOR, "HbA1c 8.9% on maximum tolerated metformin. Weekly GLP-1 ordered. LDL 118 on atorvastatin 80 mg, so adding Repatha. Follow-up in 12 weeks."]],
  },
  {
    id: "pt-thompson", name: "Grace Thompson", dob: "1959-03-22", age: 67, sex: "Female", mrn: "MRN-002317", plan: "Meridian Medicare Advantage", grp: "MER-MA-27", allergies: "Penicillin", reason: "Type 2 diabetes, high blood pressure",
    conditions: [["E11.9", "Type 2 diabetes without complications"], ["I10", "High blood pressure"]],
    meds: [
      { pa: "pa-jardiance" },
      { name: "Metformin 1000 mg", sig: "1 tablet twice daily with food", qty: "60 tablets / 30 days", fills: monthly("2026-11-24", "2026-10-25", "2026-09-25"), note: "90 days filled, Sep to Nov 2026" },
      { name: "Lisinopril 10 mg", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-24") },
    ],
    labs: [["HbA1c", "7.6%", "2026-10-06", true], ["eGFR", "74 mL/min/1.73m²", "2026-10-06", false], ["Potassium", "4.4 mmol/L", "2026-10-06", false]],
    notes: [["2026-12-04", OKAFOR, "HbA1c still above goal on metformin. Adding Jardiance 10 mg each morning. Blood pressure 128/76."], ["2026-10-13", OKAFOR, "HbA1c 7.6% on metformin. Reviewed diet and activity. Return in 8 weeks."]],
  },
  {
    id: "pt-ortiz", name: "Samuel Ortiz", dob: "1972-08-05", age: 54, sex: "Male", mrn: "MRN-006640", plan: "Meridian Health PPO", grp: "MER-2027", allergies: "None recorded", reason: "Asthma",
    conditions: [["J45.40", "Moderate persistent asthma"]],
    meds: [
      { pa: "pa-symbicort" },
      { name: "Fluticasone HFA 44 mcg", sig: "2 puffs twice daily", qty: "1 inhaler / 30 days", fills: monthly("2026-11-18", "2026-10-19", "2026-09-19"), note: "90 days filled, Sep to Nov 2026" },
      { name: "Albuterol HFA 90 mcg", sig: "2 puffs every 4 to 6 hours as needed", qty: "1 inhaler", fills: monthly("2026-11-18") },
    ],
    labs: [["Peak flow", "380 L/min", "2026-11-30", true]],
    notes: [["2026-11-30", OKAFOR, "Using albuterol four times a week despite a daily steroid inhaler. Peak flow 380 L/min. Stepping up to Symbicort."], ["2026-09-02", OKAFOR, "Using albuterol twice a week. Inhaler technique reviewed. Starting a daily steroid inhaler."]],
  },
  {
    id: "pt-nair", name: "Priya Nair", dob: "1990-05-17", age: 36, sex: "Female", mrn: "MRN-007752", plan: "Meridian Health PPO", grp: "MER-2027", allergies: "Sulfa antibiotics", reason: "Migraine",
    conditions: [["G43.009", "Migraine without aura"]],
    meds: [
      { pa: "pa-nurtec" },
      { pa: "pa-aimovig" },
      { name: "Sumatriptan 50 mg", sig: "1 tablet at the start of a migraine", qty: "9 tablets / 30 days", fills: monthly("2026-10-19") },
      { name: "Propranolol 40 mg", sig: "1 tablet twice daily", qty: "60 tablets / 30 days", fills: monthly("2026-11-30", "2026-10-31", "2026-10-01") },
    ],
    labs: [["Hemoglobin", "13.1 g/dL", "2026-08-20", false]],
    notes: [
      ["2026-12-02", "Video visit • Dr. Okafor", "Down from 6 to 3 migraine days a month on propranolol. Sumatriptan helps only half the time. Rizatriptan was tried at an earlier clinic. Starting Nurtec as needed."],
      ["2026-09-03", "Video visit • Dr. Okafor", "The insurer denied Aimovig and asked for a second preventive tablet. Starting propranolol."],
      ["2026-08-20", OKAFOR, "Six migraine days a month. Three months of amitriptyline did not help. Requesting Aimovig."],
    ],
  },
  {
    id: "pt-rossi", name: "Elena Rossi", dob: "1981-07-19", age: 45, sex: "Female", mrn: "MRN-005563", plan: "Meridian Health PPO", grp: "MER-2027", allergies: "None recorded", reason: "Rheumatoid arthritis",
    conditions: [["M06.9", "Rheumatoid arthritis"]],
    meds: [
      { pa: "pa-humira" },
      { name: "Methotrexate 2.5 mg", sig: "6 tablets (15 mg) once a week", qty: "24 tablets / 28 days", fills: monthly("2026-11-09", "2026-10-10", "2026-09-10", "2026-08-11"), note: "120 days filled, Aug to Nov 2026" },
      { name: "Folic acid 1 mg", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-09") },
    ],
    labs: [["C-reactive protein", "24 mg/L", "2026-11-17", true], ["Tuberculosis blood test", "Negative", "2026-11-17", false], ["ALT", "22 U/L", "2026-11-17", false]],
    notes: [["2026-11-20", OKAFOR, "Six swollen joints after four months of methotrexate 15 mg weekly. Tuberculosis test negative. Requesting Humira."], ["2026-07-28", OKAFOR, "New diagnosis of rheumatoid arthritis. Starting methotrexate with daily folic acid."]],
  },
  {
    id: "pt-briggs", name: "Walter Briggs", dob: "1954-01-30", age: 72, sex: "Male", mrn: "MRN-001195", plan: "Meridian Medicare Advantage", grp: "MER-MA-27", allergies: "None recorded", reason: "Atrial fibrillation",
    conditions: [["I48.91", "Atrial fibrillation"], ["I10", "High blood pressure"], ["E78.5", "High cholesterol"]],
    meds: [
      { pa: "pa-eliquis", fills: monthly("2026-11-27") },
      { name: "Metoprolol succinate 50 mg", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-27") },
      { name: "Atorvastatin 20 mg", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-27") },
    ],
    labs: [["Creatinine", "1.0 mg/dL", "2026-11-03", false], ["LDL cholesterol", "82 mg/dL", "2026-11-03", false]],
    notes: [["2026-11-05", OKAFOR, "Heart rate controlled. No bleeding on Eliquis. Kidney function stable."], ["2026-01-12", OKAFOR, "New atrial fibrillation. Stroke risk score of 2. Creatinine 1.0 mg/dL. Starting Eliquis 5 mg twice daily."]],
  },
  {
    id: "pt-lee", name: "Hannah Lee", dob: "1997-02-11", age: 29, sex: "Female", mrn: "MRN-008408", plan: "Meridian Health PPO", grp: "MER-2027", allergies: "None recorded", reason: "Underactive thyroid",
    conditions: [["E03.9", "Underactive thyroid"]],
    meds: [{ name: "Levothyroxine 75 mcg", sig: "1 tablet each morning, 30 minutes before food", qty: "30 tablets / 30 days", fills: monthly("2026-11-12") }],
    labs: [["TSH", "2.4 mIU/L", "2026-10-28", false]],
    notes: [["2026-10-30", OKAFOR, "TSH 2.4, in range. Continue levothyroxine 75 mcg. Repeat in 12 months."]],
  },
];

export const PATIENTS = Object.fromEntries(LIST.map((p) => [p.id, p]));
export const initials = (name) => name.split(" ").map((w) => w[0]).join("");
