# Luminal Factory ERP Implementation Roadmap

## 2026-12-14 — Keyboard focus after moving a project task

Closing the task panel restores keyboard focus to the task in its current
column. If the card is gone, focus returns to the board itself.

## 2026-12-11 — Project board refresh recovery

A transient task refresh failure leaves the current project’s confirmed board
visible in read-only mode with retry feedback. Other HTTP client failures clear
the snapshot, including expired sessions and denied access. A successful reload
restores the latest data and the actions allowed for that project.

## 2026-12-11 — Project board state navigation

A status selector on narrow project boards jumps directly to the corresponding
column while keeping focus on the selector. It shows the same columns as the
board, including optional statuses when visible.

## 2026-12-10 — Project board layout

Project board columns share available width on desktop and use their own
keyboard-focusable horizontal scroll region when space is limited. Column and
card surfaces use the ERP design tokens. Task transitions are unchanged.

## 2026-12-10 — Ledger create panel accessibility

The create panel groups transaction details, payment source, beneficiary, and
attachments. Explicit names cover entry fields and calendar navigation.
Validation identifies and focuses the relevant field, and a failed write keeps
entered values available for retry. The finance fixture exercises these
interactions with mock responses.

## 2026-12-10 — Shared design tokens

[DESIGN.md](../DESIGN.md) maps the radius and color roles for common buttons,
fields, badges, card and table shells, and right-side editors. Design QA scans
ERP pages and shared components. Apply these roles when implementing the
Ledger panel accessibility and Kanban layout proposals.

## 2026-12-04 — QA-004: ERP create-panel acceptance

Production includes the right-side form conversion in #287 and the project-board
create action in #286. Browser CI for production commit `b0bbb6f` passed in guest
mode across four viewports. The local private-session check now requires access to
Finance and Employees and verifies both create panels, including right alignment,
visible footer actions and focus restoration. An expired session now fails the
check instead of skipping it.

Next acceptance is read-only with an authorized ERP session for panel checks,
then the create/assign → submit → review flow in a designated QA project.
Guest and offline checks do not certify an authenticated business workflow.
See [browser QA](qa/erp-browser-qa.md).

## 2026-11-28 — QA-004 and working rules checkpoint

