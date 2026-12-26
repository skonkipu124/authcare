# Product brief

## Problem

A prior authorization often stalls on one missing document. Staff find the gap by comparing a payer's rules with faxes, claims history and the chart, then chase outside offices by phone or fax. The provider is pulled in more than once, often for facts already on file.

## Users

- **Prior authorization specialists** at a hospital are the main users. They work across many patients: gathering evidence, submitting, answering payers, appealing and renewing.
- **Ordering providers** review the evidence and attest to the clinical rationale. They have their own view, with only what is waiting for their signature.

Published job descriptions shaped the scope: collecting clinical documentation, expedited reviews, peer-to-peer reviews, appeals, telling patients about status, and covering imaging and procedures as well as medications ([Cook County Health](https://cookcountyhealth.org/wp-content/uploads/9983-PriorAuthorizationSpecialist-Finance-RevenueCycle-1.12.2024-public.pdf), [UW Health](https://www.uwhealth.org/files-directory/position-descriptions/billing-insurance-medical.coding/clinical.authorization.spec.440033.pdf), [CMICH](https://careers-cmich.icims.com/jobs/1632/medication-prior-authorization-specialist/job)).

## What AuthCare does

A demo sign-in page comes first. Its details are filled in and locked, so nobody types a real password, and it is not real access control. Signing in opens two doors that settle as the Faxes and Prior authorization strips.

The patient list is the main software, and it opens with both side panels closed.

- **Faxes** is the team's fax machine, so it is the same whichever patient is open. It holds what came in and what was sent, plus voicemail and email. It is grouped by importance: urgent, needs review, awaiting reply and completed. Faxes that are hard to read wait until a person checks them.
- **Patients** finds a patient, medication or result, and opens a patient to an overview. Everything shown is a record that opens, with its details, its connected records and its changes. Staff can add, edit and remove records, send refills to the pharmacy and undo. **View patient history** leads to the full record.
- **Prior authorization** follows the open patient. It works as one flow with Faxes: sending a request opens the sent fax, the reply arrives there beside the criterion it answers, while the patient list shrinks to names, and attaching it returns to the request with the document on the criterion it supports. It opens on the request that needs work, with a tab for each medication or imaging order that needs approval. It checks the payer's criteria against the evidence, links each match to its source, and offers the next action for each gap. A request can start from any medication. Until a request is sent, it follows the chart: entering a result can complete a requirement, and removing one reopens it. A sent request does not change.

**What to work on next.** Each patient row shows the next step on the request that matters most, with a color bar for its level: urgent (red), ready to submit (blue), needs work (orange), waiting (gray) or complete (green). The filters use the same levels and colors, so they explain the bars. Words always repeat what a color says. Urgent is kept for a payer waiting on an answer today. With no patient open, the Prior authorization panel is a worklist of every request in order of priority, each with what it needs.

Patients are listed most urgent first. The order holds still while a patient is open, so a row does not move under the pointer. Within a level, surgery, an infusion or a scan planned in the next two weeks comes first. A row also shows the owner, the planned date and whether the patient has another open request, and the lists can be narrowed to one owner.

**Signing.** The specialist cannot sign. They send a finished request to the ordering provider, who opens it in the **Provider view**, opens the source behind each criterion (the record, progress note or fax), chooses the rationale and signs, or returns it with a reason. In the demo, one person can switch between the two views.

**Follow-up.** Every request has an owner and, once sent, an expected decision date. When the date passes, the next step becomes a call to the payer, and logging the call sets a new date. Medicare drug plans have [72 hours, or 24 if expedited](https://www.cms.gov/medicare/appeals-grievances/prescription-drug/coverage-determinations), and 7 days for an appeal. The other dates are demo values: 7 days, 3 if expedited, and 30 for an appeal. When surgery is close and the provider has not signed since an earlier day, the next step is a reminder.

**After a decision.** The payer's letter is filed to the request. An approval shows its number and dates, and is closed by notifying the pharmacy (or releasing an imaging order to scheduling) and the patient. Medication approvals ending within 60 days ask for a renewal. A denial names the criterion the payer did not accept, which no longer counts as met, and shows the appeal deadline. When the payer asks for something new, such as a second preventive drug, that is added as a fifth criterion. It leads to a peer-to-peer review or an appeal: choose the records to enclose, edit the drafted letter (the records it cites are already selected, and leaving one out shows a warning), have the provider sign it and send it. If the appeal fails, the patient is told about external review. Deadlines use 180 days ([healthcare.gov](https://www.healthcare.gov/appeal-insurance-company-decision/internal-appeals)), or 65 for a Medicare drug plan ([CMS](https://cms.gov/medicare/appeals-grievances/prescription-drug/redetermination-part-d-plan-sponsor)). Approval lengths (365 days for medications, 90 for imaging) and the 60-day reminder are demo values; the payer's letter sets the real ones.

The interface uses the terms clinicians see in medical records software: sig, indication, problems, results, encounters, payer criteria, step therapy and attestation. "None documented" is used for allergies, because "no known allergies" is a clinical statement someone has to make.

The demo shows two integration phases with the same interface: working through an existing electronic prior authorization portal by request key (**ePA portal**), and calling a payer directly through a FHIR prior authorization API (**Direct to payer**). Imaging and procedures start on **Direct to payer**, because the federal rule on prior authorization APIs (CMS-0057-F) covers them and leaves out drugs.

## Rules the product keeps

1. AuthCare never makes a clinical decision and never signs for a provider.
2. A request cannot be submitted until all criteria are met.
3. The provider is asked once, after the administrative evidence is complete.
4. Extractions below 0.80 confidence need staff verification before they count as evidence.
5. A lab must belong to the right patient and be no more than 90 days old.
6. The audit log is append-only.

Rules 1, 2, 4, 5 and 6 are covered by the unit tests, and rule 3 by a browser test.

## Demo case

Maya Alvarez is a synthetic patient with type 2 diabetes, treated with metformin. Her provider orders Mounjaro at the 2.5 mg weekly starting dose. The plan requires prior authorization, and it stalls because her last HbA1c is 177 days old. Nine more synthetic patients show the other stages: waiting for records, waiting for a signature, ready to submit, pending payer review, overdue, approved, denied and in appeal. They cover imaging (MRI and CT), an infusion and a knee replacement as well as medications. Hannah Lee has no medication that needs approval.

| Item | Code |
|---|---|
| Type 2 diabetes with hyperglycemia | ICD-10-CM E11.65 |
| Long term use of oral hypoglycemic drugs | ICD-10-CM Z79.84 |
| Mounjaro 2.5 mg/0.5 mL auto-injector | RxNorm 2601764, NDC 0002-1506-80 |
| Metformin 1000 mg tablet | RxNorm 861004 |
| HbA1c | LOINC 4548-4 |

## Limits

- Expected decision dates are demo values. The payer and the plan set the real ones.
- There is no server, sign-in or sync. Changes stay in the visitor's browser and are cleared an hour after the last change.
- Requests started from a medication use general requirements, not a real payer's rules.
- OCR, faxing, claims and payer responses are simulated.
- The payer's criteria are invented for the demo.
- The FHIR JSON shows the shape of a Da Vinci PAS request. Neither it nor the FHIR R4 export has been validated.
- The FHIR view models a medical-benefit payer. CMS-0062-P proposes NCPDP SCRIPT for pharmacy-benefit drugs. The app labels that rule as proposed, so recheck its status before presenting.
