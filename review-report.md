# Task Manager Web Application — Review Report

| Field | Value |
|---|---|
| Document | review-report.md |
| Version | 1.0 |
| Status | Gate 5 approved (2026-12-10); see approval table. Changes made after that date are not covered by this approval. |
| Date | 2026-12-10 |
| Reviewed | Working tree (uncommitted at the time of review, 2026-12-10): 28 files under `src` (14 JS/JSX files with 564 lines including the test setup, 7 CSS files with 332 lines, 7 test files with 753 lines), config files, and project documents |
| Compared against | requirements.md v1.0, architecture.md v1.1, design-review.md, impl-plan.md, verification-report.md |
| Reviewer | The implementing AI agent (self-review). This is not an independent review, so Gate 5 is the independent check |

---

## 1. Conclusion

The implementation meets every SHALL requirement in requirements.md and every approved design decision, with the known limitations in Section 6. No blocking findings. There are 11 observations (Section 4), none of which affects correctness for the specified use. Gate 5 resolved O5 and O6 (and limitation L6) by adding an `engines` field, a README, and the verification script; O1 is kept as is (Section 8).

Fresh run on the final working tree: `npm run lint` clean, `npm test` 78/78 passed, `npm run build` clean.

## 2. Requirements Compliance

Status key: **Met** = implemented and verified; **Met, limited** = implemented, with a stated gap in verification; **Partial** = not fully demonstrated.

### 2.1 Technology constraints

| ID | Status | Evidence |
|---|---|---|
| TC-1 React function components and hooks | Met | `src/**/*.jsx`, hooks in `useTasks.js` |
| TC-2 Vite | Met | `vite.config.js`, `npm run build` |
| TC-3 JavaScript only | Met | No TypeScript files; types documented with JSDoc |
| TC-4 Client-only | Met | No requests leave the app origin (verification 5.5) |
| TC-5 Latest two versions of Chrome, Edge, Firefox, Safari | **Partial** | Chrome 158 and Edge 158 pass. Firefox and Safari not tested (accepted limitation L1) |

### 2.2 Functional requirements

| Group | Status | Evidence |
|---|---|---|
| FR-1 Add task (1.1 to 1.5) | Met | `TaskForm`, `useTasks.addTask`; component tests and browser checks; Enter and button both submit; input cleared and focused on success |
| FR-2 Validation (2.1 to 2.8) | Met | `validation.js` (13 unit tests); empty, whitespace, trim, 100-char limit, case-insensitive duplicate after trim (Gate 1 clarification); error with `role="alert"`, `aria-invalid`, `aria-describedby`; clears on typing |
| FR-3 Mark completed (3.1 to 3.5) | Met | `TOGGLE` reducer; strikethrough plus checkbox state, not colour only; `createdAt` and position unchanged under All |
| FR-4 Delete with confirmation (4.1 to 4.7) | Met, with note | `ConfirmDialog`. Names the task; Confirm, Cancel, Escape, backdrop; focus trapped and restored. FR-4.7 is met through native `<dialog>` modal semantics plus `aria-labelledby` and `aria-describedby`; there is no explicit `aria-modal` attribute (see O9) |
| FR-5 Filters (5.1 to 5.7) | Met | `filters.js`, `FilterBar`; default All; `aria-pressed`; per-filter empty messages; active count |
| FR-6 Newest first (6.1 to 6.4) | Met | `sorting.js`; tie-break by insertion; order verified under every filter |
| FR-7 Persistence (SHOULD) | Met | `storage.js`, isolated and optional; survives missing, corrupt, wrong-shape, and throwing storage (Gate 1 clarification honoured) |

### 2.3 Responsive design

| ID | Status | Evidence |
|---|---|---|
| RD-1 to RD-8 | Met | Mobile first; 320, 768, 1280 px checked; no horizontal scroll; all controls at least 44 × 44 px; long unbroken titles wrap; centred card on desktop; form and filters reflow; dialog fits |
| RD-9 (SHOULD) 200% zoom | Met, limited | Passes at 200% and 400% zoom and 200% text size; zoom was emulated, not done with the browser's own control (L4) |

### 2.4 Non-functional requirements

