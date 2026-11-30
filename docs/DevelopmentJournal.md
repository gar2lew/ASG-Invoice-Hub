# Development Journal

Purpose: This journal documents meaningful sprints, changes, and decisions for the REP Invoice System.
Each entry should include: Date, Sprint/Version, Objective, Files Changed, Root Cause/Reason, Implementation Summary, Validation, Problems Found, Problems Remaining, Next Recommended Sprint.

## Sprint - 2026-10-14

Sprint: Australian date entry for invoice week start
Objective: Make the invoice week-start date readable and editable in DD/MM/YYYY format alongside the native calendar control.
Files Changed:
- views/new-invoice.ejs
- public/js/invoice-form.js
- public/css/invoice-builder.css
- tests/shared-week.spec.js
- docs/DevelopmentJournal.md
Root Cause/Reason: Native date input display is controlled by the browser and device locale, so the application could not guarantee an Australian date display.
Implementation Summary: Added an explicit DD/MM/YYYY text input synchronized with the existing native calendar and ISO date value. Text entry validates real calendar dates; date labels and invoice calculations continue to use the shared ISO date state.
Validation:
- node --check public/js/invoice-form.js — passed.
- node --check tests/shared-week.spec.js — passed.
- git diff --check — passed.
- Smoke and browser tests — pending.
Problems Found: Native calendar popup formatting remains controlled by browser/device locale; the adjacent field guarantees the displayed and entered Australian format.
Problems Remaining: Smoke/browser regression checks and visual layout verification remain.
Next Recommended Sprint: Run the invoice creation browser checks in an environment with the configured Chromium runtime.

## Initial Entry - 2026-08-27

Sprint: Documentation and Development-Governance
Objective: Establish permanent project-governance files (AGENTS.md, ROADMAP.md, TECH_DEBT.md, CHANGELOG.md, docs/DevelopmentJournal.md, docs/DecisionLog.md) to create a permanent operating framework for all future work.
Files Changed:
- AGENTS.md (new)
- ROADMAP.md (new)
- TECH_DEBT.md (new)
- CHANGELOG.md (new)
- docs/DevelopmentJournal.md (new)
- docs/DecisionLog.md (new)
Root Cause/Reason: Need for clear development principles, source-of-truth rule, scope control, and verification practices to prevent patch escape-drift and false mutation reports.
Implementation Summary: Created the six governance files with sections as defined in the sprint objective. AGENTS.md contains the core contract including investigation phase, source-of-truth rule, architecture rules, production safety rules, test rules, Playwright rules, PDF protection rules, UI/design rules, file mutation verification, documentation rules, development journal rules, decision log rules, completion report standard, and STOP rule.
Validation: 
- git status shows only the new files added.
- git diff shows no changes to existing source files.
Problems Found: None.
Problems Remaining: 
- Playwright authentication state inheritance causing admin test timeouts (recorded in TECH_DEBT.md as Investigate Later).
Next Recommended Sprint: Finish deterministic Playwright authentication and full-suite verification.

## Sprint - 2026-09-07

Sprint: Production Email and Theme Defaults
Objective: Make invoice delivery seamless by routing every invoice to Natalie at SJS Solutions and make light theme the default.
Files Changed:
- src/mail.js
- routes/invoices.js
- public/js/theme.js
- views/new-invoice.ejs
- views/settings.ejs
- test/run-smoke.js
Root Cause/Reason: Invoice recipients previously came from configurable accounts and rep email addresses, while the theme fallback could select dark mode from system preference.
Implementation Summary: Centralised the fixed invoice recipient, applied it to both send paths, updated the UI copy, and changed the theme fallback to light while preserving localStorage preferences.
Validation:
- npm test — passed.
- node --check src/mail.js — passed.
- node --check routes/invoices.js — passed.
- git diff reviewed for all intended files.
Problems Found: None in the targeted checks.
Problems Remaining: Rep accounts still need to be created through the admin Sales reps page using the actual rep names and temporary PINs.
Next Recommended Sprint: Create and validate the production rep accounts and SMTP delivery using the production environment.

