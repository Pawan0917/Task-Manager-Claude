# Task Manager Web Application — Implementation Plan

| Field | Value |
|---|---|
| Document | impl-plan.md |
| Version | 1.0 |
| Status | Draft — pending Gate 3 human approval |
| Inputs | requirements.md v1.0, architecture.md v1.1, design-review.md v1.0 (all approved) |
| Working directory | `C:\Users\Pawan_Bhandari\Task Manager App Claude` (own Git repository, initialized 2026-12-09, no commits yet) |

---

## 1. Approach

- Build bottom-up: setup, then pure domain logic, then storage, then the state hook, then components, then styling. Each layer is tested before the next one depends on it.
- Hand-write the project files instead of running the Vite scaffolder. The folder is not empty and the scaffolder adds files and dependencies outside the approved list (architecture.md Section 2.1).
- Install exactly the packages in architecture.md Section 2.1. Approval of this plan authorizes `npm install` for that list only.
- Tests are co-located with the code (`*.test.js` / `*.test.jsx` beside the source file).
- Nothing is committed or pushed during implementation. Staging and committing happen only at Gate 6, and only on your explicit request (HITL-9).

## 2. Work Breakdown

Each step lists the files, what to build, and its exit check. A step is done only when its exit check passes.

### Step 0 — Project setup

| Item | Detail |
|---|---|
| Files | `package.json`, `vite.config.js`, `eslint.config.js`, `index.html`, `.gitignore`, `src/main.jsx`, `src/index.css`, `src/test/setup.js` |
| `package.json` | `"type": "module"`; scripts `dev`, `build`, `preview`, `lint`, `test` (`vitest run`), `test:watch` (`vitest`); dependencies per architecture.md Section 2.1 only |
| `vite.config.js` | React plugin; `test` block: `environment: 'jsdom'`, `setupFiles: './src/test/setup.js'`, `globals: false` (tests import from `vitest` explicitly, so ESLint needs no test globals) |
| `src/test/setup.js` | Import `@testing-library/jest-dom/vitest`; `afterEach(cleanup)`; if `HTMLDialogElement.prototype.showModal` or `close` is missing, define stubs that toggle the `open` attribute and dispatch a `close` event (Section 7, risk R1) |
| `index.html` | Viewport meta tag, `lang="en"`, title "Task Manager", root div |
| `.gitignore` | `node_modules/`, `dist/`, `coverage/`, `*.log`, `.env*`, `.codemie/`, `.claude/` (the last two are local tool folders that already exist here; confirm at Gate 3) |
| Exit check | `npm install` succeeds; `npm run dev` serves a placeholder page; `npm run lint`, `npm test` (no tests yet, passes with none), and `npm run build` run without error |

### Step 1 — Domain logic (pure functions)

| File | Contents |
|---|---|
| `src/domain/task.js` | `Task` JSDoc typedef; `createTask(title)` returning `{ id, title, completed: false, createdAt: Date.now() }`; `generateId()` using `crypto.randomUUID()` with a timestamp-plus-counter fallback |
| `src/domain/validation.js` | `MAX_TITLE_LENGTH = 100`; `validateTitle(title, existingTasks)` returning `{ valid: true, value }` or `{ valid: false, error }`. Order: empty, too long, duplicate (case-insensitive, trimmed, compared against all tasks including completed ones). Messages exactly as in architecture.md Section 7.4 |
| `src/domain/filters.js` | `FILTERS = { ALL: 'all', ACTIVE: 'active', COMPLETED: 'completed' }`; `filterTasks(tasks, filter)` |
| `src/domain/sorting.js` | `sortNewestFirst(tasks)`: copy, sort by `createdAt` descending, ties broken by original index descending |

Tests (`*.test.js` beside each file):
- **validation:** empty; whitespace only; trims saved value; exactly 100 chars passes; 101 fails; duplicate with different case; duplicate with surrounding spaces; duplicate of a completed task; title containing inner spaces is not treated as a duplicate of a differently spaced one; error precedence (an empty string reports "empty", not "duplicate").
- **filters:** each filter on a mixed list; empty input; unknown filter returns all tasks (defensive default).
- **sorting:** distinct timestamps; equal timestamps keep later-inserted first; input array not mutated.
- **task:** new task has `completed: false`, unique ids across many calls, `createdAt` is a number; fallback id path when `crypto.randomUUID` is missing.

Exit check: all domain tests pass; no React imports in `src/domain`.

