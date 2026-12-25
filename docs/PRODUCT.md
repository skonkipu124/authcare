# Product brief

## Problem

A prior authorization often stalls on one missing document. Staff find the gap by comparing a payer's rules with faxes, claims history and the chart, then chase the clinic by phone or fax. The prescriber is pulled in more than once, often for facts already on file.

## Users

- **Pharmacy or clinic staff** triage incoming documents and assemble the request.
- **Prescribers** review the evidence and attest to the clinical rationale.

## What AuthCare does

The patient list is the main software, and it opens with both side panels closed.

- **Faxes** is the office fax machine, so it is the same whichever patient is open. It holds what came in and what was sent, plus voicemail and email. It is grouped by importance: urgent, needs review, awaiting reply and completed. Faxes that are hard to read wait until a person checks them.
- **Patients** finds a patient, medication or result, and opens a patient to an overview. Everything shown is a record that opens, with its details, its connected records and its changes. Staff can add, edit and remove records, record refills and undo. **View patient history** leads to the full record.
- **Prior authorization** follows the open patient. It works as one flow with Faxes: sending a request opens the sent fax, the reply arrives there, and attaching it returns to the request with the document on the criterion it supports. It opens on the request that needs work, with a tab for each medication that needs approval. It checks the payer's criteria against the evidence, links each match to its source, and offers the next action for each gap. A request can start from any medication. Until a request is sent, it follows the chart: entering a result can complete a requirement, and removing one reopens it. A sent request does not change.

The interface uses the terms clinicians see in medical records software: sig, indication, problems, results, encounters, payer criteria, step therapy and attestation. "None documented" is used for allergies, because "no known allergies" is a clinical statement someone has to make.

The demo shows two integration phases with the same interface: working through an existing clearinghouse by access key (**Clearinghouse**), and calling a payer directly through a FHIR prior authorization API (**Direct to payer**).

## Rules the product keeps

1. AuthCare never makes a clinical decision and never signs for a prescriber.
2. A request cannot be submitted until all criteria are met.
3. The prescriber is asked once, after the administrative evidence is complete.
4. Extractions below 0.80 confidence need staff verification before they count as evidence.
5. A lab must belong to the right patient and be no more than 90 days old.
6. The audit log is append-only.

Rules 1, 2, 4, 5 and 6 are covered by the unit tests, and rule 3 by a browser test.

## Demo case

Maya Alvarez is a synthetic patient with type 2 diabetes, treated with metformin. Her prescriber orders Mounjaro at the 2.5 mg weekly starting dose. The plan rejects the claim because her last HbA1c is 177 days old. Seven more synthetic patients show the other stages: waiting for records, ready to submit, pending payer review, approved, denied and in appeal. Hannah Lee has no medication that needs approval.

| Item | Code |
|---|---|
| Type 2 diabetes with hyperglycemia | ICD-10-CM E11.65 |
| Long term use of oral hypoglycemic drugs | ICD-10-CM Z79.84 |
| Mounjaro 2.5 mg/0.5 mL auto-injector | RxNorm 2601764, NDC 0002-1506-80 |
| Metformin 1000 mg tablet | RxNorm 861004 |
| HbA1c | LOINC 4548-4 |

## Limits

- There is no server, sign-in or sync. Changes stay in the visitor's browser.
- Requests started from a medication use general requirements, not a real payer's rules.
- OCR, faxing, claims and payer responses are simulated.
- The payer's criteria are invented for the demo.
- The FHIR JSON shows the shape of a Da Vinci PAS request. Neither it nor the FHIR R4 export has been validated.
- The FHIR view models a medical-benefit payer. CMS-0062-P proposes NCPDP SCRIPT for pharmacy-benefit drugs. The app labels that rule as proposed, so recheck its status before presenting.