| ID | Status | Evidence |
|---|---|---|
| NFR-1.1 First-time user needs no instructions | **Partial** | Assessed by inspection only. No user testing (O10) |
| NFR-1.2 Immediate feedback | Met | Updates synchronous; announcements via status region |
| NFR-2.1 WCAG 2.1 AA (SHOULD) | **Partial** | Contrast, keyboard, reflow, text resize, target size, names and roles checked. No full audit tool run and no screen reader testing (L2) |
| NFR-2.2 Keyboard only, visible focus | Met | 13-stop Tab order and full flow verified in Chrome and Edge |
| NFR-2.3 Contrast | Met | Lowest text ratio 6.47:1; all UI parts above 3:1 (one browser-drawn checkbox border unmeasured) |
| NFR-2.4 Semantic HTML | Met | `main`, `form`, `label`, `ul/li`, `button`, `dialog`, single `h1` |
| NFR-3.1 Load under 2 s (SHOULD) | Met, limited | 66 ms on localhost with 500 tasks; broadband not measured |
| NFR-3.2 Updates under 100 ms at 500 tasks (SHOULD) | Met, limited | Production 29 to 67 ms. Dev-server build 62 to 362 ms (L5) |
| NFR-4.1 Small reusable components | Met | 6 components, 1 hook, 4 domain modules, 1 service |
| NFR-4.2 Logic separate from UI | Met | `src/domain` and `src/services` import no React |
| NFR-4.3 ESLint clean | Met | 0 errors, 0 warnings |
| NFR-4.4 Build clean | Met | No errors or warnings |
| NFR-4.5 Unit and component tests (SHOULD) | Met, with deviation | Domain, storage, hook, and all user flows tested; component tests run through `App`, not per component (O1) |
| NFR-5.1 No unsafe HTML | Met | No `dangerouslySetInnerHTML`; script-like title shown as text |
| NFR-5.2 No external data transfer | Met | Source has no network code; zero external requests in browser |

### 2.5 Human-in-the-loop process

| ID | Status | Evidence |
|---|---|---|
| HITL-1 No stage before approval | Met | Every stage started only after an explicit approval, recorded in each document's approval table |
| HITL-2 Approve, Request Changes, Reject offered | Met | Offered at every gate |
| HITL-3, HITL-4 Revision and rejection paths | Met, not exercised | No gate was rejected. Design review produced amendments A1 to A5, applied to architecture v1.1 |
| HITL-5 Explicit approval only | Met | All approvals were written user decisions |
| HITL-6 Reviewable artifacts with summaries and assumptions | Met | Each gate came with a summary, deviations, and open points |
| HITL-7 Ask on ambiguity | Met | Asked about repository location (P1), dependency install, `.gitignore`, extra peer package, checkpoint placement |
| HITL-8 No destructive action without approval | Met | The only deletions were my own scratch outputs (a stray `.vitest/` report folder and temporary browser processes) |
| HITL-9 No commit, push, or PR unless requested | Met | At the 2026-12-10 review, `git log` showed no commits and no remote was configured. Later Git activity is not covered by this evidence |
| HITL-10 Audit trail | Met | Approval tables in requirements, architecture, design review, impl-plan, and verification report; this report adds Gate 5 |
| HITL-11 Changes to approved items re-submitted | Met | Requirements clarifications recorded at Gate 1; architecture changed only through design-review approval; plan split of Gate 4 approved at Gate 3 |

## 3. Design Review Findings: Closure

All of D1 to D3, I1 to I6, and P1 are closed. Evidence is in verification-report.md, Section 7.

## 4. Review Observations

None is blocking. Severity is my judgement: **Low** = unlikely to affect users or maintainers; **Medium** = worth a decision.