### Step 2 — Storage adapter (optional persistence, FR-7)

| File | Contents |
|---|---|
| `src/services/storage.js` | `STORAGE_KEY = 'taskManager.tasks.v1'`; `loadTasks()` returns a validated array or `[]`; `saveTasks(tasks)` swallows write errors |

Behavior:
- `loadTasks`: `try/catch` around `getItem` and `JSON.parse`; result must be an array; keep only items with string `id`, string `title`, boolean `completed`, finite number `createdAt`; drop the rest.
- `saveTasks`: `try/catch` around `setItem`.
- Because persistence is a SHOULD, these two functions are the only place that touches `localStorage`.

Tests: nothing stored; valid round trip; malformed JSON; JSON that is not an array; array with some invalid items (valid ones survive); `getItem` throws; `setItem` throws (no exception escapes).

Exit check: storage tests pass.

### Step 3 — State hook

| File | Contents |
|---|---|
| `src/hooks/useTasks.js` | `useReducer` with `ADD`, `TOGGLE`, `DELETE`; lazy init from `loadTasks()`; persistence effect calling `saveTasks(tasks)`; returns `{ tasks, addTask, toggleTask, deleteTask }` |

Details:
- `addTask(title)` validates against current `tasks`; on failure returns `{ ok: false, error }` and dispatches nothing; on success builds the task with `createTask` (outside the reducer so the reducer stays pure), dispatches `ADD`, returns `{ ok: true }`.
- **Reducer safeguard (design-review I4):** the `ADD` case also ignores the action if a task with the same normalized title already exists, so two rapid submits cannot both succeed.
- **Persistence notes (design-review I6):** the save effect also runs on mount, which rewrites what was just loaded (corrupt data becomes `[]`; this is intended). It runs twice under StrictMode in development; the save is idempotent, so this is harmless.
- `TOGGLE` changes only `completed`; `DELETE` of an unknown id is a no-op.

Tests (`renderHook`): initial load from storage; add success returns `{ ok: true }` and list grows; add failure returns the error and leaves state unchanged; reducer rejects a duplicate `ADD`; toggle twice restores state and leaves `createdAt` unchanged; delete removes; delete unknown id is a no-op; state is written to storage after changes; works when storage throws.

Exit check: hook tests pass.

### Step 4 — Components and App

Build in this order so each piece can be tested on its own. Every component has its own CSS file (written in Step 5; Step 4 uses unstyled markup with the right semantics).

| Order | Component | Key behavior |
|---|---|---|
| 1 | `TaskForm` | Labelled input (visible label or visually hidden), Add button, Enter submits. Calls `onAdd(title)`; on `{ ok: false }` shows the error in an element with `role="alert"`, sets `aria-invalid` and `aria-describedby`, keeps the value, refocuses the input. On success clears input and error, refocuses input. Error clears on change. No `maxLength` attribute |
| 2 | `TaskItem` | `<li>` with checkbox inside a `<label>` (44 px target, Section 5), title text, Delete button with accessible name "Delete task: {title}". Completed styling uses strikethrough plus a visually hidden "completed" text; `completed` is not conveyed by color alone |
| 3 | `TaskList` | `<ul>` of `TaskItem` keyed by `id`; empty-state message per filter ("No tasks yet", "No active tasks", "No completed tasks"); exposes element refs per task id for focus management |
| 4 | `FilterBar` | Three buttons with `aria-pressed`; active count in a polite live region ("N tasks left") |
| 5 | `ConfirmDialog` | Native `<dialog>` per architecture.md 7.6: effect-driven `showModal()`/`close()` guarded by `open`; `cancel` and `close` events call `onCancel` while `task` is still set; backdrop click only when `event.target === dialogElement`; no padding on the dialog, padding on an inner wrapper; title via `aria-labelledby`, task name via `aria-describedby`; Cancel gets initial focus |
| 6 | `App` | Owns `filter` (default `'all'`) and `taskPendingDelete`; derives `visibleTasks = sortNewestFirst(filterTasks(tasks, filter))` and `activeCount` with `useMemo`; implements focus management (below); hidden live region for outcome announcements |

**Focus management implementation (architecture.md 7.8):**
- `App` holds `pendingFocusRef`. An action handler first computes the target from the current `visibleTasks` (next task, else previous, else fallback), stores it in `pendingFocusRef`, then dispatches.
- A `useEffect` with no dependency array runs after every render, applies `pendingFocusRef.current` to the right element via refs, and clears it.
- Targets: add success/failure to input; cancel to the opener's Delete button (remember the opener id when the dialog opens); confirmed delete to next/previous Delete button, else input; toggle under Active/Completed to next/previous checkbox, else the current filter button; toggle under All and filter presses keep focus where it is.

