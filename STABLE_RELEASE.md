# HR Dashboard — stable release baseline (2.0 series)

## Release policy
This project is feature-complete in scope for routine office HR administration. Maintain one stable production branch; do not add modules or redesign screens merely to increase version numbers. Only fix demonstrated defects, security issues, statutory changes or explicitly requested operational requirements. Preserve existing data, saved views, labels, permissions and module settings.

## Acceptance record
The baseline commit a05f8989d6ce2d49da3cd468736d33a9dca94dc9 passed GitHub regression, browser smoke and JavaScript syntax checks. These use synthetic records; they do not certify the deployed Apps Script or actual office data. A later transport cleanup handles synchronous browser form-submission failure without leaving an active listener or timeout. Verify the checks again at the final commit.

## One-time administrator acceptance (protected environment only)
- Confirm the deployed Apps Script version and supported capabilities using the authenticated dashboard. Do not overwrite the working script with an older file.
- Confirm admin and viewer access; verify viewer cannot perform writes or access restricted modules. Verify session expiry and sign-out.
- Confirm employee counts against the protected master sheet; check duplicate codes and missing/invalid dates in the integrity centre.
- Verify automatic retirement display on the day after the recorded retirement date; preserve actual relieving date and manually recorded transfer status.
- Verify employee edit, filtered edit, pending-work completion/history, posting revision conflict and optional module enable/disable using a dedicated non-production test record or test environment.
- Verify filters, saved views, A4 print, CSV and XLSX; compare visible columns and totals against the source.
- Create a verified backup and inspect recovery copy without overwriting production data. Check restricted sharing and record recovery procedure.
- Verify mobile and desktop layouts, main URL and mixed-case route. If host-level 404 prevents mixed-case redirects, configure the root Pages site separately.
- Keep employee data, credentials, exports and backup identifiers out of the public repository. Review historical exposure separately.
- Record acceptance date, deployed frontend commit, backend deployment version, test evidence and any unresolved items in the office's protected records.

## Maintenance
Use the existing dashboard integrity, backup and administration controls. Review only on demand or when an actual issue is reported. Before deploying a fix, confirm a current backup and run regression/browser/syntax checks. Never retry an unconfirmed write blindly; refresh and verify the stored record first. Do not claim production readiness until authenticated checks above pass.

## Links
- Dashboard: https://saradasutar.github.io/HR/
- Automated checks: https://github.com/saradasutar/HR/actions
- Setup: SETUP_GUIDE.md
