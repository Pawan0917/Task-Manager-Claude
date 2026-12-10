# Task Manager Web Application — Design Review

| Field | Value |
|---|---|
| Document | design-review.md |
| Version | 1.0 |
| Status | Draft — pending human approval |
| Reviewed artifacts | requirements.md v1.0 (Gate 1 approved), architecture.md v1.0 (Gate 2 approved) |
| Review date | 2026-12-09 |
| Method | Static review of the documents: requirement-by-requirement coverage check, then walk-through of each user flow looking for state, focus, and accessibility gaps. No code exists yet, so nothing was executed. |

---

## 1. Summary

The architecture covers every functional requirement and the design is appropriately small. The layering (UI, hook, pure domain, storage) is sound and keeps the logic testable.

The review found **3 defects that should be fixed before implementation**, **6 improvements** worth adopting, and **1 process risk** in the repository setup. All three defects are in keyboard and screen-reader behavior, not in the data or logic design. None requires changing the stack or the module structure.

**Recommendation: Approve with conditions.** Adopt amendments A1 to A3 (Section 4) into the architecture before the implementation plan is written. The remaining items can be handled in the plan or during implementation.

## 2. Requirements Coverage

| Requirement group | Covered by | Verdict |
|---|---|---|
| TC-1..TC-5 | Architecture Sections 1, 2 | Covered |
| FR-1 Add | `TaskForm`, `addTask`, `createTask` | Covered |
| FR-2 Validation | `validateTitle`, error region with `role="alert"` | Covered; see I5 |
| FR-3 Complete | `TOGGLE`, `TaskItem` | Covered; see D2 |
| FR-4 Delete | `taskPendingDelete`, `ConfirmDialog` | **Gap on FR-4.6; see D1, D3** |
| FR-5 Filter | `filterTasks`, `FilterBar`, empty states | Covered; see D2 |
| FR-6 Ordering | `sortNewestFirst` with index tie-break | Covered |
| FR-7 Persistence (SHOULD) | `services/storage.js`, isolated | Covered; see I6 |
| RD-1..RD-9 | Mobile-first CSS, three breakpoints | Covered; see I1 |
| NFR-2 Accessibility | Section 8 | Covered; see D1, D2, I1, I2 |
| NFR-3 Performance | Derived data memoized, up to 500 tasks | Covered |
| NFR-4 Quality | Layering, ESLint, Vitest | Covered; see I3 |
| NFR-5 Security | React escaping, validated storage | Covered |
| HITL-1..11 | Stage gates; approval tables in each document | Covered; see P1 |

Clarifications from Gate 1 are reflected correctly: duplicate detection is case-insensitive after trimming (`validation.js`), and persistence is optional and isolated.

## 3. Findings

Severity: **Defect** = design contradicts or fails a stated requirement. **Improvement** = not wrong, but adopting it lowers risk or rework. **Process** = about how the work is run, not the design.

### Defects

#### D1. Focus return after confirmed delete is impossible as written
- **Where:** architecture.md Section 7.6 ("focus returns to the Delete button that opened it") against FR-4.6.
- **Problem:** That rule holds for Cancel. After Confirm, the task and its Delete button are removed from the DOM, so there is nothing to return focus to. Focus would fall to `<body>`, and keyboard and screen-reader users lose their place.
- **Fix:** Define two behaviors. On Cancel, Escape, or backdrop click, return focus to the originating Delete button. On Confirm, move focus to the Delete button of the next task in the visible list, else the previous one, else the task input. Implement by tracking the index of the deleted item before dispatch and focusing after the render commit.

#### D2. Focus loss when a toggle removes the item from the filtered view
- **Where:** FR-3 and FR-5.5 with the Active or Completed filter selected.
- **Problem:** Toggling a task while a non-All filter is selected removes it from the visible list immediately. The checkbox that has focus disappears, and focus falls to `<body>`. The same keyboard-user problem as D1.
- **Fix:** Apply the same rule as D1: after the render, focus the checkbox of the next visible task, else the previous one, else the filter button for the current filter. Optionally announce the change through a polite live region (for example, "Task completed").

#### D3. Native `<dialog>` can close without React knowing
- **Where:** architecture.md Section 6 (`ConfirmDialog`) and Section 7.6.
- **Problem:** The browser closes a modal `<dialog>` itself on Escape. If `taskPendingDelete` is only cleared by the Confirm and Cancel buttons, the state stays non-null after Escape. The dialog is then closed while the app believes it is open, and the next Delete click on the same task does not re-trigger the open effect.
- **Fix:** Specify that `ConfirmDialog` listens to the dialog's `close` event (and `cancel`) and calls `onCancel`, so the DOM is never the source of truth. Open with `showModal()` in an effect keyed on the task. Backdrop clicks must compare `event.target === dialogElement`, which requires that the dialog has no padding and that content sits in an inner wrapper element.

### Improvements

#### I1. Touch targets for native checkboxes
RD-4 requires 44 × 44 px targets. A default checkbox is about 16 px. Specify that the checkbox is wrapped in a `<label>` styled to at least 44 × 44 px (or the checkbox is enlarged with `appearance` and sized CSS), and that the same applies to the Delete and filter buttons.