## Sprint - 2026-09-07

Sprint: Admin Bulk Invoice Deletion
Objective: Allow administrators to delete selected invoices directly from the dashboard.
Files Changed:
- src/db.js
- routes/admin.js
- views/dashboard.ejs
- public/js/dashboard.js
Root Cause/Reason: Administrators could delete individual invoices from detail views but had no dashboard bulk-management action.
Implementation Summary: Added an admin-only bulk deletion endpoint, per-row checkboxes, select-all controls per invoice table, confirmation prompts, and a parameterised multi-ID database deletion helper.
Validation:
- npm test — passed.
- node --check routes/admin.js — passed.
- node --check src/db.js — passed.
- node --check public/js/dashboard.js — passed.
- git diff --check — passed.
Problems Found: None in the targeted checks.
Problems Remaining: The deletion flow still requires browser-level verification against the deployed production UI.
Next Recommended Sprint: Deploy and manually verify selection, confirmation, deletion, and non-admin access denial.

## Sprint - 2026-09-07

Sprint: Rep Payment Details
Objective: Allow rep-specific bank details to appear on their invoices.
Files Changed:
- src/db.js
- routes/admin.js
- views/users.ejs
- routes/invoices.js
- src/pdf.js
- test/run-smoke.js
Root Cause/Reason: Bank details were only available as company-wide settings, so reps could not show their own payment details.
Implementation Summary: Added migration-safe rep bank fields, captured them during rep creation, passed them into invoice rendering, and used them in both PDF templates with company-level fallback.
Validation:
- npm test — passed, including rep bank persistence.
- JavaScript syntax checks — passed.
- git diff --check — passed.
Problems Found: None in targeted checks.
Problems Remaining: Existing reps with blank bank fields need updating or recreating through the admin workflow if they should use rep-specific details.
Next Recommended Sprint: Add an edit profile action for existing reps if required.

## Sprint - 2026-09-07

Sprint: PDF Download and Rep Invoice Layout
Objective: Fix invoice form download fallback and improve generated invoice readability and rep information.
Files Changed:
- views/new-invoice.ejs
- routes/invoices.js
- src/pdf.js
Root Cause/Reason: The invoice form relied on JavaScript to submit POST requests, allowing a failed script load to fall back to an invalid GET request; PDF output also lacked rep contact/payment details and gave daily breakdown text too much visual weight.
Implementation Summary: Added an explicit POST method, passed rep email and bank details into rendering, added a From block above Bill To in both templates, enlarged primary line descriptions, and reduced daily detail typography.
Validation:
- npm test — passed.
- node --check src/pdf.js — passed.
- node --check routes/invoices.js — passed.
- git diff --check — passed.
Problems Found: None in targeted checks.
Problems Remaining: Browser-level production verification and visual PDF review remain.
Next Recommended Sprint: Deploy and inspect both generated PDF templates with a real rep account.

## Sprint - 2026-09-08

Sprint: Hermes Takeover from Codex
Objective: Reconstruct current repository state after Codex development, restore test baseline to green, and correct stale architecture documentation.
Files Changed:
- tests/saturday-halfday.spec.js
- tests/shared-week.spec.js
- tests/wage-description.spec.js
- ARCHITECTURE.md
- docs/DevelopmentJournal.md
Root Cause/Reason: Codex added rep bank details, admin bulk deletion, PDF FROM block, and changed the ASG per-day wage rate from 181.82 to 200. Seven Playwright tests still asserted the old 181.82 rate, causing failures. ARCHITECTURE.md still referenced SQLite/better-sqlite3.
Implementation Summary:
- Confirmed current per-day rate is $200/day in production logic (public/js/invoice-form.js companyConfigs.asg.perDayRate)
- Updated 7 stale Playwright test assertions to match $200/day rate while preserving all behavioral coverage (Saturday 0.5 multiplier, Shared Week sync, Dates & Notes sync, structured wage descriptions, invoice totals)
- Rewrote ARCHITECTURE.md to reflect current stack: Node.js, Express, EJS, PostgreSQL, pg, pg-mem, cookie-session, bcrypt, PDFKit, Vercel, api/index.js → src/app.js
- Documented current schema additions: users.bank_name/bsb/account, invoices.downloaded_at/download_count, invoice_items.details JSONB
Validation:
- npm test — 26/26 PASS
- npx playwright test — 38/38 PASS
- git diff --check — PASS
Problems Found: 7 stale test expectations from pre-200 rate; outdated architecture documentation.
Problems Remaining: None.
Next Recommended Sprint: Deploy current state to production and verify with real rep account.