Exit check: the app renders, all flows work by hand in `npm run dev` at the unstyled level, `npm run lint` passes.

### Step 5 — Styling and responsive layout

Design tokens in `src/index.css` (CSS custom properties). Values below are a starting palette; contrast ratios are approximate and **must be checked in Step 7** before sign-off (design-review I2).

| Token | Value | Used for | Pairing / approx. contrast |
|---|---|---|---|
| `--color-surface` | `#ffffff` | Cards, list rows, inputs | — |
| `--color-bg` | `#f3f4f6` | Page background | Large areas only; no small text sits directly on it |
| `--color-text` | `#1f2937` | Body text | On surface about 14:1 |
| `--color-text-muted` | `#4b5563` | Secondary text, count | On surface about 7.5:1 |
| `--color-text-completed` | `#4b5563` | Completed task title (with strikethrough) | On surface about 7.5:1. Reduced emphasis comes from strikethrough and weight, not from lowering contrast |
| `--color-border-control` | `#6b7280` | Input and checkbox borders | On surface about 4.8:1 (needs 3:1) |
| `--color-border-subtle` | `#d1d5db` | Decorative row dividers only | Decorative; not relied on |
| `--color-primary` / on-primary | `#1d4ed8` / `#ffffff` | Add button, selected filter | About 6.7:1 |
| `--color-danger` / on-danger | `#b91c1c` / `#ffffff` | Confirm delete button, error text on surface | About 6.5:1 |
| `--color-focus` | `#1d4ed8` | 3 px `:focus-visible` outline with 2 px offset | Against surface about 6.7:1 |

Layout rules (architecture.md Section 9):
- Mobile first: base styles for under 600 px, then `@media (min-width: 600px)` and `@media (min-width: 1024px)`.
- Base: single column; input above a full-width Add button; filters equal width in one row.
- 600 px and up: input and Add on one row; filter buttons and count on one row.
- 1024 px and up: centered container with `max-width` about 40rem and larger spacing.
- All sizes in `rem`; `box-sizing: border-box` globally; `min-width: 0` on flex children; `overflow-wrap: anywhere` on titles; dialog `max-width: calc(100vw - 2rem)` and `max-height: calc(100vh - 2rem)` with scrolling inside.
- Touch targets: checkbox label, Delete, filter, Add, and dialog buttons have `min-width` and `min-height` of 2.75rem; no overlap between adjacent targets.
- Respect `prefers-reduced-motion`: no non-essential animation.

Exit check: layout reviewed manually at 320, 768, and 1280 px with no horizontal scroll.

### Step 6 — Component and integration tests

Using React Testing Library and `user-event`, with the dialog stub from Step 0.

| Area | Cases |
|---|---|
| Add | valid title adds to top, input clears and has focus; Enter and button both work; empty, whitespace, 101-char, and duplicate (different case, extra spaces) titles show the right message, create nothing, keep the input value, focus the input; error clears on typing |
| Order | add three tasks; list order is newest first; order holds under each filter |
| Toggle | toggles to completed and back; `createdAt` and position unchanged under All; completed styling and hidden "completed" text present |
| Filters | All/Active/Completed show the right tasks; default is All; `aria-pressed` correct; empty-state text per filter; active count updates |
| Delete | Delete opens the dialog naming the task; Confirm removes it; Cancel keeps it; Escape (simulated `cancel` then `close`) keeps it and state resets so a second Delete click reopens; backdrop click keeps it |
| Focus | after Cancel, focus is on the opener; after Confirm, focus is on the next task's Delete button, else the previous, else the input; toggle under Active moves focus to the next checkbox, else the previous, else the filter button; after a failed add, focus is on the input |
| Persistence | tasks saved to `localStorage` and restored on remount; corrupt stored value renders an empty list without error |
| Security | a title like `<img src=x onerror=alert(1)>` renders as literal text |
| Accessibility | `getByRole` queries succeed for form, list, buttons, dialog; error element has `role="alert"` |

Exit check: all tests pass.

### Step 7 — Verification

