# Product brief

## Problem

A prior authorization often stalls on one missing document. Staff find the gap by comparing a payer's rules with faxes, claims history and the chart, then chase the clinic by phone or fax. The prescriber is pulled in more than once, often for facts already on file.

## Users

- **Pharmacy or clinic staff** triage incoming documents and assemble the request.
- **Prescribers** review the evidence and attest to the clinical rationale.

## What AuthCare does

The patient record is the main software. Two side panels open and close around it.

- **Faxes** holds what came in and what was sent, plus voicemail and email. It is grouped by importance: urgent, to do, waiting for a reply and done. Faxes that are hard to read wait until a person checks them.
- **Patients** finds a patient by name, condition or record number, and shows their history, tests, medications, conditions and notes.
- **Prior authorization** checks the payer's criteria against the evidence, links each match to its source, and offers the next action for each gap.

The interface uses plain words, such as "insurer" and "what the insurer needs". Codes stay in the data and in this brief.

The demo shows two integration phases with the same interface: working through an existing clearinghouse by access key (**Clearinghouse**), and calling a payer directly through a FHIR prior authorization API (**Direct to insurer**).

## Rules the product keeps

1. AuthCare never makes a clinical decision and never signs for a prescriber.
2. A request cannot be submitted until all criteria are met.
3. The prescriber is asked once, after the administrative evidence is complete.
4. Extractions below 0.80 confidence need staff verification before they count as evidence.
5. A lab must belong to the right patient and be no more than 90 days old.
6. The audit log is append-only.

Rules 1, 2, 4, 5 and 6 are covered by the unit tests, and rule 3 by a browser test.

## Demo case

Maya Alvarez is a synthetic patient with type 2 diabetes, treated with metformin. Her prescriber orders Mounjaro at the 2.5 mg weekly starting dose. The plan rejects the claim because her last HbA1c is 177 days old. A second case, Marcus Chen, is already approved. Five more synthetic patients have a chart and no prior authorization.

| Item | Code |
|---|---|
| Type 2 diabetes with hyperglycemia | ICD-10-CM E11.65 |
| Long term use of oral hypoglycemic drugs | ICD-10-CM Z79.84 |
| Mounjaro 2.5 mg/0.5 mL auto-injector | RxNorm 2601764, NDC 0002-1506-80 |
| Metformin 1000 mg tablet | RxNorm 861004 |
| HbA1c | LOINC 4548-4 |

## Limits

- OCR, faxing, claims and payer responses are simulated.
- The payer's criteria are invented for the demo.
- The FHIR JSON shows the shape of a Da Vinci PAS request. It has not been validated against the implementation guide.
- The FHIR view models a medical-benefit payer. CMS-0062-P proposes NCPDP SCRIPT for pharmacy-benefit drugs. The app labels that rule as proposed, so recheck its status before presenting.
