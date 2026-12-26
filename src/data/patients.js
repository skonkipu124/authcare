/* Synthetic patients as they are at the start. The app turns them into linked records (see lib/records.js).
   A medication with `pa` needs prior authorization (see requests.js), and `for` is the condition it treats.
   `services` are imaging and procedure orders. `fills` lists the dates and days supplied that pharmacies reported. */
const OKAFOR = "Office visit";
const monthly = (...days) => days.map((d) => [d, 30]);

const LIST = [
  {
    id: "pt-alvarez", name: "Maya Alvarez", dob: "1978-04-12", sex: "Female", mrn: "MRN-004821", phone: "(555) 010-2240", allergies: [], reason: "Type 2 diabetes",
    plan: "Meridian Health PPO", bin: "000000", pcn: "DEMO", grp: "MER-2027",
    conditions: [["E11.65", "Type 2 diabetes with hyperglycemia"], ["Z79.84", "Long-term use of oral hypoglycemics"], ["L70.0", "Acne vulgaris"]],
    meds: [
      { pa: "pa-mounjaro", for: "E11.65" },
      { name: "Metformin 1000 mg", for: "E11.65", sig: "1 tablet twice daily with food", qty: "60 tablets / 30 days", fills: monthly("2026-11-13", "2026-10-14", "2026-09-14", "2026-08-15") },
      { pa: "pa-tretinoin", for: "L70.0", fills: [["2026-11-16", 90]] },
    ],
    tests: [["HbA1c", "8.4%", "2026-06-14", true], ["Fasting glucose", "172 mg/dL", "2026-06-14", true], ["eGFR", "88 mL/min/1.73m²", "2026-06-14", false], ["Creatinine", "0.8 mg/dL", "2026-06-14", false]],
    notes: [
      ["2026-12-07", OKAFOR, "Home fasting readings 160–190 mg/dL while taking metformin 1000 mg twice daily. Starting weekly tirzepatide at the 2.5 mg initiation dose for 4 weeks. HbA1c redrawn at an outside lab last week; report has not reached this chart."],
      ["2026-06-14", OKAFOR, "HbA1c 8.4%. Reinforced nutrition plan. Metformin to be titrated to 1000 mg twice daily."],
      ["2026-02-18", OKAFOR, "Active acne on the face and jaw. Twelve weeks of benzoyl peroxide with little change. Starting tretinoin 0.05% cream at bedtime."],
    ],
  },
  {
    id: "pt-chen", name: "Marcus Chen", dob: "1969-09-23", sex: "Male", mrn: "MRN-009134", phone: "(555) 010-2241", allergies: [], reason: "Type 2 diabetes, coronary artery disease",
    plan: "Meridian Health PPO", bin: "000000", pcn: "DEMO", grp: "MER-2027",
    conditions: [["E11.65", "Type 2 diabetes with hyperglycemia"], ["Z79.84", "Long-term use of oral hypoglycemics"], ["I25.10", "Coronary artery disease"]],
    meds: [
      { pa: "pa-repatha", for: "I25.10" },
      { pa: "pa-ozempic", for: "E11.65", fills: [["2026-12-04", 28]] },
      { name: "Metformin 1000 mg", for: "E11.65", sig: "1 tablet twice daily with food", qty: "60 tablets / 30 days", fills: monthly("2026-10-22", "2026-09-22", "2026-08-23", "2026-07-24") },
      { name: "Atorvastatin 80 mg", for: "I25.10", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-10-22", "2026-09-22", "2026-08-23", "2026-07-24") },
    ],
    tests: [["HbA1c", "8.9%", "2026-11-10", true], ["LDL cholesterol", "118 mg/dL", "2026-11-10", true], ["Fasting glucose", "181 mg/dL", "2026-11-10", true], ["eGFR", "79 mL/min/1.73m²", "2026-11-10", false]],
    notes: [["2026-11-30", OKAFOR, "HbA1c 8.9% on maximum tolerated metformin. Weekly GLP-1 ordered. LDL 118 on atorvastatin 80 mg, so adding Repatha. Follow-up in 12 weeks."]],
  },
  {
    id: "pt-thompson", name: "Grace Thompson", dob: "1959-03-22", sex: "Female", mrn: "MRN-002317", phone: "(555) 010-2242", plan: "Meridian Medicare Advantage", grp: "MER-MA-27", allergies: [["Penicillin", "Rash", "Moderate"]], reason: "Type 2 diabetes, hypertension",
    conditions: [["E11.9", "Type 2 diabetes without complications"], ["I10", "Hypertension"]],
    meds: [
      { pa: "pa-jardiance", for: "E11.9" },
      { name: "Metformin 1000 mg", for: "E11.9", sig: "1 tablet twice daily with food", qty: "60 tablets / 30 days", fills: monthly("2026-11-24", "2026-10-25", "2026-09-25") },
      { name: "Lisinopril 10 mg", for: "I10", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-24") },
    ],
    tests: [["HbA1c", "7.6%", "2026-10-06", true], ["eGFR", "74 mL/min/1.73m²", "2026-10-06", false], ["Potassium", "4.4 mmol/L", "2026-10-06", false]],
    notes: [["2026-12-04", OKAFOR, "HbA1c still above goal on metformin. Adding Jardiance 10 mg each morning. Blood pressure 128/76."], ["2026-10-13", OKAFOR, "HbA1c 7.6% on metformin. Reviewed diet and activity. Return in 8 weeks."]],
  },
  {
    id: "pt-ortiz", name: "Samuel Ortiz", dob: "1972-08-05", sex: "Male", mrn: "MRN-006640", phone: "(555) 010-2243", plan: "Meridian Health PPO", grp: "MER-2027", allergies: [], reason: "Asthma",
    conditions: [["J45.40", "Moderate persistent asthma"]],
    meds: [
      { pa: "pa-symbicort", for: "J45.40" },
      { name: "Fluticasone HFA 44 mcg", for: "J45.40", sig: "2 puffs twice daily", qty: "1 inhaler / 30 days", fills: monthly("2026-11-18", "2026-10-19", "2026-09-19") },
      { name: "Albuterol HFA 90 mcg", for: "J45.40", sig: "2 puffs every 4 to 6 hours as needed", qty: "1 inhaler", fills: monthly("2026-11-18") },
    ],
    tests: [["Peak flow", "380 L/min", "2026-11-30", true]],
    notes: [["2026-11-30", OKAFOR, "Using albuterol four times a week despite a daily steroid inhaler. Peak flow 380 L/min. Stepping up to Symbicort."], ["2026-09-02", OKAFOR, "Using albuterol twice a week. Inhaler technique reviewed. Starting a daily steroid inhaler."]],
  },
  {
    id: "pt-nair", name: "Priya Nair", dob: "1990-05-17", sex: "Female", mrn: "MRN-007752", phone: "(555) 010-2244", plan: "Meridian Health PPO", grp: "MER-2027", allergies: [["Sulfonamide antibiotics", "Hives", "Moderate"]], reason: "Migraine",
    conditions: [["G43.009", "Migraine without aura"]],
    meds: [
      { pa: "pa-nurtec", for: "G43.009" },
      { pa: "pa-aimovig", for: "G43.009" },
      { name: "Sumatriptan 50 mg", for: "G43.009", sig: "1 tablet at the start of a migraine", qty: "9 tablets / 30 days", fills: monthly("2026-10-19") },
      { name: "Propranolol 40 mg", for: "G43.009", sig: "1 tablet twice daily", qty: "60 tablets / 30 days", fills: monthly("2026-12-02", "2026-11-02", "2026-10-03", "2026-09-03") },
    ],
    tests: [["Hemoglobin", "13.1 g/dL", "2026-08-20", false]],
    notes: [
      ["2026-12-02", "Telehealth visit", "Still five migraine days a month after three months of propranolol. Sumatriptan helps only half the time. Rizatriptan was tried at an outside clinic. Starting Nurtec as needed."],
      ["2026-09-03", "Telehealth visit", "Payer denied Aimovig and required a second oral preventive. Starting propranolol."],
      ["2026-08-20", OKAFOR, "Six migraine days a month. Three months of amitriptyline did not help. Requesting Aimovig."],
    ],
  },
  {
    id: "pt-rossi", name: "Elena Rossi", dob: "1981-07-19", sex: "Female", mrn: "MRN-005563", phone: "(555) 010-2245", plan: "Meridian Health PPO", grp: "MER-2027", allergies: [], reason: "Rheumatoid arthritis",
    conditions: [["M06.9", "Rheumatoid arthritis"]],
    meds: [
      { pa: "pa-humira", for: "M06.9" },
      { name: "Methotrexate 2.5 mg", for: "M06.9", sig: "6 tablets (15 mg) once a week", qty: "24 tablets / 28 days", fills: monthly("2026-11-09", "2026-10-10", "2026-09-10", "2026-08-11") },
      { name: "Folic acid 1 mg", for: "M06.9", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-09") },
    ],
    services: [{ pa: "pa-mri-wrist", for: "M06.9" }],
    tests: [["X-ray, right wrist", "Soft tissue swelling, no erosions", "2026-12-01", true], ["C-reactive protein", "24 mg/L", "2026-11-17", true], ["TB blood test (IGRA)", "Negative", "2026-11-17", false], ["ALT", "22 U/L", "2026-11-17", false]],
    notes: [["2026-12-04", OKAFOR, "Right wrist pain and swelling for eight weeks despite methotrexate and splinting. X-ray shows no erosions. Ordering MRI to look for early joint damage."], ["2026-11-20", OKAFOR, "Six swollen joints after four months of methotrexate 15 mg weekly. TB screening negative. Requesting Humira."], ["2026-07-28", OKAFOR, "New diagnosis of rheumatoid arthritis. Starting methotrexate with daily folic acid."]],
  },
  {
    id: "pt-briggs", name: "Walter Briggs", dob: "1954-01-30", sex: "Male", mrn: "MRN-001195", phone: "(555) 010-2246", plan: "Meridian Medicare Advantage", grp: "MER-MA-27", allergies: [], reason: "Atrial fibrillation",
    conditions: [["I48.91", "Atrial fibrillation"], ["I10", "Hypertension"], ["E78.5", "Hyperlipidemia"]],
    meds: [
      { pa: "pa-eliquis", for: "I48.91", fills: monthly("2026-11-27") },
      { name: "Metoprolol succinate 50 mg", for: "I48.91", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-27") },
      { name: "Atorvastatin 20 mg", for: "E78.5", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-27") },
    ],
    tests: [["Creatinine", "1.0 mg/dL", "2026-11-03", false], ["LDL cholesterol", "82 mg/dL", "2026-11-03", false]],
    notes: [["2026-11-05", OKAFOR, "Heart rate controlled. No bleeding on Eliquis. Renal function stable."], ["2026-01-12", OKAFOR, "New atrial fibrillation. CHA₂DS₂-VASc score 2. Creatinine 1.0 mg/dL. Starting Eliquis 5 mg twice daily."]],
  },
  {
    id: "pt-lee", name: "Hannah Lee", dob: "1997-02-11", sex: "Female", mrn: "MRN-008408", phone: "(555) 010-2247", plan: "Meridian Health PPO", grp: "MER-2027", allergies: [], reason: "Hypothyroidism",
    conditions: [["E03.9", "Hypothyroidism"]],
    meds: [{ name: "Levothyroxine 75 mcg", for: "E03.9", sig: "1 tablet each morning, 30 minutes before food", qty: "30 tablets / 30 days", fills: monthly("2026-11-12") }],
    tests: [["TSH", "2.4 mIU/L", "2026-10-28", false]],
    notes: [["2026-10-30", OKAFOR, "TSH 2.4, within normal limits. Continue levothyroxine 75 mcg. Repeat in 12 months."]],
  },
  {
    id: "pt-hayes", name: "Robert Hayes", dob: "1984-11-02", sex: "Male", mrn: "MRN-003871", phone: "(555) 010-2248", plan: "Meridian Health PPO", grp: "MER-2027", allergies: [], reason: "Crohn's disease",
    conditions: [["K50.90", "Crohn's disease"]],
    meds: [{ name: "Azathioprine 50 mg", for: "K50.90", sig: "3 tablets once daily", qty: "90 tablets / 30 days", fills: monthly("2026-11-16", "2026-10-17", "2026-09-17", "2026-08-18") }],
    services: [{ pa: "pa-infliximab", for: "K50.90" }, { pa: "pa-ct-abdomen", for: "K50.90" }],
    tests: [["TB blood test (IGRA)", "Negative", "2026-11-24", false], ["C-reactive protein", "38 mg/L", "2026-11-16", true], ["Hemoglobin", "11.9 g/dL", "2026-11-16", true]],
    notes: [
      ["2026-11-27", OKAFOR, "CT shows active inflammation of the terminal ileum. Still symptomatic after three months of azathioprine. TB screening negative. Ordering infliximab infusions.", "Dr. Rao"],
      ["2026-11-17", OKAFOR, "Abdominal pain and weight loss of 4 kg in six weeks. C-reactive protein 38 mg/L. Ordering CT to look for active disease.", "Dr. Rao"],
    ],
  },
  {
    id: "pt-carter", name: "Denise Carter", dob: "1957-06-08", sex: "Female", mrn: "MRN-005019", phone: "(555) 010-2249", plan: "Meridian Medicare Advantage", grp: "MER-MA-27", allergies: [["Codeine", "Nausea", "Mild"]], reason: "Knee osteoarthritis",
    conditions: [["M17.11", "Osteoarthritis of the right knee"], ["I10", "Hypertension"]],
    meds: [
      { name: "Meloxicam 15 mg", for: "M17.11", sig: "1 tablet once daily with food", qty: "30 tablets / 30 days", fills: monthly("2026-11-20", "2026-10-21", "2026-09-21") },
      { name: "Amlodipine 5 mg", for: "I10", sig: "1 tablet once daily", qty: "30 tablets / 30 days", fills: monthly("2026-11-20") },
    ],
    services: [{ pa: "pa-knee", for: "M17.11" }, { pa: "pa-mri-knee", for: "M17.11" }],
    tests: [["X-ray, right knee", "Severe joint space narrowing", "2026-10-06", true], ["Hemoglobin", "13.4 g/dL", "2026-12-03", false]],
    notes: [
      ["2026-12-04", OKAFOR, "Pain limits walking to one block. Twelve weeks of physical therapy (Sep 8 to Dec 1), daily meloxicam and one steroid injection without lasting relief. Discussed total knee replacement.", "Dr. Whitfield"],
      ["2026-10-08", OKAFOR, "Right knee pain and locking. X-ray shows severe narrowing. Ordering MRI to check the meniscus before planning treatment.", "Dr. Whitfield"],
    ],
  },
  {
    id: "pt-brooks", name: "Angela Brooks", dob: "1963-10-14", sex: "Female", mrn: "MRN-006127", phone: "(555) 010-2250", plan: "Meridian Health PPO", grp: "MER-2027", allergies: [], reason: "Breast cancer",
    conditions: [["C50.911", "Breast cancer, right"]],
    meds: [{ name: "Ondansetron 8 mg", for: "C50.911", sig: "1 tablet every 8 hours as needed for nausea", qty: "20 tablets", fills: [["2026-12-04", 7]] }],
    services: [{ pa: "pa-trastuzumab", for: "C50.911" }],
    tests: [["Echocardiogram, LVEF", "62%", "2026-11-30", false], ["HER2 (IHC)", "3+, positive", "2026-11-20", true], ["Hemoglobin", "12.6 g/dL", "2026-12-03", false]],
    notes: [["2026-12-04", OKAFOR, "HER2-positive cancer of the right breast. Echocardiogram shows an ejection fraction of 62%. Starting trastuzumab with chemotherapy. First infusion planned for Dec 11.", "Dr. Santos"]],
  },
];

export const PATIENTS = Object.fromEntries(LIST.map((p) => [p.id, p]));