| Check | How | Pass condition |
|---|---|---|
| Lint | `npm run lint` | No errors (NFR-4.3) |
| Unit and component tests | `npm test` | All pass |
| Production build | `npm run build` | No errors or warnings (NFR-4.4) |
| Contrast | Compute the ratio for every text/background and control/background pair in the Step 5 table with a throwaway script (not committed) | Text at least 4.5:1; UI components and focus ring at least 3:1 (NFR-2.3); adjust tokens if any pair fails |
| Browser, viewports | Run the dev server and use the app at 320, 768, and 1280 px; also 200% zoom | Fully usable, no horizontal scroll (RD-1 to RD-9) |
| Browser, keyboard | Use every feature with the keyboard only | All operable, focus visible and never lost (NFR-2.2, FR-4.6, design-review D1 to D3) |
| Browser, dialog | In a real browser press Escape, click the backdrop, Cancel, Confirm; then reopen the same task | Dialog and state stay in sync (design-review D3; the jsdom stub cannot prove this) |
| Browser, persistence | Add tasks, reload; then set the storage key to invalid JSON and reload | Tasks restored; invalid data gives an empty list and no crash (FR-7) |
| Browsers | Chrome and Edge at minimum; Firefox and Safari if available | Core flows work (TC-5); note any browser not tested |
| Performance spot-check | Seed 500 tasks and toggle, filter, add | No visible lag (NFR-3.2) |

Results are recorded in `verification-report.md`. Any check that could not be run is listed as not run, with the reason.

### Step 8 — Review and release artifacts

| Artifact | Content |
|---|---|
| `review-report.md` | Self-review of the code against requirements, architecture, and design-review findings; list of deviations and their justification |
| `verification-report.md` | Step 7 results with evidence |
| `pr-description.md` | Summary, test plan, files changed, the Gate 6 staged-file list |

## 3. Final File Layout

```
Task Manager App Claude/
├── .gitignore  index.html  package.json  vite.config.js  eslint.config.js
├── requirements.md  architecture.md  design-review.md  impl-plan.md
└── src/
    ├── main.jsx  App.jsx  App.css  index.css
    ├── components/   TaskForm  TaskItem  TaskList  FilterBar  ConfirmDialog  (.jsx, .css, .test.jsx each)
    ├── hooks/        useTasks.js  useTasks.test.js
    ├── domain/       task  validation  filters  sorting  (.js and .test.js each)
    ├── services/     storage.js  storage.test.js
    └── test/         setup.js
```

`App.test.jsx` holds the integration tests from Step 6.

## 4. Requirements Traceability

| Requirement | Step(s) | Verified by |
|---|---|---|
| TC-1 to TC-4 | 0 | Build and file review |
| TC-5 | 7 | Browser checks |
| FR-1 Add | 1, 3, 4 | Step 1 and 6 tests |
| FR-2 Validation | 1, 4 | Step 1 and 6 tests |
| FR-3 Complete | 3, 4 | Step 3 and 6 tests |
| FR-4 Delete | 4 | Step 6 tests; Step 7 dialog check |
| FR-5 Filter | 1, 4 | Step 1 and 6 tests |
| FR-6 Ordering | 1, 4 | Step 1 and 6 tests |
| FR-7 Persistence | 2, 3 | Step 2, 3, 6 tests; Step 7 browser check |
| RD-1 to RD-9 | 5 | Step 7 viewport checks |
| NFR-2 Accessibility | 4, 5 | Step 6 tests; Step 7 keyboard and contrast checks |
| NFR-3 Performance | 4 | Step 7 spot-check |
| NFR-4 Quality | 0 to 6 | Lint, tests, build |
| NFR-5 Security | 4 | Step 6 security test; no `dangerouslySetInnerHTML` (grep in Step 7) |
| HITL-1 to HITL-11 | All | Gates in Section 6 |
| Design review D1 to D3, I1 to I6 | 3, 4, 5, 7 | See Step notes and Step 6 focus tests |

## 5. Risks and Mitigations

| # | Risk | Mitigation |
|---|---|---|
| 1 | jsdom `<dialog>` stub hides real browser behavior | Manual real-browser dialog check in Step 7 |
| 2 | Focus management is easy to get subtly wrong | Dedicated focus tests in Step 6; one `pendingFocusRef` mechanism instead of scattered `focus()` calls |
| 3 | Dependency versions change between install and review | `package-lock.json` is committed at Gate 6; install uses `npm install` once and the lockfile pins versions |
| 4 | `npm install` needs network access and runs third-party install scripts | Limited to the approved package list; review the install output; report any audit warnings in the verification report |
| 5 | Contrast tokens fail the real check | Step 7 contrast check with adjustments before sign-off |
| 6 | Local tool folders (`.codemie/`, `.claude/`) leaking into the repo | Listed in `.gitignore` (confirm at Gate 3); Gate 6 shows the exact staged file list |
| 7 | Scope creep (edit, search, clear completed) | Out of scope per requirements Section 2.2; any addition goes through HITL-7 |

