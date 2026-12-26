# Changelog

## 2.2.0

- A second urgent case: Angela Brooks, whose payer needs her echocardiogram today, before a planned infusion.
- Urgent requests are listed by the payer's deadline, soonest first.
- The demo starts over an hour after the last change, so a returning visitor finds every scenario open again.

## 2.1.0

- Denials point to the requirement the reason is about. When the payer asks for something new, it is added as its own criterion.
- Appeal letters answer the denial reason. The records they cite are already selected, and leaving one out shows a warning.
- Orders have a planned date. It shows in the lists, moves close surgery, infusions and scans up, and asks for a reminder when a signature is late.
- Medicare drug plan decisions are expected in 72 hours, or 24 if expedited.
- While a fax is compared with a criterion, the patient list shrinks to names, the fax scrolls to the result and there is one Attach button.
- Lists show who owns each request and can be narrowed to one owner.
- Providers can open the record, note or fax behind each criterion before they sign.
- Fixed a crash when a renewal, or Priya Nair's Nurtec request, was denied.

## 2.0.0

- A denial shows which criterion the payer did not accept, and that criterion no longer counts as met.
- Appeals have a workspace: choose records to enclose, add new ones, edit the drafted letter, have the provider sign it and send it.
- Providers sign in their own view. Specialists send requests there and cannot sign. A provider can return a request with a reason.
- Patients are sorted by urgency, and a row says when there is another open request.
- A fax reply opens beside the criterion it answers, with both panels open.
- Two new patients and four new requests: an infusion, a knee replacement, a CT and an MRI. Imaging and procedures start on **Direct to payer**.
- Every request has an owner, an expected decision date and a call log. Late decisions ask for a call.
- Text is larger: 14 px for body text and 13 px for details.
- Demo changes saved by earlier versions are cleared.

## 1.9.0

- Every patient row and prior authorization has a color bar: red for urgent, blue for ready to submit, orange for needs work, gray for waiting and green for complete. The status beside it uses the same color.
- The patient filters are now these five levels, so they also explain the colors. The worklist is grouped the same way.
- Fax groups and urgent labels use the same colors.

## 1.8.1

- Both panel names on the sign-in page are the same size.

## 1.8.0

- A demo sign-in page opens the app. Two doors part and settle as the Faxes and Prior authorization strips, then the patients appear. The panel names wait half hidden behind the sign-in box and travel with the doors to their strips. **Sign out** returns to it.
- The open Faxes panel shows the team's fax number, which is also printed on every fax it sends.

## 1.7.2

- The logo is the AuthCare name, without the tick. The browser tab shows AC in bold, black in a light browser and white in a dark one.

## 1.7.1

- With no patient open, Prior authorization lists every request by priority, with its next step. **All requests** returns to the list.

## 1.7.0

- Made for hospital prior authorization specialists: outside records, lab and cardiology faxes, payer questions and patient calls replace pharmacy-side items.
- Each patient row shows the next step, and the list filters by Needs action, With payer and Approved.
- Payer questions are answered from Faxes, and determination letters are filed to the request.
- Approvals show their number and dates, notify the pharmacy and the patient, and can be renewed.
- Denials show the appeal deadline and offer a peer-to-peer review.
- Imaging orders have their own records and prior authorizations. Reviews can be standard or expedited.

## 1.6.0 (2026-12-25)

- Faxes and Prior authorization work as one flow: a sent request opens in Faxes, the reply arrives there, and attaching it returns to the request with the document on its criterion
- Every fax tied to a prior authorization has a button back to it
- Opening a patient closes Faxes as Prior authorization opens, and opening a fax from elsewhere closes Prior authorization
- Both side panels stay open when you open them yourself with the arrow bars

## 1.5.0 (2026-12-25)

- Sections, fields, statuses, criteria and buttons use standard medical records terms
- Smaller text and tighter spacing, so more of the chart fits on one screen
- Text labels replace avatars and most icons
- The patient list shows age, sex, date of birth, MRN and problems

## 1.4.0 (2026-12-25)

- Every medication, test, condition, allergy, visit, insurance plan and patient opens as a record with its connections and changes
- Add, edit, stop, refill and remove records, with undo
- Prior authorizations update when the chart changes, and can start from any medication
- Search finds medications and tests as well as patients
- New faxes can be sent, and faxes, history and the activity log lead to the records
- View a record or export a patient as FHIR R4 JSON
- Changes stay in the browser until Reset demo

## 1.3.0 (2026-12-25)

- The app opens on a list of eight patients with both side panels closed
- A patient expands to an overview, with a button to their full history
- Prior authorization follows the open patient, with a tab for each medication that needs approval
- Ten synthetic prior authorizations cover every stage, and each one works
- Faxes stay the same whichever patient is open

- Closed side panels show the section name in bold capitals above one tall striped area with an arrow
- On open side panels, the whole bar is the button, with only an arrow on it

## 1.2.0 (2026-12-25)

- The white patient area is the main software, with a pale blue Faxes panel and a pale green Prior authorization panel that open and close around it with a full-height arrow bar
- Faxes are grouped by importance, replacing the intake queue and its filter buttons
- Patient search, a patient list, five more synthetic patients and a history for each one
- Plain wording throughout, such as "What the insurer needs" in place of "Formulary criteria"
- Requirements that are done collapse to one line
- The integration phases are now a "How it is sent" choice in the prior authorization panel

## 1.1.0 (2026-12-25)

Color and type. The layout, workflow and data are unchanged.

- Five-color palette: charcoal for headers and text, deep blue for main actions, cream for intake, green for done, orange for urgent, pale orange for needs work
- Status is always repeated in words or an icon
- The criterion to work on next has a pale orange background
- Dark mode is removed
- Inter replaces the system typeface; monospace is kept for JSON and fax headers

## 1.0.0 (2026-12-25)

First standalone release.

### Added
- Guide bar that leads through the main story in six steps
- Unit tests, browser tests and continuous integration

### Changed
- Split the original single file into modules
- Maya's order uses the 2.5 mg starting dose of Mounjaro
- The app fills the browser window and works in shorter ones

### Fixed
- Maya's chart uses Z79.84 (oral medication) in place of Z79.85 (injectable)
- Metformin refill dates match the supply described in the voicemail
- The HbA1c order shows the new result once the lab is attached
- Switching to Phase 2 brings the FHIR view into sight
- The FHIR claim type matches the medical-benefit scenario