## Sprint - 2026-10-13

Sprint: Simplify Weekly Invoice Creation
Objective: Make the weekly invoice flow easier to scan and calculate worked-day wages using the accounts allocation.
Files Changed:
- public/js/invoice-form.js
- public/css/invoice-builder.css
- src/templates.js
- views/new-invoice.ejs
Root Cause/Reason: The builder showed separate weekday and Saturday rates ($180/$100) even though accounts allocate the $1,000 weekly amount evenly across six days. The layout also separated the entry form from the invoice preview and actions.
Implementation Summary: Switched all six days to a shared $1,000 / 6 rate, retained half-day support at half the shared rate, rounded invoice-week totals to cents, clarified worked-day labels, and gave the six-day picker and entry form the primary page layout. Kept invoice date details, preview, and save/send/download actions available.
Validation:
- node --check src/templates.js — passed.
- node --check public/js/invoice-form.js — passed.
- git diff --check — passed.
- Playwright and smoke tests — not run; existing wage assertions encode the previous weekday/Saturday rates.
Problems Found: Existing Playwright tests for wage totals/details need expected-value updates before they can validate the new allocation.
Problems Remaining: Full UI and PDF regression verification remains.
Next Recommended Sprint: Update wage calculation and invoice persistence regression expectations to cover equal six-day allocation.

## Sprint - 2026-10-14

Sprint: Rep invoice flow simplification
Objective: Reduce invoice creation to selecting worked days, entering the customer, saving once, and finding saved invoices in a single history.
Files Changed:
- public/js/invoice-form.js
- public/js/dashboard.js
- public/css/invoice-builder.css
- public/css/style.css
- routes/pages.js
- src/templates.js
- views/new-invoice.ejs
- views/invoice-detail.ejs
- views/dashboard.ejs
- tests/shared-week.spec.js
- tests/saturday-halfday.spec.js
- tests/wage-description.spec.js
- tests/wage-persistence.spec.js
- tests/pdf-download.spec.js
- tests/edit-route.spec.js
- tests/sjs-e2e.spec.js
- tests/admin-features.spec.js
- tests/invoice-journey.spec.js
Root Cause/Reason: The rep path had separate add-wages, save, email, and download actions, with number/email controls competing with the primary inputs. Dashboard history split paid and unpaid invoices, requiring reps to know where a record was filed.
Implementation Summary: Selected days now synchronize to one wage line, update on week changes, and remove only that row when days clear. The form has one Save invoice action; invoice number and accounts email remain available under More options. Invoice detail has explicit Email accounts when SMTP is configured and Download PDF actions, with edit/payment/delete under More actions. Dashboard uses one newest-first history list, one status filter, compact View action, and retained admin bulk deletion.
Validation:
- `npm test` — PASS.
- `node --check` for changed JavaScript — PASS.
- EJS compilation for dashboard, new invoice, and invoice detail — PASS.
- `git diff --check` — PASS.
- Focused/full Playwright — not run to completion: sandbox has no configured Chromium executable and connection to E2E port 3110 returns EACCES.
Problems Found: Existing browser tests expected pre-save PDF downloads, an explicit add-wages button, and visible optional inputs; those assertions were migrated to the saved-invoice flow.
Problems Remaining: Playwright UI/PDF assertions and desktop/mobile visual inspection remain unverified because browser runtime access is unavailable in this environment.
Next Recommended Sprint: Run the focused Playwright and responsive UI checks in an environment with the configured Chromium browser and localhost E2E server access.