## 6. Human Approval Gates

| Gate | Artifact | Happens |
|---|---|---|
| **Gate 3** | This plan | Now |
| **Gate 4a** (added at Gate 3) | Logic and state layer (Steps 0 to 3): setup, domain, storage, `useTasks`, with test results | After Step 3; UI work does not start until approved |
| Gate 4a result | **Approved 2026-12-09 (Pawan).** Steps 0 to 3 accepted. Accepted as reported: `@testing-library/dom` installed as a required peer of the approved testing packages; resolved major versions are React 19, Vite 8, Vitest 5, ESLint 10 (pinned by lockfile); `addTask` returns `ok` when the reducer-level duplicate guard drops a racing add | Done |
| Step 4 checkpoint result | **Approved 2026-12-10 (Pawan).** Step 4 accepted. Deviations accepted: no hidden "completed" text (checkbox state conveys it; strikethrough is not colour-only); App tests written ahead of Step 6 | Done |
| **Gate 4b** | Remaining code (Steps 4 to 6): components, styling, tests, with summary per step | After Step 6 |
| Gate 4b result | **Approved 2026-12-10 (Pawan).** Steps 4 to 6 accepted. Deviations accepted: whole label row is the 44 px checkbox target; stray `.vitest/` report folder removed; filter-button overflow at 320 px found in browser screenshots and fixed | Done |
| Step 7 result | **Approved 2026-12-10 (Pawan).** Verification accepted (verification-report.md). Gaps accepted as known limitations and to be documented in review-report.md and pr-description.md: Firefox and Safari untested, no screen reader or real-touch testing, emulated zoom, dev-build timing over 100 ms, verification script not kept in the repository | Done |
| **Gate 5** | `review-report.md`, `verification-report.md` | After Steps 7 and 8 |
| Gate 5 result | **Approved 2026-12-10 (Pawan).** Added to scope: `engines` field in `package.json`, `README.md`, and the browser verification script as `scripts/verify-browser.mjs` with `npm run verify:browser`. Decisions: no commit, push, or PR yet; keep branch name `master`; no remote, so remote and PR steps are skipped; all seven process documents are included in the repository | Done |
| **Gate 6** | `pr-description.md` and staged-file list | Final review before any commit; commits and pushes only on your explicit request |
| Gate 6 result | **Final review approved 2026-12-10 (Pawan).** No commit, push, or remote PR until explicitly requested. Nothing staged or committed at the time of approval | Done |

Between gates the agent stops and waits (HITL-1, HITL-5). If a step uncovers an ambiguity or needs a change outside the approved documents (a new dependency, a requirement tension, a design deviation), the agent pauses and asks (HITL-7), and an approved document is changed only through re-approval (HITL-11).

## 7. Definition of Done

- All Step 0 to 8 exit checks pass.
- `npm run lint` and `npm run build` are clean; all tests pass.
- Every FR, RD, and NFR marked SHALL is traced to a test or a recorded manual check.
- Acceptance criteria AC-1 to AC-12 in requirements.md are demonstrated.
- All design-review defects D1 to D3 are fixed and verified; improvements I1 to I6 are implemented or explicitly deferred with a reason in `review-report.md`.
- No dependency outside architecture.md Section 2.1; no `dangerouslySetInnerHTML`; no network calls.
- Gate 5 approved; no commit or push has happened without an explicit request.

## 8. Items to Confirm at Gate 3

1. `npm install` of the approved package list is authorized.
2. `.codemie/` and `.claude/` may be ignored via `.gitignore`.
3. Gate 4 is a single review after Steps 0 to 6. If you prefer an earlier checkpoint (for example after Step 3, when the logic layer is complete), say so.

---

**Approval (Gate 3)**

| Reviewer | Decision | Date | Comments |
|---|---|---|---|
| Pawan | Approve | 2026-12-09 | npm install of the approved package list authorized. `.codemie/` and `.claude/` to be ignored via `.gitignore`. Gate 4 is split: checkpoint review after Step 3 (logic and state layer) before UI work (Step 4 onward). |
