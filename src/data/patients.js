import { CASES } from "./fixtures.js";

/* Synthetic patients who have a chart but no prior authorization. */
const CHARTS = {
  "pt-thompson": {
    name: "Grace Thompson", dob: "1959-03-22", age: 67, sex: "Female", mrn: "MRN-002317", plan: "Meridian Medicare Advantage", allergies: "Penicillin", reason: "High blood pressure, type 2 diabetes",
    conditions: [["I10", "High blood pressure"], ["E11.9", "Type 2 diabetes without complications"]],
    meds: [["Lisinopril 10 mg", "1 tablet once daily", "2026-11-24"], ["Metformin 500 mg", "1 tablet twice daily with food", "2026-11-24"]],
    labs: [["HbA1c", "6.8%", "2026-10-06", false], ["Potassium", "4.4 mmol/L", "2026-10-06", false], ["Creatinine", "0.9 mg/dL", "2026-10-06", false]],
    notes: [["2026-10-13", "Office visit • Dr. Okafor", "Blood pressure 128/76. HbA1c 6.8% on metformin. No changes. Return in 6 months."], ["2026-04-14", "Office visit • Dr. Okafor", "Blood pressure 142/84. Lisinopril started at 10 mg daily."]],
  },
  "pt-ortiz": {
    name: "Samuel Ortiz", dob: "1972-08-05", age: 54, sex: "Male", mrn: "MRN-006640", plan: "Meridian Health PPO", allergies: "None recorded", reason: "Asthma",
    conditions: [["J45.30", "Mild persistent asthma"]],
    meds: [["Fluticasone HFA 44 mcg", "2 puffs twice daily", "2026-11-18"], ["Albuterol HFA 90 mcg", "2 puffs every 4 to 6 hours as needed", "2026-09-02"]],
    labs: [["Peak flow", "480 L/min", "2026-09-02", false]],
    notes: [["2026-09-02", "Office visit • Dr. Okafor", "Using albuterol less than once a week. Inhaler technique reviewed. Continue the daily inhaler."]],
  },
  "pt-nair": {
    name: "Priya Nair", dob: "1990-05-17", age: 36, sex: "Female", mrn: "MRN-007752", plan: "Meridian Health PPO", allergies: "Sulfa antibiotics", reason: "Migraine",
    conditions: [["G43.009", "Migraine without aura"]],
    meds: [["Propranolol 40 mg", "1 tablet twice daily", "2026-11-30"], ["Sumatriptan 50 mg", "1 tablet at the start of a migraine", "2026-10-19"]],
    labs: [["Hemoglobin", "13.1 g/dL", "2026-08-20", false]],
    notes: [["2026-11-30", "Video visit • Dr. Okafor", "Migraines down from 6 to 2 days a month on propranolol. Continue."], ["2026-08-20", "Office visit • Dr. Okafor", "Six migraine days a month. Started propranolol for prevention."]],
  },
  "pt-briggs": {
    name: "Walter Briggs", dob: "1954-01-30", age: 72, sex: "Male", mrn: "MRN-001195", plan: "Meridian Medicare Advantage", allergies: "None recorded", reason: "Atrial fibrillation",
    conditions: [["I48.91", "Atrial fibrillation"], ["E78.5", "High cholesterol"]],
    meds: [["Apixaban 5 mg", "1 tablet twice daily", "2026-11-27"], ["Atorvastatin 20 mg", "1 tablet once daily", "2026-11-27"]],
    labs: [["Creatinine", "1.0 mg/dL", "2026-11-03", false], ["LDL cholesterol", "82 mg/dL", "2026-11-03", false]],
    notes: [["2026-11-05", "Office visit • Dr. Okafor", "Heart rate controlled. No bleeding on apixaban. Kidney function stable."]],
  },
  "pt-lee": {
    name: "Hannah Lee", dob: "1997-02-11", age: 29, sex: "Female", mrn: "MRN-008408", plan: "Meridian Health PPO", allergies: "None recorded", reason: "Underactive thyroid",
    conditions: [["E03.9", "Underactive thyroid"]],
    meds: [["Levothyroxine 75 mcg", "1 tablet each morning, 30 minutes before food", "2026-11-12"]],
    labs: [["TSH", "2.4 mIU/L", "2026-10-28", false]],
    notes: [["2026-10-30", "Office visit • Dr. Okafor", "TSH 2.4, in range. Continue levothyroxine 75 mcg. Repeat in 12 months."]],
  },
};
Object.entries(CHARTS).forEach(([id, p]) => { p.id = id; });

export const PATIENTS = { ...CASES, ...CHARTS };
export const initials = (name) => name.split(" ").map((w) => w[0]).join("");
export const lastVisit = (p) => p.notes[0][0];