## 17-11-2026 — Rep self-registration with full profile

Objective: reps missing from the sign-in list can create their own account, entering full details.
Files Changed:
- routes/auth.js
- views/signup.ejs
- views/login.ejs
Root Cause/Reason: /signup existed but collected only name, email, ABN and PIN, and was not linked prominently from the rep list.
Implementation Summary: Signup requires name, email, phone, ABN, bank name, BSB, account number, PIN and PIN confirmation; values persist on validation errors. Accounts are created via db.createRepUser (active rep, same fields as admin create-rep) and the new rep is signed in to the dashboard. Sign-in page has a "Not on the list? Create your rep account" link.
Validation:
- `npm test` — PASS (no FAIL lines).
- `node --check routes/auth.js` — PASS; EJS compile of signup.ejs and login.ejs — PASS.
- In-process HTTP check on pg-mem: missing field, short PIN, PIN mismatch and duplicate name rejected; valid signup returns 302 to / with session cookie and new rep appears in getReps — PASS.
Problems Found: none in scope.
Problems Remaining: Browser/Playwright and responsive visual check of the signup page not run.
Next Recommended Sprint: Add a Playwright spec for self-registration once a browser runtime is available.

## 17-11-2026 — Work period invoice entry (From/To + worked days)

Objective: rep enters a work period and marks each day Off / Half / Worked; invoice wage line and total follow automatically using the existing rate calculation.
Files Changed:
- views/new-invoice.ejs (Work period card with First/Last day pickers and day list; separate Dates tiles and Saturday block removed)
- public/js/invoice-form.js (period state keyed by ISO date; day list rendering; onPeriodChange; edit restore rebuilds period from saved wage details)
- public/css/invoice-builder.css (period fields, error and day-list rules)
Root Cause/Reason: Entry used a fixed Mon–Sat grid, a separate Saturday control, a week-start field and a second date-tile section, which needed training to follow.
Implementation Summary: Default period is Monday to Saturday of the issue date. Mon–Fri default to Worked, Sat/Sun default to Off. Rate calc unchanged (1000/6 per full day, half of that for Half). Wage line description is "Wages/Retainer - DD/MM/YYYY - DD/MM/YYYY". Period is limited to 31 days; reversed or over-long periods show an error and clear the wage line. No server, schema or PDF change.
Validation:
- `npm test` — PASS (0 FAIL lines).
- `node --check` on invoice-form.js and routes/auth.js — PASS; EJS compile of new-invoice, signup, login — PASS.
- Browser run against pg-mem server (scratch harness, not committed): defaults Mon–Fri worked = $833.33; Sat Half = $916.67; Mon Off = $750.00; reversed range and 35-day range show error and no wage line; save creates draft with the expected wage lines and total; edit reopens with the same states and total — PASS.
- Mobile width 375px: two-column day list, no horizontal overflow — PASS.
Problems Found: Edit restore cannot recover an off day before the first worked day or after the last one, because saved invoices store only worked days. Re-saving an edited invoice can narrow its period description.
Problems Remaining: Playwright specs still target the removed Mon–Sat controls and week_start field (see list in next sprint). Not run: E2E suite (no browser runtime in this environment).
Next Recommended Sprint: Update the affected Playwright specs to the From/To day-list flow and run them against the E2E server.

## 17-11-2026 — Invoice save fix and invoice-creator trim

