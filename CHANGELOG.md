# Changelog

## 1.1.0 (2026-12-25)

New look. The workflow and data are unchanged.

- Dark sidebar for cases, intake filters, integration phases and tools, replacing the crowded top bar
- Roomier intake list with solid category tags and quieter status text
- Prior authorization panel, documents, attestation and audit log share a near-black header
- Chart orders shown as a list
- Montserrat typeface and a new light and dark palette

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