#### I2. Concrete color tokens for contrast
NFR-2.3 sets contrast ratios, but the architecture says only that tokens are "chosen" to meet them. Add the actual token values (text, muted text, completed-task text, border, focus ring, danger button, backgrounds) to the implementation plan, and check each pairing. Pay particular attention to the reduced-emphasis completed text, which tends to fall below 4.5:1.

#### I3. List the exact dev dependencies
Section 12 mentions `user-event` and `renderHook`, but Section 2 does not list the packages. The plan should name them: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, plus ESLint and its React plugins. This avoids a mid-implementation surprise about what is allowed under the "no extra dependencies" stance.

#### I4. Stale-closure risk on rapid duplicate submits
`addTask` validates against `tasks` captured at render time. Two submits of the same title dispatched before a re-render could both pass the duplicate check. React usually re-renders between discrete events, so the risk is low. A cheap safeguard is to run the duplicate check inside the `ADD` reducer case as well, ignoring the action if a duplicate exists. This keeps the reducer a safe last line of defense. Optional.

#### I5. Return focus to the input after a failed submit
FR-1.4 covers focus after success only. If the user submits by clicking Add and validation fails, focus stays on the button. Specify that the input is refocused on failure too, so the user can correct and resubmit immediately and the `role="alert"` message is read in context.

#### I6. Persistence write on first render
The save effect runs on mount and writes back what was just loaded. If stored data was corrupt, this overwrites it with `[]`, which is acceptable and arguably desirable, but it should be a stated decision. Also note that React StrictMode runs effects twice in development. This is harmless here because the save is idempotent. Record both points in the plan so they are not mistaken for bugs.

### Process

#### P1. Git repository is rooted at the home directory
`git rev-parse --show-toplevel` reports `C:/Users/Pawan_Bhandari`, not the project folder. The project folder `Task Manager App Claude` sits inside a home-directory repository that also shows hundreds of unrelated untracked paths, including a separate, older `Task Manager App` folder. The project folder itself has no `.git`.
- **Risk:** At the release gate, `git add .` or `git add -A` would stage unrelated personal and configuration files. Commits would also mix with the earlier history there.
- **Mitigation options (for the human to choose):**
  1. Run `git init` inside `Task Manager App Claude` so the project has its own repository (recommended).
  2. Keep the home-level repository and stage only named project files, with no broad adds.
- **Either way:** nothing is committed or pushed without an explicit request (HITL-9), and Gate 6 must show the exact staged file list.

## 4. Proposed Amendments to architecture.md

architecture.md is approved, so these changes are proposed here and will be applied only after you approve this review (HITL-11).

| ID | Section | Change |
|---|---|---|
| A1 | 7.6 Delete Flow | Replace the focus rule with the two-case behavior in D1 |
| A2 | New 7.8 Focus Management | Document the focus targets for add success, add failure (I5), delete, and toggle under a filter (D2), and add the optional live announcement |
| A3 | 6 / 7.6 ConfirmDialog | Specify `close` and `cancel` event handling, effect-driven `showModal()`, and backdrop-click target check (D3) |
| A4 | 9 Responsive | State the 44 × 44 px target mechanism for checkboxes (I1) |
| A5 | 2 Technology Choices | Add the dev dependency list (I3) |

Items I2, I4, and I6 are carried into the implementation plan rather than the architecture.

## 5. Design Strengths (keep as is)

- Derived list instead of stored sorted state removes a class of sync bugs and satisfies FR-3.5 for free.
- Pure domain functions with no React imports make the validation, filter, and sort rules cheap to test.
- IDs are created in `addTask`, not inside the reducer, so the reducer stays pure and StrictMode-safe.
- Storage isolation makes persistence genuinely optional, matching the Gate 1 clarification.
- Native `<dialog>` removes the need for a focus-trap dependency.
- Validation messages are specific and ordered deterministically, so each failure has one clear message.

## 6. Residual Risks (unchanged from architecture.md Section 15)

| # | Risk | Status |
|---|---|---|
| R1 | jsdom lacks full `<dialog>` support | Stub in test setup; add a manual browser check for D3 behavior, since a stub cannot prove it |
| R2 | Safari below 15.4 lacks `<dialog>` | Accepted under TC-5 |
| R3 | Two tabs overwrite one storage key | Accepted; single-user assumption |
| R4 | Equal `createdAt` after reload | Mitigated by array-order tie-break |

## 7. Next Step (HITL gate)

This review is the artifact for the design-review gate. After your decision:

- **Approve:** I apply amendments A1 to A5 to `architecture.md` (recorded as v1.1 with a change note), then write `impl-plan.md`.
- **Approve with changes:** tell me which findings to drop or alter.
- **Reject:** I revisit the design before anything else proceeds.

Please also say which option you prefer for P1 (separate `git init`, or the existing repository with named-file staging).

---

**Approval (Design Review Gate)**

| Reviewer | Decision | Date | Comments |
|---|---|---|---|
| Pawan | Approve | 2026-12-09 | Apply A1 to A5 to architecture.md. P1: use a separate Git repository inside the project folder. |