Objective: fix failing invoice saves (duplicate invoice number on second save) and remove invoice-creator options not needed for routine rep invoicing.
Root cause: `POST /api/invoices` hard-coded `invoice_number_manual_override: true`, so every create checked the page's suggested number (the rep's next number, which is not advanced until the server allocates). The second save of a session collided with the first and failed.
Files Changed:
- routes/invoices.js (create route: server always allocates the number; manual number and continue-numbering inputs ignored)
- views/new-invoice.ejs (removed "More options": manual invoice number and continue-numbering; accounts email now visible)
- tests/edit-route.spec.js, invoice-journey.spec.js, pdf-download.spec.js, template-coverage.spec.js, shared-week.spec.js, wage-persistence.spec.js and others (selectors and expectations for the trimmed form)
Implementation Summary: Numbers are assigned by the per-rep sequence on create. Draft edits keep the saved number (update path unchanged). db.js manual-override branches are left in place but no longer reachable from the create UI.
Validation:
- Two sequential saves in one session return 200 with INV-0001 then INV-0002 (pre-fix: 500 on the second save).
- `npm test` — smoke suite passes.
- Full E2E before the last spec fixes: 113 passed, 5 failed (1 scratch spec, 4 selector issues since fixed). Targeted re-run after fixes: edit-route and template-coverage pass.
Problems Found: tests/debug-download.spec.js (untracked) references removed controls (#week_start, #calc-add, #submit-download) and fails.
Problems Remaining: manual-override code in src/db.js is dead for create; candidate for removal (needs its own sprint, touches duplicate-invoice prevention).
Next Recommended Sprint: decide on debug-download.spec.js; then full E2E run to confirm all green.

## 30-11-2026 — Simplify full-week wage selection

Objective: make a complete Monday–Saturday work week total $1,000 and let reps subtract days not worked.
Files Changed:
- views/new-invoice.ejs, public/js/invoice-form.js, public/css/invoice-builder.css
- tests/helpers/invoice-period.js, tests/shared-week.spec.js, tests/saturday-halfday.spec.js, tests/sjs-e2e.spec.js, tests/wage-description.spec.js, tests/wage-persistence.spec.js, tests/invoice-journey.spec.js, tests/pdf-download.spec.js
Implementation Summary: Monday–Friday are $180 per full day, and Saturday is a $100 half day. The full week is preselected; day controls remove/restore a day's standard amount, and a full-week action restores the $1,000 selection. Wage details and persistence tests now assert the updated amounts.
Validation:
- `npm test` — PASS.
- Full Playwright suite — PASS.
- Focused invoice, wage, PDF and SJS Playwright suites — PASS.
Problems Found: none in the validated scope.
Problems Remaining: none recorded.
Next Recommended Sprint: none.

## 30-11-2026 — Simplify work-period date selection

Objective: replace the four start/end date controls with one calendar-based range selector.
Root cause: the form displayed separate native calendar inputs and DD/MM/YYYY text inputs for each date, making the work-period selection feel duplicated.
Files Changed:
- views/new-invoice.ejs, public/js/invoice-form.js, public/css/invoice-builder.css
- tests/helpers/invoice-period.js, tests/shared-week.spec.js, tests/wage-persistence.spec.js, tests/rep-login-test.spec.js, tests/admin-override.spec.js, tests/temp_week_start_check.spec.js
Implementation Summary: reps now use one range field and choose a start then finish date in a two-month desktop calendar (one month on mobile). The calendar highlights the selected range, supports month navigation, preserves the submitted period values and wage behavior, and prevents saving an incomplete range.
Validation:
- `node --check public/js/invoice-form.js` and test JavaScript syntax checks — PASS.
- `npm test` — PASS.
- Focused Playwright invoice, range, wage-persistence and mobile specs — 16 passed.
- Full Playwright suite — all but `auth.investigate.spec.js` passed; that test timed out waiting for its manual admin login response and failed again when run alone.
Problems Found: the isolated auth investigation test times out while waiting for the login POST response; it does not exercise invoice date selection.
Problems Remaining: the auth investigation timeout remains outside this sprint's scope.
Next Recommended Sprint: investigate the standalone admin-login E2E timeout separately.