| # | Observation | Severity | Detail and recommendation |
|---|---|---|---|
| O1 | No per-component test files | Medium | impl-plan.md Section 3 lists a `.test.jsx` beside each component. In practice all component behaviour is tested through `App.test.jsx` (33 tests), which exercises every component. Failures are therefore localised less precisely than with isolated tests. **Decision for you:** accept as is, or have me add small isolated tests for `TaskForm`, `FilterBar`, and `ConfirmDialog` (no new dependencies) |
| O2 | Stored data is checked for shape only | Low | `loadTasks` verifies types, not title rules. A hand-edited entry with an over-long, empty, or duplicate title would load and display normally. Not reachable through the UI. No change recommended |
| O3 | Duplicate check is `trim` and `toLowerCase` only | Low | Matches the Gate 1 clarification. It does not collapse inner spaces ("Buy  milk" differs from "Buy milk") or normalise Unicode forms or locale-specific casing. Acceptable for the scope |
| O4 | `addTask` returns `ok: true` if the reducer drops a racing duplicate | Low | Accepted at Gate 4a. The list stays correct; the user would see no error for an add that did nothing. Only reachable if two submits happen before a re-render |
| O5 | Tooling needs a recent Node, and this is not declared | Medium | `jsdom` requires Node `^22.22.2 \|\| ^24.15.0 \|\| >=26`, `vitest` `^22.12 \|\| ^24 \|\| >=26`, `vite` `^20.19 \|\| >=22.12`. Development used Node 24.21.0. `package.json` had no `engines` field and there is no `.nvmrc`, so an older Node fails with unclear errors. **Resolved at Gate 5:** `engines` field added (Section 8). No `.nvmrc`, as it was not requested |
| O6 | No README | Medium | Run, test, and build instructions existed only in the PR description. **Resolved at Gate 5:** `README.md` added (Section 8) |
| O7 | Every update re-renders all list items | Low | No memoisation. Fine in production at 500 tasks; slower in the dev build (L5). `React.memo` plus stable handlers is the option if headroom is wanted |
| O8 | Possible double announcements in screen readers | Low | The task count (`aria-live="polite"`) and the status region can both speak after one action. Not tested with a screen reader (L2). Easy to adjust if it proves noisy |
| O9 | No explicit `aria-modal` on the dialog | Low | A dialog opened with `showModal()` is modal and inert for the rest of the page, and exposes a dialog role through native semantics. Architecture 8 mentioned `aria-modal`; the native behaviour was judged sufficient and confirmed by the focus-trap check in Chrome and Edge |
| O10 | First-time usability not tested with people | Low | NFR-1.1 was judged by inspection: labelled input, visible buttons, plain messages |
| O11 | Test coverage not measured | Low | A coverage plugin is not in the approved dependency list. Coverage is argued by the requirement-to-test mapping instead |

## 5. Deviations From the Approved Documents

All were reported at the time. Items 1 to 6 were accepted at the gate named.

| # | Deviation | Accepted at |
|---|---|---|
| 1 | No visually hidden "completed" text on tasks; the checkbox state and strikethrough convey it | Step 4 checkpoint |
| 2 | App tests written during Step 4 instead of Step 6 | Step 4 checkpoint |
| 3 | Checkbox 44 px target is the whole label row, not the 24 px checkbox | Gate 4b |
| 4 | Gate 4 split into 4a and 4b, plus a Step 4 checkpoint | Gate 3 and Step 4 request |
| 5 | `@testing-library/dom` installed as a required peer of the approved testing packages | Gate 4a |
| 6 | The plan named no versions; `npm install` resolved React 19, Vite 8, Vitest 5, and ESLint 10 (latest at install time, pinned by the lockfile) | Gate 4a |
| 7 | Verification fixes V1 to V3: filter button sizing and wrapping in `FilterBar.css`, row wrapping in `TaskItem.css`, empty favicon link in `index.html` | Step 7 |
| 8 | Component tests are not split per component (O1) | **Open: for Gate 5** |
| 9 | **FR-4.3 wording deviation.** requirements.md FR-4.3 reads: `The dialog SHALL offer "Confirm" (delete) and "Cancel" actions`. The confirming button in `ConfirmDialog.jsx` is labelled "Delete", not "Confirm". Decision and rationale (Pawan): retain the "Delete" label because it clearly communicates the destructive action and preserves the existing functionality. Wording deviation only: behaviour (FR-4.4, AC-5, AC-6) is unchanged, and FR-4.3 in requirements.md is not amended. | Human decision, Pawan, 2026-12-25 (recorded here only; not in an approval table) |

## 6. Known Limitations

Accepted at the Step 7 approval and repeated here and in pr-description.md.

