# Changelog

## 1.1.0 (2026-12-25)

Color and type. The layout, workflow and data are unchanged.

- Five-color palette: deep blue for headers and main actions, cream for intake, green for done, orange for urgent, pale orange for needs work, charcoal for text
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