| Item | Verified state | Next evidence |
| --- | --- | --- |
| ERP add/edit panels | [PR #287](https://github.com/makerlabmarketing-code/luminal-factory-erp/pull/287) merged as `4fab988`. [Vercel Production](https://vercel.com/duy-s-projects4/luminal-factory-erp/7e6GJM1BUApRpJzX4EKt5iDu7pBj) is ready with `erp.luminalfactory.com` assigned. The sign-in screen loaded. | Open, tab through, and cancel representative forms in a signed-in browser. Check a narrow viewport. |
| QA project #23 | The previous production run completed assignment, submission, return for revision, approval and completion with a dual-role account. | Capture why save sometimes needs a second click. Verify independent-role access with separate accounts when available. |
| New task on the board | [PR #286](https://github.com/makerlabmarketing-code/luminal-factory-erp/pull/286) was subsequently merged (22ab80b). | Verify new tasks appear for Staff without manual refresh. PR #289 tracks the proposed insert event. |

For current priority, use [Điều phối ERP & Commerce](https://docs.google.com/spreadsheets/d/1R9HKuFyYe4xrYbvVD-6abV1Br-_c6Jia6G9O0geKCxY/edit#gid=847920559). Existing implementation entries below retain their historical evidence.

## 2026-11-05 — E-012 concurrency acceptance continuation

Added a dedicated read-only-permission CI job running the existing five overlapping
races on fresh loopback PostgreSQL under an ordinary Ubuntu user. It accepts no
Production connection URL or secrets and fails if the runner falls back to PGlite.
[CI run 41957492424](https://github.com/makerlabmarketing-code/luminal-factory-erp/actions/runs/41957492424/job/127015786890)
passed on PostgreSQL 17.11: 21 lifecycle cases and all five genuine overlapping
two-connection races, 26 total. Each race observes a real lock wait before commit.
Full local gates remain 1,041 tests / 150 files, lint, TypeScript and webpack build.

The owner-authorized Production browser test on tungduy completed zero settlement,
reload, reopening with an explicit test reason, reload and preserved actor/history.
Đào Tùng Duy's November 2026 period is open again. No payment was confirmed.
This validates the baseline UI, not the unactivated linked obligations. Matching
Supabase/integrated-row browser acceptance, exact SQL approval and controlled
activation remain required. Read-only branch inventory found only the default
Production project; no separate Supabase test branch is available. No paid resource
was created. SQL remains `NOT_APPLIED / TESTENV_QA_PENDING`.

## 2026-11-05 — E-012 implementation draft

Status: `IMPLEMENTED_DRAFT / NOT_APPLIED / CONCURRENCY_QA_PENDING`.

The owner approved continuing the design. The [draft package](../supabase/drafts/payroll-ledger-link/README.md)
contains guarded OFF-by-default SQL, retained original RPCs, preflight/validation,
data-preserving rollback gate, 21 sequential PostgreSQL fixture cases and five
unexecuted overlapping two-connection cases. Prepared ledger UI/server guards
distinguish zero/replaced obligations, protect source edits and derive the linked
payment month. Legacy salary behavior is preserved for rows without the reserved
generated identity; read-only Production marker count was 0. No migration, flag,
permission, financial row or email changed in Production. PostgreSQL cannot start
under an unprivileged UID in this executor, so real concurrency and matching
test-environment/browser acceptance remain mandatory before SQL readiness.

## 2026-11-04 — E-012 payroll/ledger design

Status: `DESIGN_DRAFT / NOT_IMPLEMENTED`.

[Proposed contract and acceptance matrix](../specs/payroll-ledger-link.md) trace
the existing settle/adjust/reopen/payment boundaries and specify atomic linking,
zero-value visibility without payment/email, legacy reconciliation and concurrency
evidence. Existing focused payroll/email tests: 49 passed across five suites.
They verify the baseline, not the proposed integration. No runtime code, migration,
configuration, permission, financial row or email changed. Review the business
contract before preparing its complete draft implementation package. E-011/QA-003
real staff/manager/two-session acceptance remains open.

## 2026-11-04 — E-011 / QA-003 acceptance continuation

History hardening and the separate permission repair are confirmed applied in
Production's migration ledger; all three history tables retain RLS and two
application guards each. Added eight disposable PostgreSQL staff/stale-write
cases and brought the existing checklist/template runner into Vitest. This is
local RPC acceptance, not live browser/two-connection sign-off. No Production
data, permission, SQL or flag change. See [acceptance checkpoint](qa003-checklist-acceptance-20261104.md).

## 2026-11-02 — Staff permission incident

Status: `PRODUCTION_APPLIED / POSTFLIGHT_PASS / BROWSER_ACCEPTANCE_PENDING`.

SQL argument shadowing made an unrelated ACCOUNT_MANAGE DENY block Hà's database permissions and could overgrant other permissions. The owner approved #249; migration `20261102065026_fix_permission_argument_shadowing` was applied and #249 merged at `788932f`. Database-role postflight passed without permission-row changes. The ledger was reconfirmed read-only on 04/11. Real browser-session acceptance remains separate. Repair and rollback: [permission package](../supabase/drafts/permission-argument-shadowing/README.md).

## 2026-11-02 — QA-003: history hardening

Status: `PRODUCTION_APPLIED / POSTFLIGHT_PASS`.

User approved exact #248 package. Production migration `20261102061722_qa003_history_hardening` and merged PR #248 confirmed. Read-only postflight verifies all three history tables have immutable UPDATE/DELETE and TRUNCATE guards, intended table/sequence grants and retained read policies. Each currently has zero rows. Runtime flags remain untouched. Staff/manager/concurrency, real-device business acceptance and separately approved flag rollout remain open.

## 2026-10-16 — E-011: Project checklist and reusable project templates

Status: `IMPLEMENTED / SQL_APPROVED / RELEASE_PENDING`.

User-approved direction: minimize data entry; create from a dropdown recipe,
assign once per stage, show task exceptions only when needed, and offer a
“Dùng làm mẫu” checkbox. The form now implements this flow. Staff have contextual
start/submit/block actions; normal updates do not require a report. Submission
still requires the existing manager approval workflow.

The draft SQL package extends the existing atomic project RPC and adds atomic
staff updates and safe template snapshots. No production SQL, feature flag,
permission grant or live fixture was changed. The user approved the linked SQL package on 2026-10-16. Forward SQL is now
promoted unchanged to migration 20261016062344; release verification is pending.

Validation: 969 Vitest tests; isolated PostgreSQL checks for template cloning,
status/permission guards, transactional failure, guarded install and rollback.
Lint, TypeScript and build results are recorded in the handoff below.

Next: review/merge the approved migration with the app, verify grants and
activate project/template flags deliberately; then authenticated end-to-end
checks with a designated disposable project. Existing saved templates reassign
tasks to the new project manager; per-stage role mapping and relative schedule
presets remain a later enhancement. No conversion of old project data.

Details: [E-011 handoff](project-checklist-handoff.md).


## 2026-10-02 — Commerce Product draft manager

Status: `APPLICATION_COMPLETE / READY_FOR_PROTECTED_REVIEW`.

The Product list now supports authorized draft create/edit through the existing
Commerce management API, Vietnamese search/status filtering, safe error states
and local composition when integration is disabled. Writes require the separate
`COMMERCE_PRODUCT_MANAGE` capability and `commerce.product.write` scope; a view
grant cannot write. Keycaps retain the informational/raffle rule. Confirmed
server records reconcile into the list; identical retries retain operation IDs.
Published/archived products have no edit action. Price, stock, publication and
Colorway writes remain outside this slice.

Validation: 118 Vitest files / 873 tests, lint, TypeScript and production build
pass. Build uses public build-only Supabase placeholders. Rendered access/state
checks pass; authenticated browser and real persistence smoke remain pending.
A pre-existing Hero callback compiler-lint failure was repaired by including its
stable `setDraft` dependency. No Hero behavior changes.

Details and rollback: [Product draft slice](../specs/commerce/product-draft-management.md).
Protected PR review and production approval remain required. Non-owner manage
permission and machine write-scope provisioning are separate reviewed gates;
no runtime configuration or production data was changed. Next feature: Colorway
management contract and UI, preserving Commerce ownership and stable Product IDs.


## 2026-10-01 — Live Hero material and preview settings

Reported preview settings were hard to observe because changing settings
rebuilt the entire iframe. Keep its source document stable for the selected
model and deliver settings via source-checked postMessage with load/error
status. The viewer applies lighting, camera bounds and auto-rotation directly.
Tint now updates linear RGBA material factors and clearing it restores original
material colors/alpha; Commerce applies the same tint and supports saved
auto-rotation while respecting reduced motion. The save panel explains disabled
connection/local-file states; no flag or credential is changed.

Validation: ERP 847 tests plus lint/typecheck/build; Commerce 316 tests and full
check (two existing lint warnings, audit zero vulnerabilities). Chromium
headless shell renders the actual pinned model-viewer 4.3.1 and Meowhe GLB in
an isolated page with the actual iframe runtime: tint/restore, native lighting
and auto-rotate properties, visible rotation between screenshots, zero reloads
and zero page errors pass. This is renderer evidence, not authenticated ERP
or Commerce persistence/handshake evidence. Native agent-browser daemon failed
on prohibited Unix sockets; headless shell through Playwright rendered the
local test with no production session. Rollback: revert this UI batch.


## 2026-10-01 — Local Hero preview with integration disabled

A reported usability defect locked all presentation controls when the Commerce
flag was off. Local name/camera/lighting/rotation editing and new draft now
remain usable. A separate bounded GLB picker reads into a data URL for the
sandboxed preview only, with reader abort/stale-result guards. The offline
preview falls back to the public sample Meowhe asset, not authenticated data.
Actual upload, stored-asset selection, save and publish remain connection gated.
Save/publish are also blocked while viewing a local file, so it cannot be
confused with a persisted Commerce asset. No runtime flag or credential changed.
Rollback: revert this UI batch. Browser rendering retest remains outstanding
because Chrome installation was unavailable in this session.


## 2026-10-01 — Hero preview orientation and byte limit

Preview now uses the Commerce model orientation (`0deg -52deg 0deg`),
camera target, saved camera and lighting values; drag remains a 360-degree
inspection control with pan disabled. It previews the static presentation,
not the storefront scroll choreography. The existing 10 MiB upload guard
is displayed exactly as 10,485,760 bytes; client and API enforcement remain.
Next.js and its ESLint config are patched to 16.3.6 after the dependency gate
reported GHSA-vcvr-r3jv-pc5j. No next/og ImageResponse usage was found. ERP audit also required Nodemailer
10.0.9, brace-expansion 1.1.21 and compatible transitive security patches.
A local stream-transport check validates message/envelope construction without
network access or email delivery.
Validation and delivery evidence accompany the PR. Runtime activation remains
I-007 after real I-006 evidence; this UI change does not activate integration.
Checks: ERP 844 tests and Commerce 314 tests pass with lint, typecheck and
production build; Commerce retains two existing lint warnings. Executing the
actual pointer handler confirms upward orbit (64°), angle bounds, touch and
zero-size guards. Static model orientation parity passes. Browser rendering
verification is unavailable: Chrome download failed (TLS issuer / invalid zip).
Operator visual retest remains required.
Rollback: revert this application/dependency batch.


## 2026-09-30 — Homepage Hero retry correctness (I-006)

Status: `CODE_COMPLETE / LOCAL_VALIDATION_PASS / RUNTIME_DISABLED`.

The Hero Manager now keeps the same operation ID when retrying identical draft
or publish/unpublish input after a lost response. A synchronous in-flight guard
prevents two clicks from submitting concurrently. Confirmed success clears the
pending ID; changed payload, method, target or action creates a new operation.
This identity survives retries within the mounted manager only, not a reload.

Focused behavioral tests cover lost-response retry, confirmed success, changed
input/target/action and stale confirmation. Executable server-transport tests
also prove denied/missing sessions never call Commerce, each retry rechecks
authorization, and response request identity is enforced. Auth providers and
fetch are test dependencies; this does not prove a real ERP session.
Commerce separately extends its local
handshake runner with revoked-key rejection and tests its actual verifier.
No live request, schema, permission catalog, environment or runtime flag changed.
Database idempotency, ERP-session E2E, bounded audit and trusted local HTTPS
evidence remain I-006 gates. Production activation remains separate I-007.
Rollback is an application revert. No open ERP PR was present when this slice
started; the Codex review workflow was unavailable, so repository tests and
self-review are the available review sources (`REVIEW_SOURCE_UNAVAILABLE`).

Validation: 113 Vitest files / 844 tests, lint, typecheck and the Production build pass
with build-only public Supabase placeholders. A clean build cache resolved a
Turbopack persistence panic after the initial build lacked the required public
key. No build-time value was provisioned to a deployed environment.

## 2026-09-03 Phase 7 Production Order create slice

Status: `APPLICATION_CREATE_SLICE_COMPLETE / HARDENING_DRAFT / RUNTIME_DISABLED`.

The approved first write slice adds one server-owned Production Order create
flow. It requires `ADMIN_WORKSPACE`, `PROJECT_MANAGE`, and `TASK_MANAGE`; accepts
only bounded business input; rechecks active Project Manager and Creative Lead
membership; derives the complete artisan keycap workflow, member roles, initial
state, tasks, and activity payload on the server; and uses the request-scoped
authenticated Supabase client for the existing atomic RPC. The responsive
Vietnamese form prevents same-client duplicate submission and is only linked
when the server-owned `PRODUCTION_ORDER_MUTATIONS_ENABLED` flag is exactly
`true`.

The RPC hardening package remains under
`supabase/drafts/20260903_production_order_create_hardening/` with forward,
rollback, read-only validation, non-production fixture instructions, and review
notes. It has not been promoted to `supabase/migrations` or executed. The runtime
flag remains false/unset. Stage transitions, assignment, attachments, materials,
inventory, notifications, completed quantity, and Commerce remain out of scope.
The approval boundary and rollback are recorded in
[the create-slice handoff](phase-7-production-order-create-handoff.md).

## 2026-08-31 Phase 7 Production Orders read model

Status: `APPLICATION_READ_MODEL_COMPLETE / MUTATIONS_DISABLED`.

The Production Order persistence prerequisite is now proven: production migration
`20260722110928` is present and the reviewed read-only package passed all 15
object, grant/RLS, integrity, dependency, and no-inventory-mutation checks. The
first Phase 7 slice adds one server-owned, permission-aware Production Orders
read model plus responsive list/detail UI. It reuses the shared Admin shell,
canonical Vietnamese production vocabulary, request-scoped authenticated client,
`security_invoker` views, and existing project RLS.

No create/transition/inventory mutation, RPC call, SQL, schema/RLS/grant change,
runtime flag, fixture, Storage operation, production-row mutation, or Commerce
change belongs to this slice. The retained boundary and rollback are recorded in
[the Phase 7 Production Orders read-model handoff](phase-7-production-orders-read-model-handoff.md).
The bounded write-readiness audit is complete and informed the separately gated
create slice above. The original read-only behavior remains the production
behavior while its runtime flag is disabled.

## 2026-08-22 bounded SaaS UI foundation

Status: `APPLICATION_FOUNDATION_COMPLETE / BROAD_RESKIN_BLOCKED`.

The business owner approved Item 18 Option A as a bounded application-shell
slice. Admin navigation labels now have one Vietnamese vocabulary owner;
navigation structure and permission requirements have one shared definition;
the server resolves effective navigation permissions in one read with explicit
`DENY` precedence; and the client receives only the resulting permission-code
list. Dashboard remains the safe workspace fallback. All other links, including
the local command menu, are derived from the same authorized navigation result.

The existing Admin layout is now composed from shared sidebar, header,
breadcrumb, main-content, responsive drawer, workspace switch, and command-menu
patterns. The Tailwind scanner now includes the repository's canonical
`component/` directory, and semantic dark-shell tokens own canvas, sidebar,
header, surface, border, and accent values. Shadcn is not introduced because
the repository already has compatible shared primitives and adding a second
component system would create unnecessary dependency and styling risk.

This slice changes no page workflow, API contract, business calculation,
database object, RLS policy, runtime flag, environment value, fixture, or live
data. It does not claim a light theme, broad page re-skin, or redesign of a
journey still awaiting operator evidence. The retained result is
[saas-ui-foundation-result.md](saas-ui-foundation-result.md). Item 18 is complete
for the approved Option A boundary. Repository validation passed 99 test files /
760 tests, lint, TypeScript, the production build with build-only public
placeholders, and `git diff --check`. Item 19 remains blocked.

## 2026-08-21 Phase Templates repository foundation

Status: `PRODUCTION_MIGRATION_PASS / RUNTIME_FLAG_DISABLED`.

The business owner approved Option A and all twelve recommended decisions. The
release-one contract uses governed `GENERAL` project-type templates, dedicated
`PHASE_TEMPLATE_MANAGE`, immutable published versions, clone-on-apply,
contiguous linear stages, approved project-role placeholders, calendar-day
offsets, archive-first retention, seven-year audit retention, an explicitly
empty seed catalog, and no legacy backfill/reapply/upgrade.

The approved specification is
[phase-template-approved-specification.md](phase-template-approved-specification.md).
The read-only metadata/aggregate preflight at
`supabase/drafts/20260820_phase_template_schema_preflight.sql` passed production
with 12 projects, 8 phases, 0 tasks, 0 duplicate phase-order groups, 10 active
project roles, 0 unsupported roles, and 0 Phase Template object collisions. The
retained result is
[phase-template-schema-preflight-result.md](phase-template-schema-preflight-result.md).
Existing source-table grants/RLS-no-policy state and the authenticated
`SECURITY DEFINER` project-create boundary are recorded as pre-existing security
debt and must not be inherited without explicit authorization checks. The
2026-08-21 repeat preflight confirmed the same counts, zero collisions, zero
unsupported roles, and exact live RPC checksum before promotion.

The reviewed schema foundation remains at
`supabase/drafts/20260821_phase_template_forward.sql`, with a retention-safe
rollback at `supabase/rollbacks/20260821_phase_template_rollback.sql` and
read-only post-validation at
`supabase/validation/20260821_phase_template_validation.sql`. It defines the six
approved relations, dedicated permission catalog entry, required indexes,
RLS/select-only browser access, immutable published content/provenance/audit,
seven-year retention metadata, and an empty initial catalog. The application
boundary adds the exact server-only `PHASE_TEMPLATES_ENABLED=true` gate,
default-empty reads, disabled-payload rejection, a dedicated permission that is
not included in the Project Manager preset, and a hidden-until-enabled project
creation selector. Full repository validation passed 98 test files / 756 tests,
lint, TypeScript, production build with build-only public placeholders, and
`git diff --check`.

The retained security review is
[phase-template-security-review.md](phase-template-security-review.md).
Read-only production reconciliation confirmed checksum
`f893db4f9c021120ea697badda853cb9`, its authenticated `SECURITY DEFINER`
contract, and zero mutations. The business owner then approved Option 1: a
nullable canonical `projects.start_date`, required only during template apply,
with no legacy backfill. The checksum-guarded exact project-create replacement
and authorized draft/version lifecycle RPC are prepared under
`supabase/drafts/20260821_phase_template_{create_project_atomic_replacement,management_atomic}.sql`.
The rollback-only authorization/atomicity matrix is now packaged at
`supabase/validation/20260821_phase_template_nonproduction_fixture.sql`, with
its no-cost environment, placeholder, evidence, stop, and rollback boundary in
`docs/phase-template-nonproduction-fixture-runbook.md`. It has not been
executed. Because no no-cost ERP non-production database exists, the business
owner explicitly approved direct production delivery on 2026-08-21. The exact
reviewed package was promoted as one atomic migration at
`supabase/migrations/20260821065313_phase_template_release_one.sql`, with no
seed or legacy backfill. PR #177 merged through protected `main` as `0f3fe87`;
the Supabase GitHub Integration applied migration
`20260821065313_phase_template_release_one` exactly once, and the exact merge
commit deployed to Vercel production with status `READY`.

Read-only post-validation passed all retained schema, source-column,
permission, RLS, browser-write denial, anon denial, index, trigger, RPC grant,
atomic-contract, lifecycle-integrity, and empty-catalog checks. Source counts
remained 12 projects, 8 phases, and 0 tasks; the 30-minute Vercel runtime-error
scan was clean. The retained result is
[phase-template-production-delivery-result.md](phase-template-production-delivery-result.md).
Keep `PHASE_TEMPLATES_ENABLED=false` or unset. Runtime activation and any live
template/project smoke remain separately approval-gated.

## 2026-08-20 Attendance summary and detail readability

Status: `COMPLETE_ON_MAIN / PRODUCTION_DEPLOYMENT_PASS`.

PR #176 merged to protected `main` as
`ac2a2d117841f5179789578ea3cac635cf51456a`, and the Vercel production
deployment completed successfully. The Attendance month overview now reports
one completed attendance record as one completed work shift, while payroll
conversion logic remains unchanged. The day-detail overlay is larger, rendered
outside the calendar clipping boundary, and keeps its full content visible.
Completed records from other months no longer produce the misleading
outside-month warning; that warning is retained only for unfinished shifts that
need operator attention.

Repository validation passed: 97 test files / 748 tests, lint, TypeScript, and
the production build. Preview verification used authenticated real application
data and confirmed the completed-shift count matched the visible completed
records and that the detail overlay remained within the viewport. This slice
changed no database object, production data, runtime flag, or Vercel environment
value.

Exact next gate: do not create Attendance fixtures in production and do not
enable `ATTENDANCE_RECOVERY_ENABLED`. The remaining Attendance operator smoke
requires separately approved fixture provisioning. Task Assignment atomicity
fixtures require a safe non-production Supabase environment; production must
not be substituted. The repository-safe roadmap action is now the approved Phase
Template specification and schema preflight; Attendance and Task Assignment
production/runtime gates remain unchanged.

## 2026-08-17 framework security remediation

Status: `COMPLETE_ON_MAIN / PRODUCTION_DEPLOYMENT_PASS`.

The repository has been upgraded from Next.js 13.5.1 / React 18 to the patched
Next.js 16.3.1 / React 19.2.8 stack, with ESLint 9 flat configuration, Recharts
3.10.1, PostCSS 8.5.26, current React/Node types, Turbopack configuration, the
Next 16 `proxy.ts` convention, and async route/page request APIs. The lockfile
pins the patched `brace-expansion` line used by ESLint's minimatch 3 dependency.

PR #175 merged to protected `main` as
`f20fe19fc57853ea72add5ea141ae5ced00858c4`, and the Vercel production
deployment completed successfully. Validation on the clean post-PR #174
baseline: `npm audit --json` reports zero
vulnerabilities; 97 test files / 746 tests pass; lint has zero errors or
warnings; TypeScript passes; and the Next.js production build completes with
build-only placeholder public environment values. This slice changes no
database object, production data, runtime flag, or Vercel environment value.
The protected dependency-review and deployment gates are complete; reopen only
if a framework, authentication, chart, proxy, or production-build regression is
observed.

## 2026-08-16 Task Assignment atomic create production evidence

Status: `LIVE_OPERATOR_VERIFICATION_REQUIRED`; milestone
`PRODUCTION_MIGRATION_PASS / RUNTIME_FLAG_DISABLED`.

PR #174 merged to protected `main` as
`fd989138e53a09bda9c7907c2d7e3e234a387d6e`, and Vercel reported success. The
configured Supabase GitHub Integration applied migration
`20260815165046_task_assignment_atomic_create` exactly once to production
project `kwfmfmpgpbfewpiizesv`. Read-only post-validation confirmed the
`timestamptz` RPC signature, absence of the superseded date-only signature,
`SECURITY INVOKER`, pinned `public, pg_temp` search path, no
PUBLIC/anon/authenticated execute privilege, and service-role-only execution.
Invalid-assignee, cross-project phase, and cross-project parent integrity counts
were zero. Task/comment/activity/notification counts remained zero before and
after validation; no live task or fixture row was created.

`TASK_ASSIGNMENT_ATOMIC_CREATE_ENABLED` remains false/unset. Exact next gate is
the authorization and atomicity fixture matrix in a safe non-production
environment, followed by separate runtime activation approval. Production must
not be used as a substitute fixture environment. Stop on any browser execute
grant, relationship/authorization bypass, partial row, signature drift, or
count drift.

## 2026-07-31 consolidated operator status authority

This document is the sole roadmap/status authority. The exact command sequence is
owned by [the current operator handoff](current-operator-handoff.md); package
runbooks supply package-specific commands and predicates only. Repository
presence is not production evidence: none of the packages below is activated or
production `PASS` unless retained evidence is added here after execution.

| Item | Status | Owning PR / commit | Package / runbook and migration prerequisite | Runtime flag | Exact next gate / expected affected rows | Stop conditions | Required validation evidence / rollback |
|---|---|---|---|---|---|---|---|
| Attendance stale-row cancellation | `PRODUCTION_LOGOUT_LOGIN_RETEST_REQUIRED` | PR #100, `b8a8bfb`; the approved forward committed exactly once, post-run passed, and package-wide validation passed. Exactly one Attendance row is cancelled and immutable audit event ID `1` is retained. | Runbook: `docs/attendance-stale-row-cancellation-operator-runbook.md`; migration `supabase/migrations/20260730024246_attendance_cancellation_audit.sql`; Staff display evidence: `docs/attendance-current-shift-state-regression.md`. | Keep `ATTENDANCE_RECOVERY_ENABLED=false`; runtime activation remains separately approval-gated. | Deploy the bounded Staff logout slice, then manually verify logout, protected-route rejection, clean Staff-only login, and the unchanged Maker Lab completed shift; expected Attendance rows affected: 0. | Stop on any session-clear failure, redirect crossover, protected-content restoration, Attendance display regression, duplicate write, Admin denial/bypass, or count drift. | Maker Lab check-in/check-out, duplicate prevention, 16:18–16:18 display, raw zero minutes, one converted shift, hidden Start action, and zero payable are `PASS`. Admin Attendance remains read-only. Retain the logout/clean-login result before marking Attendance fully production-complete. Rollback remains separately approval-gated through `supabase/rollbacks/20260730_attendance_stale_cancellation_rollback.sql` using audit ID `1`. |
| Finance linked-ledger atomic edit | `READY_FOR_LOCAL_OPERATOR` | PR #103, `e82b873`; compensation-safe application fix is on `main`. Sequential compensation is failure-safe but **not true atomicity**. | `docs/finance-linked-ledger-atomic-edit-operator-package.md`; pre-run/forward/rollback `supabase/drafts/20260731_finance_linked_ledger_edit_{pre_run,forward,rollback}.sql`; validation `supabase/validation/20260731_finance_linked_ledger_edit_validation.sql`. Confirm the package on latest `main`; the RPC is prepared and **not executed**. | No new runtime flag; do not wire/use the RPC until validation passes. | Read-only pre-run (0 rows mutated) → approval → `SECURITY INVOKER` RPC DDL (0 business rows) → validation/grants/RLS → wire RPC → CREATE/UPDATE/CANCEL/NONE and forced-failure smoke (counts per runbook; forced failure must persist 0 partial rows). | Stop on any table, column, RLS, policy, ownership, grant, or function invariant failure; stop before wiring on validation failure; stop and roll back on partial persistence or authorization broadening. | Retain pre-run, approval, DDL/post-run, authenticated-only EXECUTE, `security_definer=false`, RLS, four-mode smoke, forced-failure and zero-partial-persistence evidence. Rollback: `supabase/drafts/20260731_finance_linked_ledger_edit_rollback.sql`. |
| Employee Profile extension / salary-field contract | `BLOCKED_BY_BUSINESS_DECISION` | Employee Detail PR #93; decision record PR #94. | `supabase/drafts/20260729_employee_profile_extension_{pre_run,forward,post_run,rollback}.sql`; `supabase/validation/20260729_employee_profile_extension_validation.sql`. | No capability flag may be introduced or enabled. | Approve all eight decisions before promotion: exact field semantics/nullability; Admin per-field read/edit; Staff own-profile per-field read/edit; sensitive visibility; audit allowlist; audit retention; whether old/new sensitive values may be stored; hard deletion versus archive-only. | Stop on any unresolved field, permission, sensitive-data, audit, retention, or deletion decision. Draft review is not mutation approval. | Draft rollback above; destructive promotion/execution is prohibited while blocked. |
| Phase Templates | `PRODUCTION_MIGRATION_PASS / RUNTIME_FLAG_DISABLED` | PR #177 merged as `0f3fe87`; migration `20260821065313_phase_template_release_one`, read-only post-validation, Vercel production deployment, and runtime-error scan passed. | [Production delivery result](phase-template-production-delivery-result.md); rollback, validation, fixture/runbook, security review, and live reconciliation remain retained. | Keep `PHASE_TEMPLATES_ENABLED=false` or unset. | Stop until separate runtime-activation and bounded production-smoke approval; no template/project fixture is authorized. | Stop on flag drift, browser table write, second apply RPC, authorization bypass, unexpected catalog row, source-count drift, or production error. | Migration history contains one row; six relations/RLS/grants/functions/lifecycle checks pass; catalog is empty; source counts remain 12/8/0. Non-production fixture remains NOT_EXECUTED. |
| Ledger/Reimbursement | `READY_FOR_LOCAL_OPERATOR` | PR #81, `362cc68d`; package `20260728153000`. | Pre-run `supabase/drafts/20260728153000_ledger_reimbursement_pre_run.sql`; tracked migration `supabase/migrations/20260728153000_ledger_reimbursement_workflow.sql`; matching validation, smoke, storage, and rollback artifacts. Confirm migration-history absence before delivery. | Keep `FINANCE_REIMBURSEMENT_ENABLED=false` or unset. | After Attendance and finance: read-only pre-run (0 rows mutated), then explicit approval before the package's first mutation; forward counts must equal the package pre-run expectations. | Stop on count drift, public storage, RLS/grant failure, legacy salary mutation, hard delete, idempotency failure, or payroll-source regression. | Retain migration history, pre/post-run, private Storage/RLS, authorization, count and smoke PASS. Rollback: `supabase/rollbacks/20260728153000_ledger_reimbursement_workflow_rollback.sql`; export and separate approval required. |
| Payroll | `READY_FOR_LOCAL_OPERATOR` | PR #80, `6090ace`; package `20260728100414`. | `supabase/drafts/payroll/20260728100414_pre_run.sql`, tracked migration `supabase/migrations/20260728100414_immutable_monthly_payroll_settlement.sql`, matching validation, smoke, and rollback. Confirm migration-history absence before delivery. | Keep `PAYROLL_SETTLEMENT_ENABLED=false` or unset. | Attendance and Facility PASS → read-only pre-run (0 rows mutated) → explicit mutation approval → protected delivery → validation/RLS/authorization → explicit first official month → smoke. Forward counts must equal package expectations. | Stop on legacy-row drift, own-row isolation failure, unauthorized execution, duplicates, mutable originals, missing audit provenance, or unspecified first month. | Retain migration history, pre/post validation, RLS/grants, first-month decision, authorization, immutable/audit, and smoke PASS. Rollback: `supabase/rollbacks/20260728100414_immutable_monthly_payroll_settlement_rollback.sql`; export and destructive-rollback approval required. |
| Email-history safe UI/read slice | `READY_FOR_PROTECTED_REVIEW` | Preparation commit supplied as `da8db344611d33635d94154e034ee3971a93cd71`; merged repository equivalent is PR #104, `8787e21`. No hosted PR URL is claimed. | `docs/email-history-business-decision-package.md`; no migration prerequisite for this bounded read/UI slice. | Keep `EMAIL_DELIVERY_ENABLED=false` or unset. | Protected review of field projection, exact-count pagination, bounded search, stale-response/detail handling, controlled errors, and duplicate-delete protection; expected production rows affected: 0. | Stop on actionable review findings, validation failure, or any attempt to infer approval for schema, RLS, archive, deletion, or retry behavior. | Retain protected checks/review outcome. Code rollback is the reviewed commit revert; no database rollback applies. |
| Email-history schema/RLS/archive/retry | `BLOCKED_BY_BUSINESS_DECISION` | No implementation PR or approved commit. | `docs/email-history-business-decision-package.md`; no migration is approved or prepared for execution. | Keep `EMAIL_DELIVERY_ENABLED=false` or unset. | Explicitly approve all 15 recorded business/security choices; expected affected rows before approval: 0. | Stop while any retention, deletion, permission, immutable-audit, identifier, pagination, retry, or idempotency choice is unresolved. | Required evidence is the signed decision record before design. No rollback exists because implementation and mutation are prohibited. |
| ERP transactional email live delivery | `BLOCKED_BY_DEPENDENCY` | PR #95 provides the default-disabled application boundary. | `docs/email-setup.md`; depends on protected review, approved server-only configuration, and explicit one-recipient smoke approval; no SQL migration prerequisite. | Keep `EMAIL_DELIVERY_ENABLED=false` or unset until the documented one-recipient smoke passes. | After dependencies and approval, stop before the first live send; expected live-send count: exactly 1 recipient. | Stop on missing/incorrect server configuration, recipient uncertainty, provider failure, PII/secrets in evidence, or absent smoke approval. | Retain redacted configuration, approval, one-recipient outcome, controlled-error and flag-state evidence. Roll back by disabling the flag and following provider/runbook reversal; never delete history as rollback. |
| Employee Account/Workspace | `READY_FOR_LOCAL_OPERATOR` | Application delivery is recorded in the existing roadmap; no new PR is claimed. | `docs/production-runtime-gate-operator-runbook.md` and the account/workspace entry in `docs/production-operator-sql-handoff.md`; confirm every referenced migration against history. | Keep account/workspace mutations disabled until its authorization gate passes. | Run linkage/catalog/grant fixtures in the registered dependency order; read-only checks affect 0 rows and any grant/revoke mutation must stop for separate approval with the runbook's exact count. | Stop on employee/Auth mismatch, unknown permission acceptance, cross-workspace access, grant drift, or fail-open behavior. | Retain linkage, known/unknown code, authorized/denied grant/revoke, RLS and fail-closed evidence; use the package-specific rollback registered in the SQL handoff. |
| Facility evidence | `READY_FOR_LOCAL_OPERATOR` | PR #83 plus tracked migration `20260723120000`. | `docs/facility-employee-production-compatibility.md`; `supabase/validation/20260727_facility_employee_compatibility_audit.sql`; migration/validation/rollback `20260723120000_facility_status_code_*`. Confirm history before any conditional forward. | Keep `FACILITY_ACTIVE_STATE_ENABLED=false` or unset. | Run read-only compatibility/fixtures first (0 rows mutated); stop before any conditional approved mutation, whose count must match the runbook. | Stop on missing/duplicate codes, active-state mismatch, authorization/RLS failure, count drift, or Attendance regression. | Retain history, compatibility audit, active/inactive, RLS/authorization and Attendance smoke evidence. Rollback: `supabase/rollbacks/20260723120000_facility_status_code_rollback.sql`. |
| Dashboard fixtures | `READY_FOR_LOCAL_OPERATOR` | Dashboard application status is preserved; no activation PR is claimed. | `docs/core-erp-functional-stabilization-report.md` and Dashboard fixture checklist in `docs/production-runtime-gate-operator-runbook.md`; source packages must pass first. | No Dashboard-specific flag; dependent finance, Payroll, and Attendance flags stay disabled. | Retain empty, populated, denied, and error/retry fixtures; expected affected rows: 0. | Stop if evidence requires inventing/mutating production data, exposes raw errors, or disagrees with an authoritative source. | Retain redacted read-only fixture and retry evidence. No data rollback applies because fixtures must not be created. |

### Consolidation corrections

- PR #100 and PR #103 are merged in this repository history; they are not
  pending. PR #103 prepares but does not execute the finance RPC.
- The Attendance cancellation migration ID is `20260730024246`; the separate
  recovery-RLS migration is `20260715073600` and must never be replayed when it
  already appears in migration history.
- The superseded Ledger/storage row in the SQL registry now points to the
  approved `20260728153000` package instead of the older blocked draft.
- All named flags remain false/unset. No production row inspection, SQL/RPC,
  deployment, live email, or automatic merge occurred during consolidation.

## 2026-07-31 post-PR #100 Cloud reconciliation

The repository baseline is `b8a8bfb` (`fix(attendance): align stale cancellation
legacy-total guards (#100)`), the merged PR #100 state. The Cloud task branch is
clean and points directly at that baseline; this checkout does not expose local
`main` or `origin/main` refs, so commit identity—not an unavailable remote ref—is
the reconciliation proof.

PR #100 changed only the Attendance cancellation draft pre-run, guarded forward,
rollback, operator runbook, and focused package test. It did not change
`supabase/migrations/`; the existing tracked cancellation migration
`20260730024246_attendance_cancellation_audit.sql` remains unchanged. Both the
read-only target predicate and both guarded forward predicates accept each
provisional total only when it is `NULL` or exactly zero. Any non-zero
`total_hours` or `total_salary` therefore fails the exact-one target guard and
blocks mutation.

Attendance stale-row cancellation is `READY_FOR_LOCAL_OPERATOR`. No pre-run,
production-row inspection, forward SQL, post-run, package validation,
authenticated Facility/Attendance fixture, runtime-flag change, deployment, or
merge was performed by this Cloud reconciliation. Keep
`ATTENDANCE_RECOVERY_ENABLED` false or unset. The deferred local sequence is:

1. rerun the updated read-only pre-run;
2. confirm exactly one target row;
3. confirm both provisional totals are only zero or `NULL`;
4. run the guarded forward exactly once;
5. run the post-run;
6. run package validation;
7. perform production Staff/Admin smoke.

The 20-item Cloud classification below was re-scanned after applying the user's
priority order. Project/Task, Ledger/Reimbursement, Payroll UI, transactional
email, Account/Permission, Employee Detail, shared stabilization, and Dashboard
application scopes are preserved as complete or operator-gated because the
approved implementations and regression seams already exist. No new concrete
repository defect was found. Consequently no item is currently
`SAFE_CLOUD_WORK_AVAILABLE`; Attendance and the database-dependent packages are
operator-only, Phase Templates and Employee Profile still require business or
security decisions, and broad SaaS/release phases remain dependency-blocked.

## 2026-07-30 Attendance current-shift regression

Fresh production evidence invalidated the prior Attendance application-complete
claim. The Staff page treated a historical unfinished `attendance` row as
today's active shift, displayed an unbounded duration and three provisional
shifts, and did not visibly transition after the attempted checkout.

The repository application correction is `APPLICATION_COMPLETE`: current shift state is explicit,
previous-date open rows are read-only operator warnings, GPS is check-in-only,
successful mutations return and apply persisted state before background refresh,
completed records alone contribute shift units, and the primary action is
compact. Repository validation and the exact recovery boundary are recorded in
[attendance-current-shift-state-regression.md](attendance-current-shift-state-regression.md).

No SQL, runtime activation, production mutation, deployment, Facility Fixture 4
PASS, Facility Fixture 5, or Attendance Gate 2 continuation is claimed. The
existing stale row is `READY_FOR_OPERATOR` under the prepared Attendance
recovery package; `ATTENDANCE_RECOVERY_ENABLED` remains false or unset.

**Reconciled:** 2026-07-29
**Repository baseline:** `bb3f431` (`docs: prepare phase template decision package (#91)`)
**Scope:** repository evidence only. This reconciliation did not execute SQL/RPC, enable a runtime flag, deploy, merge, begin SaaS UI work, or inspect GitHub comments.

## Status contract

This roadmap uses only the following statuses:

- `COMPLETE`: application code, database schema/RPC, runtime activation, and required verification are complete.
- `APPLICATION_COMPLETE`: application code and tests are complete, but no production capability is claimed active.
- `READY_FOR_OPERATOR`: the reviewed forward, rollback, and validation package is complete and ready for the approved operator workflow.
- `LIVE_OPERATOR_VERIFICATION_REQUIRED`: production read-only, migration-history, fixture, smoke, or post-run evidence remains outstanding.
- `OPERATOR_PRODUCTION_VERIFICATION_REQUIRED`: repository-safe work is complete and the named live gate can advance only through retained operator production evidence. This status never implies production PASS or runtime activation.
- `RUNTIME_FLAG_DISABLED`: the application and package boundary exists, but its server runtime flag must remain false/unset.
- `BLOCKED_BY_DEPENDENCY`: work cannot safely advance until a named preceding gate passes.
- `BLOCKED_BY_BUSINESS_DECISION`: an approved business or security contract is required before implementation or delivery can advance.
- `DEFERRED`: intentionally outside the current execution sequence.
- `NOT_STARTED`: approved work has not begun.
- `SUPERSEDED`: replaced by a named roadmap item or authority and must not be reopened independently.

Repository presence is not production proof. A migration, draft SQL file, RPC definition, or passing static test does not by itself make a database-dependent feature `COMPLETE`.

## Cloud execution classification

This table is the scheduling authority for the current Cloud continuation. It classifies every roadmap item using only the five requested execution dispositions. `READY_FOR_OPERATOR` includes items whose application work is complete but whose production evidence, protected migration delivery, runtime activation, or live smoke checks belong to an operator. `COMPLETE` means no remaining work exists inside that roadmap item's approved repository scope; it does not promote a linked operator gate to production PASS.

| Roadmap item | Cloud classification | Reason |
|---|---|---|
| 1. Project Membership | `READY_FOR_OPERATOR` | Application and regression scope is complete, including the canonical read-model summary and Project Detail membership display; retained production role and cancelled-project fixtures remain operator evidence. |
| 2. Project authorization | `READY_FOR_OPERATOR` | Server authorization is implemented; production membership/RLS fixtures remain operator evidence. |
| 3. Project Detail | `COMPLETE` | The approved core detail, state, retry, accessibility, copy, and responsive scope is complete; linked gated mutations remain classified separately. |
| 4. Project atomic create | `READY_FOR_OPERATOR` | The application boundary and complete operator package exist; the runtime flag stays false. |
| 5. Phase Workflow | `READY_FOR_OPERATOR` | The reviewed package and compatibility coverage exist; protected delivery and retained live evidence remain. |
| 6. Phase status mutation | `READY_FOR_OPERATOR` | Migration and validation artifacts exist; activation depends on the operator-verified foundation. |
| 7. Child Task CRUD | `READY_FOR_OPERATOR` | Approved application CRUD is complete; atomic create delivery and smoke evidence remain operator-only. |
| 8. Task comments/activity | `READY_FOR_OPERATOR` | Disabled/error behavior and the complete SQL/RPC/RLS package exist; delivery and activation remain operator-only. |
| 9. Facility directory | `READY_FOR_OPERATOR` | Repository regression is closed; compatibility, RLS, and production fixtures remain operator-only. |
| 10. Attendance | `READY_FOR_OPERATOR` | Preserve `OPERATOR_PRODUCTION_VERIFICATION_REQUIRED`; Gate 2 has no further safe Cloud implementation. |
| 11. Employee Account/Workspace | `READY_FOR_OPERATOR` | Application presentation and server boundaries are complete; catalog/linkage/grant fixtures remain operator evidence. |
| 12. Ledger/Reimbursement | `READY_FOR_OPERATOR` | The approved application and complete package `20260728153000` exist; Storage/RLS review, delivery, and smoke evidence remain operator-only. |
| 13. Payroll | `READY_FOR_OPERATOR` | The approved disabled application UI and immutable-settlement package exist; first-month configuration, delivery, fixtures, and activation remain operator-only. |
| 14. Dashboard | `READY_FOR_OPERATOR` | Approved error/retry behavior is complete; empty/populated/denied production fixtures remain operator evidence. |
| 15. Functional stabilization | `COMPLETE` | All approved safe application defect, loading, retry, submission, targeted-refresh, and regression work is complete. |
| 16. Runtime gate readiness | `READY_FOR_OPERATOR` | All seven packages are inventoried and default-disabled; live evidence and activation remain operator-only. |
| 17. Phase Templates | `READY_FOR_OPERATOR` | Production migration, post-validation, and deployment passed. Runtime activation and any bounded live smoke require separate approval; the flag remains false/unset. |
| 18. SaaS UI foundation | `COMPLETE` | Approved Option A is complete: shared Admin shell, semantic shell tokens, Vietnamese vocabulary, responsive navigation, breadcrumbs, command menu, and server-derived permission-aware links. |
| 19. Broad SaaS UI re-skin | `BLOCKED_BY_DEPENDENCY` | Operational boundaries and runtime evidence remain unresolved. |
| 20. Production hardening | `BLOCKED_BY_DEPENDENCY` | Stabilized production capabilities and an approved UI scope must precede release hardening. |

Items 17 and 18 have no remaining safe Cloud implementation work. Phase
Templates is `READY_FOR_OPERATOR` only for separately approved runtime
activation and bounded live smoke. The approved Item 18 Option A foundation is
complete; Item 19 broad re-skin remains blocked by unresolved operational gates.

### Employee Detail and Employee Profile disposition

- Employee Detail seven-tab application: `APPLICATION_COMPLETE` at completion commit `298fabb`; repository validation: `PASS`.
- Employee Profile schema extension: `BLOCKED_BY_BUSINESS_DECISION`. Package `20260729_employee_profile_extension` remains draft-only and production migration is `NOT_EXECUTED`.
- Employee audit/operator package: `READY_FOR_OPERATOR` for review only. Preserve its pre-run, forward, post-run, rollback, RLS/audit, and validation artifacts without promotion or execution.
- Required decisions: final field semantics/nullability; per-field Admin read/edit; per-field Staff own-profile read/edit; sensitive-field visibility; audit field allowlist; audit retention period; storage of old/new sensitive values; and hard-delete versus archive-only audit retention.
- No production SQL, authenticated production smoke, runtime flag activation, deployment, or merge occurred in this continuation.

The 2026-08-21 production-direct exception completed only the Phase Template
migration delivery. The non-production fixture remains unexecuted and every
other operator/fixture boundary remains unchanged.
Attendance Gate 2 remains operator-only, Task Assignment fixtures still require
a safe non-production database, Employee Profile still requires its eight
business/security decisions, and the SaaS UI phases retain their dependency
blockers.

## Reconciled roadmap

The order below preserves the functional roadmap sequence. Dependency corrections are explicit in **Remaining gate** and in the runtime matrix; they do not duplicate a feature as a second phase.

| Roadmap item | Previous status | Verified status | Evidence | Remaining gate | Next action |
|---|---|---|---|---|---|
| 1. Project Membership | `APPLICATION_COMPLETE` | `LIVE_OPERATOR_VERIFICATION_REQUIRED` | Membership schema/backfill history and server management/authorization boundaries exist. Project Detail consumes the canonical membership summary through `ProjectMembershipSection.tsx`; stable-ID authorization and display behavior are covered by the membership authorization, management, read-model, and display tests. | Production owner/manager/contributor/read-only/cancelled-project fixtures have not been retained as PASS evidence. | Operator runs the membership smoke fixtures in the [production runbook](production-runtime-gate-operator-runbook.md); do not recreate the completed application slice. |
| 2. Project authorization | `APPLICATION_COMPLETE` | `LIVE_OPERATOR_VERIFICATION_REQUIRED` | Server authorization distinguishes session, employee, membership, dependency, permission, and cancelled-project outcomes in `services/server/projectMembershipAuthorization.ts`; Project Read RLS was recorded as delivered, with some fixture denials deferred. | Verify the remaining production membership/RLS authorization fixtures read-only. | Record operator evidence through the [production runbook](production-runtime-gate-operator-runbook.md); no application reimplementation. |
| 3. Project Detail | `APPLICATION_COMPLETE` | `APPLICATION_COMPLETE` | Core-first loading, server project code, phase metadata, targeted section retries, accessibility/copy slices, and operational-state tests are present in `app/admin/projects/[projectId]/page.tsx`, `tests/project-detail-operational-state.test.ts`, and `tests/project-detail-stepper.test.ts`. | Gated phase/task/comment mutations remain governed by their own linked roadmap items; they are not duplicate Project Detail work. | Preserve this slice; verify linked operator gates rather than scheduling Project Detail again. |
| 4. Project atomic create | `APPLICATION_COMPLETE` | `RUNTIME_FLAG_DISABLED` | Server orchestration and compatibility tests exist; pre-run, forward, post-run, validation, rollback, and backfill artifacts are prepared under `supabase/drafts/20260728_project_creation_atomic_*` and `supabase/drafts/20260721_project_creation_atomic_*`. | Dependencies and RPC privileges/atomicity must pass operator delivery and smoke tests; `PROJECT_WORKFLOW_ATOMIC_CREATE_ENABLED` remains false/unset. | Follow this gate's card in the [activation matrix](runtime-gate-activation-matrix.md) and [production runbook](production-runtime-gate-operator-runbook.md). |
| 5. Phase Workflow | `APPLICATION_COMPLETE` | `LIVE_OPERATOR_VERIFICATION_REQUIRED` | Normalized workflow foundation forward/rollback/validation/review artifacts are complete under `supabase/drafts/20260718_phase_workflow_foundation_*`; read-only compatibility and rollout tests exist. | Confirm migration history or deliver through the approved path, then retain post-run object/count/RLS and legacy-read evidence. Foundation flag remains false until PASS. | Operator executes the Phase Workflow foundation card in the [activation matrix](runtime-gate-activation-matrix.md) via the [production runbook](production-runtime-gate-operator-runbook.md). |
| 6. Phase status mutation | `READY_FOR_OPERATOR` | `LIVE_OPERATOR_VERIFICATION_REQUIRED` | Transition validator, membership authorization, status route, promoted migration `supabase/migrations/20260727044729_phase_status_dependency.sql`, validation, pre-run, and rollback artifacts exist with focused tests. | Foundation must be active; migration-history, authorization, dependency, audit, cancelled-project, and post-run checks must PASS. `PHASE_STATUS_MUTATION_ENABLED` remains false. | Operator follows the phase-status card in the [activation matrix](runtime-gate-activation-matrix.md) and [production runbook](production-runtime-gate-operator-runbook.md). |
| 7. Child Task CRUD | `APPLICATION_COMPLETE` | `RUNTIME_FLAG_DISABLED` | Normalized task read/edit/status/cancel UI and server contracts exist in `services/server/taskAssignmentFoundation.ts` and project task routes; regression coverage includes `tests/task-assignment-foundation.test.ts` and `tests/task-detail-subtask-binding.test.ts`. | Atomic task-create RPC delivery, privilege validation, atomicity and authorization smoke tests remain; `TASK_ASSIGNMENT_ATOMIC_CREATE_ENABLED` stays false. | Use the exact task-create package in the [activation matrix](runtime-gate-activation-matrix.md) and [production runbook](production-runtime-gate-operator-runbook.md); do not reschedule CRUD implementation. |
| 8. Task comments/activity | `APPLICATION_COMPLETE` | `RUNTIME_FLAG_DISABLED` | Bounded timeline/comment boundary and tests exist in `services/server/projectActivity.ts`, `app/admin/projects/[projectId]/ProjectTimelineSection.tsx`, and `services/projectActivity.test.ts`; full pre/forward/post/rollback artifacts exist under `supabase/drafts/20260728_task_comments_activity_*`. | Operator must deliver and validate immutable history, RLS, actor derivation, bounded reads, and cross-project denial; `TASK_COMMENTS_ACTIVITY_ENABLED` stays false. | Follow the comments/activity gate in the [activation matrix](runtime-gate-activation-matrix.md) and [production runbook](production-runtime-gate-operator-runbook.md). |
| 9. Facility directory | `APPLICATION_COMPLETE` | `LIVE_OPERATOR_VERIFICATION_REQUIRED` | Facility and Employee reads now use the authorized request session instead of requiring a privileged secret; legacy ID/code/name resolution, resilient in-page failures, disabled mutations, focused tests, the tracked status/code migration, and a draft-only scoped read-RLS package exist. The 2026-07-28 focused regression covered Employee List/Detail, Facility List/CRUD, Employee ↔ Facility mapping, legacy values, error/retry states, permissions, navigation, and API contracts with 88 focused assertions passing (`FACILITY_DIRECTORY_REGRESSION_PASS`). | Production compatibility/RLS audit, migration-history/post-run validation, authorized/denied directory fixtures, assigned-facility and inactive-exclusion smoke tests remain; `FACILITY_ACTIVE_STATE_ENABLED` stays false. | Application work is closed and the remaining gate is deferred to the production operator. The operator follows the exact order in [the Facility compatibility report](facility-employee-production-compatibility.md), beginning with read-only audit and running the draft RLS forward only after approval and only if required. |
| 10. Attendance | `APPLICATION_COMPLETE` | `PRODUCTION_CORRECTION_COMPLETE_SMOKE_REQUIRED` | Attendance application work and repository validation are complete. The approved stale-row forward committed once; post-run and package-wide validation passed; exactly one cancelled row and immutable audit event ID `1` are retained with no Payroll reference or duplicate state. Read-only production runtime verification also passed on the approved main commit with recovery disabled. | Dedicated test-fixture provisioning and authenticated production Staff/Admin smoke remain. `ATTENDANCE_RECOVERY_ENABLED` stays false until that documented smoke passes and any later activation receives separate approval. | Do not replay the forward or run rollback. The operator first obtains fixture-provisioning approval, then performs only the remaining smoke through the [activation matrix](runtime-gate-activation-matrix.md) and [production runbook](production-runtime-gate-operator-runbook.md). |
| 11. Employee Account/Workspace | `APPLICATION_COMPLETE` | `LIVE_OPERATOR_VERIFICATION_REQUIRED` | Server-derived account/workspace/preset/permission management and tests exist; reviewed permission catalog forward/validation/rollback artifacts are registered in the operator handoff. | Verify employee/Auth linkage, catalog delta, known/unknown codes, grant/revoke, and fail-closed fixtures before enabling mutations. | Operator runs the account/workspace package from the [production runbook](production-runtime-gate-operator-runbook.md); preserve the completed application UI. |
| 12. Ledger/Reimbursement | `APPLICATION_COMPLETE` | `READY_FOR_OPERATOR` | Approved executor/beneficiary, reimbursement status, server actor/audit, no-delete, idempotency, payroll-source, RLS, attachment metadata, migration and operator packages are complete under identifier `20260728153000`. | Protected-main migration delivery, private Storage/RLS review, post-run authorization/smoke evidence, and separate runtime approval remain. | Operator follows package 8 in the SQL handoff; keep `FINANCE_REIMBURSEMENT_ENABLED` false/unset and preserve every legacy salary row. |
| 13. Payroll | `BLOCKED_BY_BUSINESS_DECISION` | `READY_FOR_OPERATOR` | Approved shift boundaries, attendance aggregation, immutable settlement/adjustment/audit RPCs, own-salary and admin confirmation views, authorization/RLS/grants, runtime gating, and the complete operator package are implemented in `services/server/payroll.ts`, Payroll routes/pages, migration `20260728100414`, and focused regression tests. | Production pre-run, protected-main migration delivery, post-run validation, explicit first-month configuration, permission fixtures, smoke tests, and runtime activation remain operator-only. `PAYROLL_SETTLEMENT_ENABLED` stays false/unset. | Operator follows the Payroll package in the SQL handoff; no historical settlement/backfill, live mutation, flag enablement, deployment, or merge is authorized here. |
| 14. Dashboard | `APPLICATION_COMPLETE` | `LIVE_OPERATOR_VERIFICATION_REQUIRED` | Server-owned paid-ledger DTO, visible failure, and in-app retry are implemented and covered by `tests/admin-dashboard-dto.test.ts`. | Authorized production fixtures for empty, populated, denied, and error ledger states have not been retained as PASS evidence. | Operator performs the Dashboard read-only smoke checks in the [production runbook](production-runtime-gate-operator-runbook.md); do not redesign it in this task. |
| 15. Functional stabilization | `BLOCKED_BY_DEPENDENCY` | `APPLICATION_COMPLETE` | The current journey matrix and safe application fixes are recorded in [the functional stabilization report](core-erp-functional-stabilization-report.md). Payroll request ordering, duplicate-submit feedback, and Retry state are covered by `tests/payroll-immutable-settlement.test.ts`. | Live operator verification/runtime activation remains for Account, Facility, Attendance, Project Workflow, Child Task create, Comments/Activity, Ledger/Reimbursement, Payroll, and Dashboard. | Safe repository work is complete. Continue with item 16 operator evidence; do not infer any gate active. |
| 16. Runtime gate readiness | `READY_FOR_OPERATOR` | `READY_FOR_TEST_FIXTURE_PROVISIONING_APPROVAL` | All seven server-owned gates, artifacts, dependencies, smoke tests, activation prerequisites, rollback triggers, and default-false tests are owned by the [activation matrix](runtime-gate-activation-matrix.md) and [production runbook](production-runtime-gate-operator-runbook.md). Attendance stale-row correction, post-run, and package validation are `PASS`; read-only production runtime verification passed for commit `e2090766cd6d9193f43ed2006657859b9251647e` with recovery `disabled`; audit event ID `1` is retained. Employee persistence separately records `EMPLOYEE_PROFILE_PERSISTENCE_PASS`. | Attendance requires a dedicated zero-rate test fixture before authenticated Staff/Admin smoke. | **Exact next Attendance gate:** obtain `READY_FOR_TEST_FIXTURE_PROVISIONING_APPROVAL`, then perform production Staff/Admin smoke. Keep `ATTENDANCE_RECOVERY_ENABLED=false`; forward replay and rollback are not authorized. |
| 17. Phase Templates | `SAFE_CLOUD_WORK_AVAILABLE` | `PRODUCTION_MIGRATION_PASS / RUNTIME_FLAG_DISABLED` | PR #177 merged as `0f3fe87`; the migration applied exactly once; post-validation, source-count preservation, Vercel production deployment, and runtime-error scan passed. | `PHASE_TEMPLATES_ENABLED` stays false/unset. Non-production fixture remains `NOT_EXECUTED`; runtime activation and live smoke require separate approval. | Preserve the production foundation and stop at `READY_FOR_OPERATOR`; do not seed, create a production fixture, or activate the flag without a new approval. |
| 18. SaaS UI foundation | `NOT_STARTED` | `APPLICATION_FOUNDATION_COMPLETE` | Approved Option A extracts the shared Admin shell, centralizes reusable Vietnamese shell labels and navigation definitions, resolves navigation permissions server-side with explicit DENY precedence, adds responsive authorized quick navigation, and records semantic shell tokens. Evidence: [SaaS UI foundation result](saas-ui-foundation-result.md). | No Item 18 runtime or database gate remains. Light-theme rollout and page-level visual migration were not approved in this bounded slice. | Preserve the foundation. Continue only after Item 19 broad re-skin receives an explicit affected-journey scope and its operator dependencies pass. |
| 19. Broad SaaS UI re-skin | `BLOCKED_BY_DEPENDENCY` | `BLOCKED_BY_DEPENDENCY` | The stabilization report explicitly blocks broad redesign while operational boundaries remain unresolved. | Every affected stabilization journey and runtime gate must have the required retained evidence, and the foundation scope must be approved. | Keep broad re-skin blocked; do not reinterpret completed functional polish as a new re-skin slice. |
| 20. Production hardening | `NOT_STARTED` | `BLOCKED_BY_DEPENDENCY` | `SETUP-CODEX-ERP.md` defines performance, accessibility, production build, monitoring, and release-readiness criteria. Existing application slices have local regression/build coverage but no completed release-hardening phase. | Depends on stabilized production capabilities and the approved UI scope; deployment remains a separate approval gate. | Begin only after stabilization and the approved UI phase; do not deploy or merge as part of roadmap reconciliation. |

## 2026-07-29 Employee Profile persistence closure

`EMPLOYEE_PROFILE_PERSISTENCE_PASS`: authenticated production smoke verified Admin updates and hard-refresh readback without changing omitted fields, plus Staff phone and bank updates limited to the authenticated employee. `public.employees` is the authoritative source and both workspaces use the same persistence/readback contract. Mutation success remains distinct from optional enrichment/readback warnings, and workspace notification isolation passed. The Employee Profile persistence incident is **CLOSED**; no SQL, RLS broadening, or runtime flag change was required.

Roadmap reconciliation advances Item 16 to the exact next incomplete item: **Gate 2, Attendance recovery**. Repository-safe review and regression work is allowed; production SQL, runtime activation, and a live PASS claim remain operator-only.

### Attendance Gate 2 repository-safe checkpoint

The normal Staff POST route remains independent from `ATTENDANCE_RECOVERY_ENABLED`: it derives the authenticated employee and server time, inserts check-in, and updates only that employee's open record on check-out. Only Admin recovery is flag-gated, so false/unset preserves normal Staff attendance and read-only Admin use.

The existing pre-run, tracked forward migration, post-run validation, rollback, authorization/RLS, runtime matrix, and smoke runbook were reviewed. The pre-run now checks every required relation and helper, including `shifts` and `current_employee_id()`. Post-run validation now reports helper availability and an explicit zero-row `missing_policy` result. Focused regression coverage binds these artifacts to own-row Staff access, Admin view/manage permissions, non-membership authority, RLS-preserving rollback, and default-disabled recovery.

No further safe Attendance Cloud implementation remains. Attendance application work is `APPLICATION_COMPLETE`, repository validation is `PASS`, and the read-only production runtime verification is `PASS` for the approved main commit with `ATTENDANCE_RECOVERY_ENABLED` normalized to `disabled`. No production SQL or runtime activation occurred, and no live Attendance smoke PASS is claimed.

The remaining operator sequence is exact: (1) verify migration history and do not replay a recorded migration, (2) run the registered Attendance Gate 2 read-only pre-run, (3) retain the registered post-run evidence, (4) obtain dedicated test-fixture provisioning approval and provision only the documented zero-rate fixture, (5) perform authenticated production authorization and smoke checks for own-row Staff access plus authorized and denied Admin fixtures, and (6) keep `ATTENDANCE_RECOVERY_ENABLED=false` until every artifact and check passes.

## 2026-07-28 Payroll settlement checkpoint

Roadmap item 13 is now `READY_FOR_OPERATOR`. The approved contract is implemented as an application and delivery slice: a completed attendance row contributes one to three shifts at the official 180/360-minute boundaries; salary derives from snapshotted worked time and hourly rate; each employee/month has one immutable settlement; corrections are immutable revision rows with server-derived actor/time; and ACTIVE Staff Workspace employees receive only their own salary projection without admin audit details. The first settlement month remains empty until an authorized operator configures it explicitly.

`PAYROLL_SETTLEMENT_ENABLED` must remain false/unset. No SQL/RPC was executed, no historical settlement was generated, no legacy salary/attendance row was rewritten, and no live flag, deployment, or merge occurred. The remaining action is the operator sequence registered in `docs/production-operator-sql-handoff.md`.

**Exact next roadmap item:** Roadmap item 12, Ledger/Reimbursement, remains the earlier incomplete item in roadmap order and is still `BLOCKED_BY_BUSINESS_DECISION`. If that finance/security contract is not approved, there is no additional safe application item; proceed only with retained operator evidence for already packaged gates and do not begin the SaaS UI re-skin.

## 2026-07-28 Facility regression and Attendance continuation checkpoint

`FACILITY_DIRECTORY_REGRESSION_PASS`: the focused repository regression passed without an application regression. The check was intentionally limited to Employee List, Employee Detail, Facility List, Facility CRUD, Employee ↔ Facility mapping, legacy facility values, error/retry states, permissions, navigation, and API contracts. No runtime flag was enabled and no SQL was executed.

Roadmap item 10 Attendance was then resumed without restarting either completed application slice. The safe application review completed explicit in-page retry, visible current-open-shift context, a prior-date stale-shift warning, and a synchronous submission lock that closes the gap before React commits disabled state. Staff access, check-in/out, history, facility display, calculation, permission, API, and default-disabled recovery contracts remain covered and independent from Project Membership. Attendance has therefore reached `LIVE_APPROVAL_REQUIRED`: retained Facility production PASS evidence, Attendance RLS/authorization smoke evidence, and any later flag activation belong to the operator workflow and remain prohibited in this run.

The isolated `npm run build` continuation completed with exit code 0 after compilation, lint/type validation, page-data collection, static generation, and page optimization. The earlier termination is therefore classified as a Codex Cloud timeout/resource termination rather than a Node process termination or an application build error. Attendance remains `APPLICATION_COMPLETE` with `OPERATOR_PRODUCTION_VERIFICATION_REQUIRED`; this build result does not claim production activation. `FACILITY_ACTIVE_STATE_ENABLED=false` and `ATTENDANCE_RECOVERY_ENABLED=false` remain the required runtime state.

## Next safe roadmap item

Facility Directory and Attendance are no longer active repository work. Their application slices are closed; Facility remains `LIVE_OPERATOR_VERIFICATION_REQUIRED` and Attendance Gate 2 is `OPERATOR_PRODUCTION_VERIFICATION_REQUIRED`. Their remaining gates are deferred to the production operator. `FACILITY_ACTIVE_STATE_ENABLED=false` and `ATTENDANCE_RECOVERY_ENABLED=false` remain mandatory until the operator retains the required PASS evidence.

Applying the required skip rule to production SQL, authenticated production sessions, runtime activation, business approval, and deployment-only evidence leaves **no currently executable safe Cloud roadmap item**. The exact next incomplete item remains **Item 16, Gate 2 — Attendance recovery**, but it is operator-only. Items 12 and 13 are repository-complete packages awaiting operator delivery; items 17–19 remain approval- or dependency-blocked. This continuation therefore does not invent Attendance work, reopen Employee Profile, or jump ahead to SaaS UI or production hardening.

The exact next operational action is the Attendance operator sequence above. The next business action is approval of the bounded [Phase Template decision package](phase-template-business-decision.md); this planning package does not reopen Attendance or authorize Phase Template implementation. New Cloud application work becomes eligible only after retained evidence or an approved scope makes a later dependency-blocked item safe. The bounded scope/dependency boundary for any SaaS UI foundation also remains undecided, and broad re-skin remains blocked. Until then, no SQL, runtime activation, deployment, merge, speculative application work, or SaaS UI re-skin is authorized.

## Seven runtime gates

The authoritative inventory, dependencies, package paths, activation prerequisites, and rollback triggers for all seven gates live in [the runtime-gate activation matrix](runtime-gate-activation-matrix.md). Exact operator commands, evidence capture, smoke tests, monitoring, flag changes, and rollback procedure live in [the production runtime-gate operator runbook](production-runtime-gate-operator-runbook.md).

1. `FACILITY_ACTIVE_STATE_ENABLED`
2. `ATTENDANCE_RECOVERY_ENABLED`
3. `PHASE_WORKFLOW_FOUNDATION_ENABLED`
4. `PHASE_STATUS_MUTATION_ENABLED`
5. `TASK_COMMENTS_ACTIVITY_ENABLED`
6. `PROJECT_WORKFLOW_ATOMIC_CREATE_ENABLED`
7. `TASK_ASSIGNMENT_ATOMIC_CREATE_ENABLED`

Facility/Attendance and Project Workflow are independent roots. Within Project Workflow, Phase foundation precedes Phase status and Comments/Activity; Comments/Activity precedes the two sibling atomic-create gates. This dependency link prevents the completed Project Detail and Child Task application slices from being scheduled again.

## SaaS UI decision

- **Scoped SaaS foundation:** not yet approved for implementation in this roadmap state. A later tightly scoped foundation may be safe for journeys already classified functional, but only after its dependency boundary is explicit and does not cover unresolved operational contracts.
- **Broad SaaS re-skin:** remains `BLOCKED_BY_DEPENDENCY` until functional stabilization reaches final PASS.
- **Current execution boundary:** Facility and Attendance verification is deferred to the production operator. The repository scan reaches the Ledger/Reimbursement business-decision gate and does not begin a SaaS slice.

## Historical status normalization

Earlier batch numbers, corrective slices, and “Phase 1–5 Project Workflow Completion” entries are commit/history labels, not parallel roadmap items. Their delivered application work is incorporated into items 1–16 above and must not be reopened or scheduled independently. The old Phase Template SQL proposal is `DEFERRED` and non-executable; the [approved specification](phase-template-approved-specification.md) now owns scope, permissions, lifecycle, seeds, and compatibility. Phase Templates are ready only for read-only schema preflight. The earlier broad UI-polish phase is `SUPERSEDED` by items 17 and 18. Commit history remains the immutable implementation narrative; this document is the current scheduling authority.

## Rollback

This is a documentation-only reconciliation. Roll back by reverting this document change. No application, schema, RLS, RPC, runtime configuration, production data, or deployment state changed.

## 2026-07-28 Ledger/Reimbursement completion checkpoint

Roadmap item 12 is now `READY_FOR_OPERATOR`. The approved contract is implemented through a default-disabled, server-owned reimbursement capability and migration `20260728153000`: executor/payer and beneficiary are separate, employee and external beneficiary representations coexist, null legacy beneficiaries display **Chưa xác định**, and no legacy salary row is inferred or rewritten. Staff submission and own-record reads are server/RLS constrained; approval, rejection, and payment require finance capabilities; server-derived immutable history, idempotency, no-hard-delete, payroll source identity, attachment metadata, and private-storage design are packaged.

`FINANCE_REIMBURSEMENT_ENABLED` must remain false/unset. No production SQL, storage mutation, runtime activation, legacy backfill, deployment, or merge occurred. The private `finance-evidence` bucket and its server-mediated signed-URL boundary require operator review and delivery before attachment upload is enabled; historical `bill_url` remains render-only compatibility.

**Exact next roadmap item:** Roadmap item 15, Functional stabilization. After the Ledger/Reimbursement operator package and existing operational gates retain PASS evidence, reconcile the 13-journey stabilization matrix to final PASS. Items 17–18 SaaS UI remain blocked and must not start.

## 2026-07-28 Functional stabilization completion checkpoint

Roadmap item 15 is `APPLICATION_COMPLETE`. The repository audit found one active Payroll client-state regression: concurrent month requests could resolve out of order and replace the selected month with stale data. Admin and Staff Payroll now ignore superseded responses; Admin settlement/adjustment actions expose a Vietnamese pending state while the synchronous lock blocks duplicate mutation, and both Payroll views disable Retry while the replacement request is active. Focused coverage was added without changing the approved Payroll calculation, permission, RPC, or immutable-settlement contract.

All safe roadmap application work is complete. This is not a claim that production capabilities are active. The runtime gates remain false/unset: `FINANCE_REIMBURSEMENT_ENABLED`, `FINANCE_ATTACHMENT_WRITES_ENABLED`, `PAYROLL_SETTLEMENT_ENABLED`, `FACILITY_ACTIVE_STATE_ENABLED`, `ATTENDANCE_RECOVERY_ENABLED`, `PHASE_WORKFLOW_FOUNDATION_ENABLED`, `PHASE_STATUS_MUTATION_ENABLED`, `PROJECT_WORKFLOW_ATOMIC_CREATE_ENABLED`, `TASK_ASSIGNMENT_ATOMIC_CREATE_ENABLED`, and `TASK_COMMENTS_ACTIVITY_ENABLED`. No SQL was executed, no flag was enabled, and no deployment or merge occurred.

**Exact next roadmap item:** Item 16 — Runtime gate readiness, specifically operator execution and retained PASS evidence beginning with the independent Gate 1 Facility verification sequence. Item 17 scoped SaaS UI foundation is `PARTIALLY_SAFE` for planning only on journeys already classified functional; implementation was not started. Item 18 broad SaaS UI re-skin remains blocked.

## 2026-07-29 — Employee completeness and transactional email foundation

The explicitly approved Cloud slice is `APPLICATION_COMPLETE`. Employee Detail now uses **Chưa cập nhật** for successfully loaded nullable values, keeps core data visible during optional enrichment failure, retains local retry/no reload, independent dirty-tab saves and read-only permission behavior, and exposes existing contact/banking columns without a schema change. The repository-backed field/permission/dependency classification is owned by [employee-field-inventory.md](employee-field-inventory.md).

ERP transactional email now has a default-disabled server SMTP gate, Admin-authorized single-recipient test action, preview, placeholder blocking, duplicate-submit protection, sanitized correlation/failure logging, and controlled result/toast states. Supabase Auth remains exclusively responsible for authentication mail. No secret, SQL, bulk/automatic send, runtime activation, deployment, or live email was performed. Production activation is `READY_FOR_OPERATOR` under [email-setup.md](email-setup.md).

**Exact next roadmap item:** Item 16, Gate 2 — Attendance recovery operator evidence. The audited stale-row cancellation package is `PACKAGE_READY_FOR_OPERATOR`; production target identity, the expected one-row result, SQL execution, and live PASS remain operator-evidence gated. `ATTENDANCE_RECOVERY_ENABLED` remains false/unset.

## 2026-07-29 — Employee Detail tab completeness clarification

All seven existing Employee Detail tabs were audited without moving domain fields into Overview. Existing project memberships/tasks, current-month attendance, assigned account role, banking, rate and permission sources are now represented in their owning tabs with isolated optional-query warnings and Retry. Unsupported personal/job/audit fields are `SCHEMA_EXTENSION_REQUIRED`; the unexecuted `20260729_employee_profile_extension` pre/forward/post/rollback/validation draft package is `READY_FOR_OPERATOR`. Payroll, reimbursement and Attendance recovery remain runtime/operator-gated and are not simulated.

**Exact next roadmap item:** operator/business review of the Employee Profile schema extension package. Production SQL remains prohibited until the draft semantics, RLS, sensitive-field visibility and audit retention are approved; afterward Item 16 Gate 2 Attendance evidence remains the next existing operational gate.

## 2026-07-29 — Employee Detail completion status reconciliation

The seven-tab Employee Detail application remains `APPLICATION_COMPLETE` and repository validation remains `PASS`; preserve completion commit `298fabb` and the documented tab ownership contract. The schema extension itself is `BLOCKED_BY_BUSINESS_DECISION`, while its non-executable audit/operator package is `READY_FOR_OPERATOR`. Production migration is `NOT_EXECUTED`.

The unresolved contract is deliberately explicit: (1) field semantics/nullability, (2) Admin per-field read/edit, (3) Staff own-profile per-field read/edit, (4) sensitive visibility, (5) audit allowlist, (6) retention period, (7) old/new sensitive-value storage, and (8) hard-delete versus archive-only audit retention. No draft SQL was executed or promoted, no authenticated production smoke ran, no runtime flag changed, and no deployment or merge occurred.

The continuation inspected the remaining roadmap classifications and found no item eligible as `SAFE_CLOUD_WORK_AVAILABLE`. Completed Project Detail, Child Task, Account presentation, Ledger/Reimbursement, Payroll UI, email foundation, loading/retry/empty-state, targeted-refresh, and duplicate-request slices remain closed absent new defect evidence. The exact next incomplete operational action remains operator-owned Attendance Gate 2; the exact next safe Cloud implementation item is **none until a blocker is resolved or new evidence identifies a repository defect**.

## 2026-07-30 — Admin loader stability remediation

Repository validation supplied new defect evidence: lint identified unstable effect dependencies in the transactional email and system-metadata loaders, plus an unbounded native VietQR image. The loaders now use stable callbacks and functional state updates, preserving the current preview/category without capturing stale selection state. The VietQR modal now provides explicit dimensions through the Next.js image boundary. Focused static regression coverage protects these three seams.

This application-only remediation does not reopen any completed business workflow or operator package. No SQL, production-row query, runtime flag change, environment change, email send, deployment, or merge occurred. Attendance Gate 2 remains the exact next operator action; after this newly evidenced defect was resolved, no further item is classified `SAFE_CLOUD_WORK_AVAILABLE`.

## 2026-07-31 — Staff Task loader resilience remediation

The current-state rescan supplied bounded Project/Task defect evidence: selecting the first project changed the Staff Task loader callback identity and caused a second initial request; failed manual refreshes still reported success; and repeated refresh clicks could overlap before React committed pending state. The application-only repair uses a functional project selection, a stable loader dependency, a synchronous refresh lock, controlled Vietnamese failure feedback, a persistent stale-data warning with Retry, and a visible pending state. Focused regression coverage protects the request and error-state contracts.

The supplied preparation commit `9bcacfa` is represented on the protected branch by PR #107 and merged repository commit `8836b25`; the remediation is therefore `COMPLETE_ON_MAIN`, not awaiting another hosted pull request. The merged repair removes the duplicate initial Staff Task fetch, prevents refresh false-success and overlapping refresh requests, and preserves stale visible task data when refresh fails. It does not change task assignment, transition, persistence, permission, authorization, or workflow business rules, and it does not reopen any operator package, completed task finding, or decision gate. No SQL, production-row inspection, runtime flag change, live email, deployment, or operator action occurred as part of the remediation delivery. Attendance stale-row cancellation and Finance atomic RPC remain `READY_FOR_LOCAL_OPERATOR`; Employee Profile schema extension, Phase Templates, and email history schema/RLS/archive/retry remain `BLOCKED_BY_BUSINESS_DECISION`. No further item is classified `SAFE_CLOUD_WORK_AVAILABLE`; stop at the existing operator/business-decision boundaries unless new repository or review evidence is supplied.

## 2026-08-01 — Attendance stale-row cancellation operator evidence

The Attendance production correction is complete: the approved guarded forward committed exactly once, the repository post-run passed, and package-wide read-only validation passed. Exactly one Attendance row is cancelled, immutable cancellation audit event ID `1` is retained, the employee open-row count is `0`, `check_out`, `total_hours`, and `total_salary` are `NULL`, finalized Payroll references are `0`, and duplicate state count is `0`.

Retained evidence:

- forward: `C:\Users\tungd\AppData\Local\Temp\attendance-cancellation-forward.txt`
- post-run: `C:\Users\tungd\AppData\Local\Temp\attendance-cancellation-post-run.txt`
- package validation: `C:\Users\tungd\AppData\Local\Temp\attendance-cancellation-validation.txt`

`ATTENDANCE_RECOVERY_ENABLED` remains false. Attendance is not fully production-complete: the only remaining Attendance gate is the documented production Staff/Admin smoke. The forward must not be replayed, and rollback remains separately approval-gated using retained audit event ID `1`.

## 2026-08-01 — Admin ledger beneficiary and attachment remediation

New source-level defect evidence reopened only the bounded Admin ledger application seam. The page still wrote `financial_ledger` directly from the browser even though the approved RLS contract exposed only Admin `SELECT`; it also rendered `requested_by` as both executor and beneficiary, generated payment QR from that name, and presented attachment copy without an implemented runtime boundary.

The local task branch now routes Admin list/create/update/payment mutations through an authenticated server boundary with `FINANCE_VIEW`, `FINANCE_CREATE`, and `FINANCE_UPDATE`; uses stable beneficiary and payer employee IDs when the existing reimbursement schema gate is active; keeps `requested_by` as legacy executor display compatibility; renders an unresolvable legacy beneficiary as **Chưa xác định**; and derives employee payment QR only from `beneficiary_employee_id`. Create/edit dialogs preserve failed input, use the global loading overlay, lock duplicate submissions synchronously, refresh targeted ledger data, and group transaction, people, payment, and document fields. Existing `bill_url` remains read-only compatibility and is never guessed into a beneficiary.

Private attachment upload/list/signed preview/add/replace/remove plumbing is prepared but fails closed behind both `FINANCE_REIMBURSEMENT_ENABLED` and the new server-only `FINANCE_ATTACHMENT_WRITES_ENABLED` gate. The server also verifies the extended schema and the bucket's private/size/MIME configuration. Replacement uploads and records the new object before archiving and cleaning the old one; removal archives metadata before object cleanup; cleanup failures return a partial `202` result rather than false success. Content signatures, MIME/extension agreement, stable content-addressed paths, target-ledger existence, and duplicate content are checked server-side. The exact private-bucket draft package is `supabase/drafts/20260801_finance_evidence_storage_{forward,rollback}.sql` plus `supabase/validation/20260801_finance_evidence_storage_validation.sql`. It is not promoted or executed. Keep attachment writes disabled until an operator-approved database-atomic active-count invariant and authenticated concurrency/cleanup smoke are complete.

The pre-commit production review removed the sequential compensation path from this Admin API: ordinary one-row edits remain available, while any edit that has or would create a linked counter-row now fails closed until the approved atomic RPC is active. Updates no longer replace creator or idempotency provenance, missing targets return `404`, and schema activation fails with a controlled Vietnamese `503` when readiness is absent. Final local validation passes: lint has no warnings/errors, `npx tsc --noEmit` passes, all 71 test files / 566 tests pass, and the production build passes. No SQL/RPC, migration, Storage policy, live object, runtime flag, legacy row, deployment, commit, push, or pull request was changed. Finance linked-ledger true atomicity remains `READY_FOR_LOCAL_OPERATOR`; Ledger/Reimbursement and private Storage remain `READY_FOR_LOCAL_OPERATOR`; both finance runtime flags stay false/unset. `LIVE_APPROVAL_REQUIRED` applies before any finance RPC, reimbursement migration, private bucket, Storage policy, backfill, or runtime activation.

## 2026-08-01 — Attendance fixture hourly-rate administration

The approved interim production-test policy allows one dedicated Attendance fixture
to remain payroll-visible with an exact zero hourly rate and prohibits settlement,
adjustment, reimbursement, real work, and real employee reuse. The bounded local
slice adds hourly-rate editing to Employee Detail → **Tài chính cá nhân** through the
existing stable employee PATCH route. Server authorization requires both
`EMPLOYEE_MANAGE` and `FINANCE_VIEW`; client and server validation accept zero,
reject negative or malformed values, allow at most two decimal places, and enforce
the existing `numeric(14,2)` storage maximum. Partial updates preserve every omitted
employee field, success refreshes Employee Detail, and structured persistence logs
record actor, target, outcome, and mutation keys without compensation values.

No payroll calculation, schema, migration, RLS, runtime flag, or production data is
changed. After protected-main delivery, stop at
`READY_FOR_TEST_FIXTURE_PROVISIONING_APPROVAL`: the production fixture must be
created, invited, assigned only `STAFF_WORKSPACE` and one verified active facility,
set/read back at zero, and confirmed absent from real project, reimbursement,
pre-existing Attendance, and settlement activity through separately approved Admin
UI actions. The subsequently approved retained smoke row is the sole Attendance
exception. The runbook-verification slice now provides the read-only
`/api/system/version` deployment identity response and the protected normalized
`/api/admin/runtime/attendance-recovery` status response. Production verification
and fixture provisioning remain operator approval boundaries.

## 2026-08-01 — Production Attendance runtime verification evidence

The authoritative production alias is `https://erp.luminalfactory.com`. The
read-only version endpoint returned `success=true`, `status=available`,
`deploymentEnvironment=production`, and approved main commit
`e2090766cd6d9193f43ed2006657859b9251647e` on 2026-08-01 (+07:00). In the same
authenticated Admin browser session with `ADMIN_WORKSPACE` and
`ATTENDANCE_VIEW`, the recovery endpoint returned
`gate=ATTENDANCE_RECOVERY_ENABLED`, normalized `status=disabled`, and safe
correlation ID `bc763507-2dbb-4598-b89f-5f7f8a951429`.

Only redacted endpoint evidence was retained; no raw environment value,
credential, cookie, token, or unrelated deployment metadata was recorded. No
employee, Auth identity, Attendance row, payroll row, SQL, migration,
Supabase/RLS/Storage setting, runtime flag, or deployment was changed. The
Attendance smoke test has not occurred and no fixture has been provisioned.
The exact next boundary is
`READY_FOR_TEST_FIXTURE_PROVISIONING_APPROVAL`.

## 2026-08-03 — Employee create same-response diagnostic repair

Production evidence showed correlation lookup can return unavailable because the
PR #117 implementation stored diagnostics only in a deployment-local process
map. That map is neither durable nor shared across Vercel instances, so the
separate GET endpoint was not a production-reliable evidence path. The endpoint
and map are removed; an allowlisted diagnostic now returns directly in the same
authorized Employee create failure response. Unknown machine values normalize to
`unavailable`, insert and readback stages/codes are distinct, and ambiguous
results instruct exact normalized-email search without automatically retrying.

No shared persistence, dependency, SQL, migration, RLS, environment, deployment,
or production mutation is required. Employee create remains unverified in
production. The metadata-gate section below supersedes the former immediate-retry
boundary: do not retry before the read-only preflight evidence is reviewed.

## 2026-08-03 — Employee create application diagnostic completion and metadata gate

Status: `LIVE_APPROVAL_REQUIRED`. The bounded application slice now returns the
allowlisted Supabase/PostgREST diagnostic in the same authorized POST response,
marks ambiguous readback outcomes explicitly, uses Employee-specific public error
codes, and presents expandable Vietnamese Admin-only technical detail. The removed
instance-local GET lookup remains deprecated and non-authoritative.

Repository inspection cannot prove production compatibility because the original
`public.employees` DDL is absent. The next gate is the zero-mutation read-only
preflight in `supabase/drafts/20260803_employee_create_schema_preflight.sql`, then
its validation file. Do not retry Employee create before the retained metadata
output is reviewed. No forward migration, rollback DDL, production SQL execution,
Employee/Auth/Facility mutation, environment change, or deployment mutation is
part of this slice.

## 2026-08-03 — Employee create QR-token persistence repair

Status: `READY_FOR_PROTECTED_REVIEW`. Approved read-only production metadata
proved `employees.qr_token` is an unsupplied `NOT NULL`/no-default column and the
cause of the `23502` Employee insert rejection. Repository and retained metadata
evidence identify it as the long-lived Attendance check-in credential and prove
the unique constraint `employees_qr_token_key`; no existing generator or tracked
value format was found.

The bounded application slice now generates a cryptographically secure UUID v4
only after Admin authentication and `EMPLOYEE_MANAGE` authorization, adds it to
the Employee insert, excludes it from the public request, normal response,
diagnostics, and values logged by the flow, and retries only a proven QR-token
`23505` collision with a maximum of three server attempts. `23502` maps to
`employee_insert_constraint_failed`; an exhausted QR collision maps to
`employee_qr_token_conflict`; both use a safe form message with `Mã QR nhân sự`
context without revealing the token or database text.

No migration, SQL execution, schema/RLS/Auth/Facility/data mutation, or automatic
production retry belongs to this slice. After protected-main deployment is
verified through `/api/system/version`, the exact next boundary is
`READY_FOR_EMPLOYEE_CREATE_RETRY`: submit the known fixture once manually and
retain the approved safe success/failure fields. Do not mark the Attendance
fixture complete until a created Employee ID and its later fixture gates pass.

## 2026-08-03 — Employee Auth email workflow correction

The reported Employee invitation blocker is addressed as a bounded Cloud
application slice. Invite, exact-email existing-account connection, controlled
invite resend, and linked-account password reset now have distinct server-owned
operations and safe structured results. Employee List, Employee Detail, and
Account Management expose the separate connection action and synchronously lock
duplicate requests. Accepted Auth requests are described as accepted—not as
provider delivery or inbox receipt—and carry a correlation ID. The complete
boundary and remaining operator-only SMTP/allowlist/delivery checks are recorded
in [employee-auth-email-workflow.md](employee-auth-email-workflow.md).

No Employee was created, and no production Auth invitation, password reset,
account link, permission mutation, SQL, or runtime mutation was performed.

## 2026-08-03 — Staff authentication entry and Attendance minimum shift correction

Status: `READY_FOR_PROTECTED_REVIEW`. The dedicated Maker Lab fixture, Staff
check-in/check-out, and duplicate current-shift prevention succeeded in production.
New evidence proved two bounded application defects: Staff routes lacked a shared
unauthenticated entry, and a valid same-minute completed record was excluded from
the minimum finalized shift because its raw/displayed duration was zero.

The application now uses a shared `/login` entry with a safe local return target
and server-owned workspace resolution. Valid completed Attendance uses the
approved 180/360-minute boundaries with a one-shift minimum, while raw duration
and hourly-rate salary remain separate. The completed current-shift card replaces
the write action and exposes shift, timestamps, duration, converted shifts, and
final state. Staff history and every Admin read-only aggregate/detail surface use
the shared dynamic calculation, so no existing-row SQL correction is required.

`ATTENDANCE_RECOVERY_ENABLED` remains false/unset and Admin Attendance remains
read-only. No recovery, SQL, migration, RLS, backfill, Auth/Employee/permission,
runtime, or production data mutation belongs to this slice. Do not mark the
Attendance gate passed until protected-main deployment is verified and the
manual incognito Staff entry plus Staff/Admin converted-shift retest passes.

## 2026-08-04 — Attendance multi-check and Admin mutation preparation

Status: `LIVE_APPROVAL_REQUIRED`. The bounded application contract now supports
the approved same-date/same-shift continuation model: one active aggregate row,
earliest valid check-in, latest valid check-out, elapsed duration including
breaks, and the approved one/ two/ three converted-shift thresholds. The Staff
client applies the returned aggregate row locally, avoiding a second visible
full-loading cycle. Admin manual create/update/delete is independently gated
from recovery, requires `ATTENDANCE_MANAGE` and an adjustment reason, and calls
an audited atomic RPC contract; deletion is a reasoned cancellation.

The application gates remain false/unset. Draft-only SQL prepares an active-row
partial unique index, an RLS-protected operation audit table, and server-owned
Staff/Admin RPCs. No migration, RPC activation, RLS change, backfill, existing
row repair, runtime activation, or production Attendance/Payroll mutation has
occurred. Before any activation, run the read-only preflight, confirm zero
duplicate active Employee/date/shift groups, review the forward/rollback package,
and obtain explicit `LIVE_APPROVAL_REQUIRED` for execution and post-run checks.

## 2026-08-04 — Shared table infrastructure and Attendance first wave

Status: `READY_FOR_TABLE_LOCAL_LOADING_RETEST`. PR A establishes one presentation-only shared data-table system and migrates Staff Attendance history plus Admin Attendance calendar/daily-modal refresh behavior. Staff mutations continue to patch the authoritative aggregate response with no success GET. Admin manual create/update/cancellation patch the returned row locally, preserving the selected date and modal; month/employee changes remain one scoped GET. Employee, Projects/tasks, and Finance are deliberately deferred to bounded follow-up PRs documented in `shared-data-table-guidance.md`.

No SQL, migration, RLS, runtime gate, recovery action, production Attendance mutation, or manual deployment occurred. Attendance recovery remains disabled.

## 2026-08-04 — Admin Attendance manual-entry production blocker

Status: `READY_FOR_OPERATOR_RETEST`. The Admin Attendance payload now keeps the
database `shifts` directory as its configured source and falls back, only when
that directory is empty, to the same morning/afternoon/evening definitions owned
by the Attendance shift resolver. Successful manual create/update/cancellation
patches the returned row into the selected day and closes the modal; validation
and API failures leave the modal and entered values visible. Notification
updates no longer change the GET callback identity, so a mutation toast cannot
trigger a page-wide Attendance reload. Month and Employee filter state remain
untouched.

No SQL, schema, RLS, runtime-gate, RPC, Payroll, audit-contract, or production
Attendance mutation was performed. Operator retest remains required with the
already-approved runtime environment.

## 2026-08-04 — Admin Attendance manual-create reason contract

Status: `SUPERSEDED_BY_ADMIN_ATTENDANCE_MUTATION_WIRING_REPAIR`. The earlier
application contract allowed a server-owned default for a short create note.
The current bounded repair aligns the UI and server with the approved audited
contract: create, update, and cancellation each require a trimmed reason of at
least 10 characters. No schema, RLS, permission, runtime-gate, recovery,
payroll, RPC, or production Attendance mutation was performed in that earlier
slice.

## 2026-08-04 — Admin Attendance mutation wiring repair

Status: `READY_FOR_ADMIN_ATTENDANCE_MUTATION_RETEST`. This bounded application
slice corrects the JSON `employeeId` contract (the UI sends stable
`employees.id`, including numeric values), retains the selected Employee id in
the modal, and validates the active target Employee through the authenticated
server client before the audited mutation RPC. Create, update, and cancellation
now have isolated validation paths; create/update/cancellation reasons are each
validated at 10+ characters as required by the audit contract.

Existing-row save uses dirty check-in/check-out state and patches only the
returned row. Cancellation confirms before calling the existing soft-delete
audit path. Per-row/action locks prevent duplicate requests, legacy log rows
remain explicitly read-only, and recovery remains disabled and independent from
normal Admin mutation.

No SQL, migration, backfill, RLS change, runtime activation, production query,
or production Attendance mutation was performed. Production retest remains
required after deployment with the approved mutation gate and audited RPC.

## 2026-08-05 Staff Attendance open-session shift transition

Status: `READY_FOR_STAFF_ATTENDANCE_SHIFT_TRANSITION_RETEST`. An open
Attendance remains the active session when the business clock enters a later
shift; the UI continues to expose only the active card and `Kết thúc ca`.
Completed earlier-shift rows no longer block the next shift, while completed
same-shift rows retain the existing repeated same-shift capability behavior.
After successful checkout, the Staff view performs a background authoritative
refresh so the next configured shift can expose `Bắt đầu ca` immediately and
already-completed next-shift rows remain blocked.

The server check-in guard explicitly searches for an open Attendance without a
shift-label restriction both before and after GPS validation. Duplicate-click
locking and the existing atomic multi-check RPC contract remain intact; no
split, migration, reclassification, or second open record is introduced.

No SQL, migration, backfill, RLS change, runtime activation, production query,
or production Attendance mutation was performed. Recovery remains disabled.
Manual Staff Attendance retest remains required after deployment.

## 2026-08-05 Project Membership — Slice 0 baseline

Status: `OPERATOR_QUERY_REQUIRED` for production schema/RLS/runtime confirmation;
repository application boundary: `APPLICATION_COMPLETE` for the audited baseline.

The current authority map is recorded in
[project-membership-current-state.md](project-membership-current-state.md).
`public.project_members` remains the stable project membership source keyed by
`projects.id` and `employees.id`, with project-scoped role codes
`PROJECT_OWNER`, `PROJECT_MANAGER`, `CREATIVE_LEAD`, and `CONTRIBUTOR`. Server
authorization derives the actor from the authenticated Employee and separates
global Admin view/manage overrides from project membership capabilities.

Slice 0 added only proven request-safety fixes: project-create employee options
are cached and deduplicated, project creation has a synchronous duplicate-submit
lock, Project Detail candidate loading shares an in-flight request, and member
mutations use a synchronous action lock. Attendance behavior is unchanged.

Confirmed follow-up gaps are not client-only fixes: compatibility project creation
has separate project/membership writes and can return a membership warning after
project persistence; role change revokes before inserting the replacement role;
the current database index does not enforce one active role per Employee/project
regardless of role code; membership mutations have no reason/correlation/before-
after audit event; and the legacy Staff task loader is not assignment-scoped on a
server boundary. Project-code column/unique-index/RPC privilege state also needs
live confirmation because repository history contains both compatibility and
draft/rollout authorities.

Read-only operator package:
`supabase/validation/20260805_project_membership_baseline_readonly.sql`.
No SQL, migration, RLS change, RPC deployment, backfill, runtime activation,
production query, or live project/membership mutation was performed.

Next approved application scope is **Slice 1 — membership read model and Project
Detail display**. Slice 2 must wait for the atomic mutation and owner/role
semantics decision; Slice 3 owns Staff/task assignment-scoped visibility; Slice 4
owns audit, performance, and completion hardening.

## 2026-08-11 Project Membership — Project Detail display completion

Status: `APPLICATION_COMPLETE`; production role and cancelled-project evidence
remain `LIVE_OPERATOR_VERIFICATION_REQUIRED`.

Project Detail now consumes the canonical membership response instead of dropping
its summary. The membership section shows the authoritative project code, active
Owner/Manager/Creative Lead/Contributor counts, a data-backed missing-owner
warning, active-member empty state, and a separate collapsed revoked-history
list. Initial loading, background refresh, failure, retry, and stale-data states
are contained within the membership section. The same targeted refresh is used
after add, role-change, and revoke operations; no full page refresh is introduced.

The API, server read model, and client use the shared membership DTO contract in
`lib/types/project-membership.ts`. Focused Project Detail/Membership validation
passes 49/49 tests. Eight pre-existing static contract assertions that still
targeted superseded owners on `main` were reconciled with the current protected
server boundaries; the full suite now passes 734/734 tests. Lint, TypeScript,
production build, and whitespace validation pass.

No SQL, migration, RLS, RPC, backfill, runtime flag, production query, live data
mutation, Commerce change, or production deployment is included. Rollback is the
application/test/document diff only; no data rollback is required. Slice 1 and
Slice 3 must not be rescheduled as unfinished work.

## 2026-08-12 Project Membership — atomic mutation and audit delivery

Status: `LIVE_OPERATOR_VERIFICATION_REQUIRED`; application delivery is complete
and the runtime flag remains false/unset.

PR #171 merged into protected `main` as `ef379b0765c4aa180a043e5bac596c6f9e794414`.
Production `/api/system/version` reports that exact commit and the Vercel status
for the merge commit is successful. The delivered boundary includes the
service-role-only atomic membership RPC, one ACTIVE membership per
Employee/project, final-owner and active-task guards, immutable before/after
audit history, the paginated audit timeline, and the restrained Project Detail
scroll-reveal foundation.

Read-only Supabase migration history inspected after the production deployment
does not yet contain `20260812090000_project_membership_atomic_mutations`.
Therefore no database capability or runtime activation is claimed. Do not call
the RPC, enable `PROJECT_MEMBERSHIP_ATOMIC_MUTATIONS_ENABLED`, or run direct SQL
from Codex Cloud. The exact next Membership gate is canonical GitHub Integration
delivery confirmation, followed by the reviewed validation, grants/RLS checks,
non-production fixture matrix, and separate runtime-flag approval recorded in
`docs/project-membership-atomic-mutations-handoff.md`.

No direct SQL, backfill, RLS mutation, live membership mutation, or runtime-flag
change was performed during this reconciliation.

## 2026-08-12 Operational UI — restrained scroll-reveal continuation

Status: `APPLICATION_COMPLETE`; no operator or database action is required.

The existing shared one-shot reveal foundation now covers three functional
journeys without becoming a broad re-skin: Project Detail, Dashboard, and Project
Coordination. Dashboard reveals only its KPI and chart groups. Project
Coordination reveals only its KPI and primary table/colorway groups. Individual
cards, rows, records, dialogs, and actions do not receive separate observers.

The motion remains limited to opacity and transform for 250 ms with a maximum
40 ms delay in current usage. Reduced-motion, unsupported-observer, server-rendered,
loading, error, empty, permission, API, and business-workflow behavior remains
unchanged. The regression contract is recorded in
`tests/scroll-reveal-foundation.test.ts`; operator notes and rollback are in
`docs/operational-scroll-reveal-handoff.md`.

No dependency, API, schema, SQL, RLS, runtime flag, production data, or Commerce
change belongs to this UI slice.

## 2026-09-09 Core Admin/Staff — shared bank directory

Status: `APPLICATION_COMPLETE / READY_FOR_PREVIEW`.

Admin Employee Detail and Staff Profile now consume one server-owned bank
directory loader backed by `Danh mục Ngân hàng`. Staff receives the normalized
directory in the initial server render, in parallel with facility and workspace
capability reads, so opening the profile does not add a browser API request or a
client-side data waterfall. Existing bank values outside the current directory
remain selectable as historical data until the employee chooses a catalog item.

Validation passes with 811/811 tests, lint, TypeScript, production build, and
whitespace checks. No SQL, migration, RLS, backfill, runtime flag, production
query, live data mutation, Project workflow, or Commerce change is included.
Rollback is the application/test/document commit only; no data rollback is
required.

## 2026-09-10 Account security — protected system owner

Status: `APPLICATION_COMPLETE / READY_FOR_PREVIEW`; the approved live account
correction is complete.

The single designated Luminal owner account now uses the existing `OWNER` role,
retains both workspaces, and has all 32 current permissions with no active deny.
Application authorization treats an active owner as full access for current and
future permission codes. Account management presents the owner as read-only,
hides self-revoke and self-demotion actions, and enables permission persistence
only after an editable draft changes.

Validation passes with 815/815 tests, lint, TypeScript, production build, and
whitespace checks. The live correction changed only the explicitly approved
owner account; no schema, migration, RLS, runtime flag, or other employee account
was changed.

## 2026-09-10 System configuration — active/inactive lifecycle

Status: `APPLICATION_COMPLETE / PRODUCTION_SCHEMA_PASS / RUNTIME_ENABLED / AUTHENTICATED_SMOKE_PENDING`.

Email templates and system metadata now default to active records, expose an
explicit inactive filter, retain deactivation actor/time, exclude inactive
records from new operational choices, and reserve permanent deletion of an
already inactive record for the Owner. Finance metadata now travels inside the
existing server ledger response rather than through direct browser catalog
queries.

Migration `20260910090000` is recorded in Supabase Production. Read-only
validation confirmed all lifecycle columns, constraints, foreign keys and indexes;
the original 1 email template and 8 system metadata rows remain consistent. PR
#201 merged as `27bee4168b7df54e4a6671243771dd13d59be580`, the runtime flag was enabled
after validation, and the redeployment is `READY` in `hnd1` without runtime errors.
An authenticated Owner/Admin lifecycle smoke remains to be retained.

## 2026-09-11 ERP to Commerce Admin integration contract

Status: `APPLICATION_CONTRACT_PREPARED / RUNTIME_DISABLED`.

ERP and Commerce remain separate applications and Supabase projects. The prepared
boundary makes Commerce authoritative for persisted commerce data and privileged
mutations. ERP performs its own session, Admin Workspace and capability checks,
then uses a server-only HMAC-signed HTTPS transport to a Commerce-owned Management
API. Browser code and Supabase ERP have no direct Commerce database access.

The first typed adapter covers Homepage Hero drafts, publish and unpublish while
wrapping the Commerce-owned table, Storage guards and atomic RPCs. No ERP route or
UI consumes the adapter yet, no Commerce repository or data changed, and
`COMMERCE_ADMIN_INTEGRATION_ENABLED` remains false/unset. The 2026-09-13
reconciliation below supersedes the original next action to implement the Commerce
verifier/routes from scratch.

## 2026-09-13 ERP/Commerce coordination — E-003

Status: `HANDOFF_RECONCILED / INTEGRATION_PARKED / RUNTIME_DISABLED`.

The [integration contract handoff](commerce-admin-integration-contract.md#2026-09-13-cross-repository-handoff-e-003)
now traces the five prepared Commerce operations, HMAC/current-previous key lookup,
durable nonce boundary and idempotent Hero RPC to Commerce `f22515d1`. Remaining
gates include idempotency delivery, denied-request audit persistence, credentials,
ERP consumer/permissions and retained E2E evidence. Production state was not
reverified in this documentation slice.

Commerce C-002 is already in progress in the shared coordinator. ERP E-001 still
requires retained authenticated Owner/Admin lifecycle smoke. E-002 depends on
E-001 and cannot be treated as an unblocked implementation slice. E-003 has no
such dependency and reconciles the existing handoff without reopening completed
application work. The current ERP open-PR search returned no results; no new
review finding was supplied, and unavailable Codex review evidence is not a PASS.

Exit criteria: the handoff distinguishes implemented repository boundaries from
operator-only gates and references the current Commerce source; reviewed changes
are delivered through a feature PR and recorded in the coordinator. Rollback is
the document diff only. No application, API contract, dependency, database,
migration, permission or runtime behavior changes are included.

Next: complete Commerce #67 in its active workstream and retain E-001 smoke
evidence before selecting E-002. Integration #63/#203 stays parked until its
explicit resumption; this reconciliation does not authorize live activation.

## 2026-09-26 — Homepage Hero Admin consumer (I-005 / I-008)

**Status (2026-09-29):** `APPLICATION_MERGED_MAIN / PRODUCTION_READY / RUNTIME_DISABLED`

Owner approval resumed Homepage Hero administration after Commerce completed
the Hero publish guard and Storage asset onboarding.

This ERP slice adds the internal route/UI consumer only:

- `/admin/commerce/homepage-hero` management page;
- ERP server route family under `/api/admin/commerce/homepage-hero`;
- asset listing and signed upload-ticket consumption;
- isolated 3D preview;
- draft save, publish and unpublish controls;
- permission-aware navigation.

No ERP database migration, permission-catalog backfill, HMAC credential,
Production Commerce request or runtime activation is included. System OWNER can
access the feature through the existing protected full-access rule. Non-owner
Commerce permission catalog rollout remains a separate decision.

PR #207 was squash-merged to `main` at `5b14730`. The 838 tests, lint,
typecheck and build passed after merge. Vercel Production is READY; an
unauthenticated Hero API request returned 401. GitHub Advanced Security
failed before review because its requested model was unsupported (HTTP 400)
and produced no code finding. The infrastructure failure remains visible
on the PR.

Next gates after this default-off application delivery:

1. environment-specific HMAC credential provisioning on the existing
   projects while both runtime flags remain false;
2. reviewed draft-only ERP↔Commerce E2E handshake on existing infrastructure,
   including tamper/replay/rotation/idempotency and bounded denial samples;
3. explicit Production live activation approval.

Read-only Commerce Production verification on 2026-09-28 found ledger entry
`20260922031133_add_commerce_admin_hero_idempotency`, the private receipt
table and `public.manage_homepage_hero` RPC. The previous repository-only
migration status is stale; do not reapply it. Commerce added bounded
denied-auth/replay audit on 2026-09-29 as ledger
`20260929020944_add_bounded_commerce_admin_denial_audit`; RLS/grants and
rollback-scoped fixtures passed. No paid branch or new Supabase project
will be created. No real handshake has run and both runtime flags remain off.

## 2026-10-03 — E-006 catalog translation drafts

Execution and approvals follow [the shared coordination Sheet](https://docs.google.com/spreadsheets/d/1R9HKuFyYe4xrYbvVD-6abV1Br-_c6Jia6G9O0geKCxY/edit),
row E-006. This repository mirrors technical evidence; read the Sheet before
selecting work in every roadmap continuation, including a new conversation.

Prepared Product EN/VI editor, exact revision/idempotent draft writes and signed
read/write routes, including a nested Colorway contract. ERP interface stays
Vietnamese; translation content uses the chosen language. Draft readiness does
not publish. Commerce owns draft and approved-snapshot persistence.

See [content-translations.md](../specs/commerce/content-translations.md).
No live SQL/data, new grants/flags/secrets or Production deployment.
E-005 remains at its separate SQL review gate (ERP #222 / Commerce #110);
Product translation work is independent, Colorway editor wiring follows E-005.
Exact SQL review, hosted preflight, native two-session verification and controlled
create/reload/edit smoke precede rollout Commerce then ERP. Publication and
public-reader activation remain separate gates. Rollback revokes feature access
and preserves drafts/snapshots/receipts.

## E-005 — application checks passed, SQL/live review pending (2026-10-03)

Coordination sheet row E-005 is the primary shared roadmap. API and ERP
Colorway manager are ready for PR review. ERP full tests/lint/TypeScript/build
pass; Commerce full check passes (346 tests). Isolated PostgreSQL SQL smoke
and rollback pass, with single-connection limitations documented in
`specs/commerce/colorway-draft-management.md`. Exact SQL approval/two-session
verification and ordered Commerce→ERP rollout remain gates. Owner manual UI
smoke is deferred until available; it does not block independent draft work.
No real Colorway creation, production SQL, merge or deployment yet.

## 2026-10-05 — E-005/E-006 continuation

E-006 branch incorporates the existing E-005 ERP application changes, retaining
both feature scopes and their original PRs. Translation editor now selects
Product or parent-bound Colorway and EN/VI, protects unsaved input, aborts stale
reads and validates exact saved entity/revision/content. No source facts or
public snapshots change. Focused route/target checks and full 120 files / 900
tests, lint, TypeScript and build pass. Build-only fake public Supabase config
does not constitute real authenticated smoke. Commerce has disposable native
PostgreSQL 17 concurrency jobs; wait for CI before claiming concurrency PASS.
Production DDL approval and authenticated persistence remain required; ordered
E-005 Commerce→ERP then E-006 Commerce→ERP rollout, no bypass of any gate.

## 2026-10-07 — Logo và viền đồng bộ Commerce

Owner yêu cầu cập nhật logo mới và viền ERP theo Commerce đã duyệt. Dùng đúng
PNG trong suốt 1024px của Commerce (SHA-256 `059681ae9208db00062e8084ac1699bdacde6d5576e8d8a1e210cb0ca1c310c1`),
đường dẫn có phiên bản để tránh logo cache cũ. Một component dùng chung phục vụ
cổng đăng nhập, form đăng nhập, sidebar Admin, header Staff và lõi loading.
Viền trung tính slate-700/800 và shell chuyển sang vàng trầm; form đăng nhập dùng
khung kim loại gradient tĩnh. Giữ nguyên nền, màu trạng thái, hover hành động,
focus-visible, permission và luồng nghiệp vụ; không thêm lớp viền hoặc animation.

Validation: 903 tests PASS; lint PASS; TypeScript PASS; production build PASS với
public placeholder build-only (scratch thiếu cấu hình Supabase, không đọc/đổi secret).
Production build thật và UI gateway/login sẽ xác minh sau delivery. Admin/Staff
sau đăng nhập và mobile vẫn cần owner nghiệm thu. Self-review: logo sizing cố định,
Next Image tối ưu theo kích thước hiển thị; không đổi query/API/state hoặc dependencies.
Rollback: revert thay đổi UI/logo/token/Tailwind này; không có SQL hay data rollback.


## 2026-10-07 — Product list/detail correction (owner request)

List now contains only search/filter/records/create/detail links. Separate new
and per-product routes contain the information editor; confirmed records own
media/translation/colorway editors with no repeated Product picker. Return/cancel
checks pending edits across all three child editors. Create routes require manage,
existing detail requires view; only selected record is serialized to detail.

Published/archived detail access is available. Information saves are prepared
behind default-off `COMMERCE_PRODUCT_INFORMATION_UPDATE_ENABLED`, pending reviewed
Commerce RPC installation. Name/description only outside draft; lifecycle state,
publication timestamp, slug/type/release remain stable, including legacy release
metadata on existing non-drafts. SQL forward/preflight/
validation/rollback package is under Commerce drafts, never automatic migrations.
Embedded PostgreSQL validation passed including function rollback. No live SQL,
flag, secret, permission or catalog-row change.

Validation: 913 Vitest tests, lint and TypeScript passed. Production build uses
throwaway public build configuration; deployment/native smoke evidence is tracked
in the shared coordination sheet. Revert this application batch to restore the
previous list/editor composition; no persisted data is deleted by code rollback.

### 2026-10-07 — E009: shared list tables and compact activity history

User-directed slice: all 16 HTML table screens use CommonTable; screen-owned
JSX callbacks define actions, with overflow in the common portal menu. Existing
account/employee menus now use the same owner; domain filtering, pagination,
permissions and responsive card alternatives remain in their screens.

Employee history and finance paid-correction UI/API are wired behind default-off
ERP_ACTIVITY_HISTORY_ENABLED. Service-only atomic RPC and compact employee/ledger
triggers are prepared under supabase/drafts/common-activity-history, including
preflight, validation, rollback and compatibility/backfill/privacy notes. Paid
reimbursement corrections preserve workflow actors/status/payment date and require
a reason. History records field changes instead of full JSON/file snapshots;
personnel private values are redacted. Legacy writes without trusted actor context
are explicitly labelled unknown/system. Other modules are not yet captured.

922 application tests pass; disposable PGlite checks cover CREATE/UPDATE/DELETE,
no-op suppression, redaction, trusted actor, paid-state preservation, protected
fields, browser denial, atomic audit failure and rollback retaining records.
Application lint/TypeScript/build and native production evidence are recorded in
coordination sheet E-009. NEW PRODUCTION SQL NOT RUN; history gate stays off until
explicit owner approval, read-only postflight and activation. Forward SQL SHA256:
861b3c48c976072dfd50c4bb1b2f70fabb78148f5938e34efb0bc264ba69aa8e.

## E-010 · Salary payment notification (11/10/2026)

Owner selected **Sổ thu chi → Đã trả → employee email**, keeping payroll settlement separate. Application and immutable notification draft complete; activation is `LIVE_APPROVAL_REQUIRED`. SMTP/history drift fixed; 954 tests and local SQL transaction/rollback checks passed. Full package: `supabase/drafts/salary-payment-email/README.md`. Production has no SMTP config or salary template. Do not mark the flow live verified, infer a salary month from ledger period, send retroactive wages, or activate automatic delivery before exact SQL/configuration/controlled-recipient approval. Existing E-009 history is deployed; only its aggregate owner acceptance remains outstanding.

## QA-002 · Project creation keyboard flow (21/10/2026)

Named, portaled create modal with initial focus, Tab wrapping, Escape and trigger
restoration; nested preset confirmation has exclusive focus. Busy form controls
are disabled. 1,013 tests/144 files, lint and TypeScript pass; production keyboard
smoke follows delivery. No schema, RPC, permissions, flags or live data changes.
Handoff/rollback: `docs/project-create-keyboard-qa.md`. QA-003 rollout remains open.