| # | Limitation | Consequence |
|---|---|---|
| L1 | **Firefox and Safari not tested.** Firefox is not installed here and Safari does not run on Windows | Chrome and Edge are both Chromium, so only one rendering engine is covered. Native `<dialog>`, `:focus-visible`, and `accent-color` behaviour elsewhere is unverified. TC-5 is therefore only partly demonstrated |
| L2 | **No screen reader testing** (NVDA, JAWS, VoiceOver) and **no automated accessibility audit tool** | ARIA names, roles, and descriptions are verified by tests, not by listening. WCAG 2.1 AA conformance is not claimed |
| L3 | **No real touch device testing** | 44 px target sizes are measured; touch interaction is not |
| L4 | **Zoom was emulated** with viewport and scale settings, not the browser's zoom control | Layout results should match; not proven with the real control |
| L5 | **Dev-server build misses the 100 ms target** at 500 tasks (toggle 265 ms, add 362 ms). Production build passes (29 to 67 ms) | Affects development experience only, and only with very long lists |
| L6 | ~~The browser verification script is not in the repository~~ **Resolved at Gate 5:** now `scripts/verify-browser.mjs`, run with `npm run verify:browser`. It is a manual tool: not part of `npm test`, not run automatically, and it needs Chrome or Edge installed | Results can be reproduced on any machine with a supported browser. Firefox and Safari remain untested because the script only drives Chromium browsers |
| L7 | Unchecked native checkbox border contrast was not measured | Browser default styling |
| L8 | Load time was measured on localhost only | Real network load time not measured |

## 7. Recommendation

Recommendation made at Gate 5 (decisions are recorded in Section 8 and the approval table):

1. **O1:** accept the single `App.test.jsx`, or add isolated component tests. *Not addressed in the decisions; kept as is.*
2. **O5 and O6:** add an `engines` field and a short `README.md`. *Done.*
3. **L6:** add the browser verification script under `scripts/`. *Done.*

Gate 6 is the final review of `pr-description.md` and the exact list of files to stage. As of 2026-12-10 nothing was committed, pushed, or opened as a pull request (the historical state, not the current repository), and none should be until you explicitly ask.

## 8. Gate 5 Resolutions and Changes After This Review

Made after the Gate 5 decisions. The working tree changed in these places only:

| Change | Detail |
|---|---|
| `package.json` | Added `engines.node` of `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` (the intersection of what jsdom, Vitest, ESLint, and Vite require, so every npm script works on any allowed Node) and the script `verify:browser`. Node 24.21.0 satisfies it. npm only warns on a mismatch unless `engine-strict` is set |
| `README.md` (new) | Quick start, commands, behaviour, layout, browser verification, known limitations, document index |
| `scripts/verify-browser.mjs` (new) | The Step 7 browser script, made portable: project root from the file location, browser lookup with `CHROME_PATH` / `EDGE_PATH` overrides, cross-platform process cleanup, exit code 1 on failure, dev-mode 500-task timing reported as informational, and a header comment |
| `eslint.config.js` | Added a block so the script is linted (Node and browser globals) |
| Process documents | Gate 5 approval and these resolutions recorded in this report, `impl-plan.md`, `verification-report.md`, and `pr-description.md` |

Two script defects were found and fixed while moving it. In one Edge run, Edge's own internal `edge://sync-confirmation-dialog` requests were counted as external network traffic, so the network check now counts only http(s) and ws(s) requests, and the script attaches to the `about:blank` tab it launched. Neither affects application code.

Re-run after these changes, on the final tree: `npm run lint` clean, `npm test` 78/78, `npm run build` clean, and `npm run verify:browser` passed 72/72 on Chrome 158 (production build), 72/72 on Edge 158 (two runs), and 71/72 plus 1 informational on Chrome against the dev server (the known timing, L5).

**O1** was not mentioned in the Gate 5 decisions. I have kept the single `App.test.jsx` as is; say so at final review if you want isolated component tests added.

---

**Approval (Gate 5)**

| Reviewer | Decision | Date | Comments |
|---|---|---|---|
| Pawan | Approve | 2026-12-10 | Decisions: add `engines` field and short README.md (O5, O6); add the browser verification script under `scripts/` (L6); no commit, push, or PR yet; keep branch name `master`; no remote, so skip remote and PR steps; include all seven process documents in the repository. O1 (isolated component tests) was not raised in the decisions and is kept as is. |
