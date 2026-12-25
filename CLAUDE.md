# CLAUDE.md — Task Manager App Claude

Persistent instructions for Claude Code in this repository. This file summarises the approved SDLC documents; it never overrides them. If this file and an approved document disagree, the approved document wins. Report the conflict to the human.

## 1. Project overview and technology stack

A client-side task manager built as an Agentic SDLC capstone, using Claude Code through CodeMie CLI. Users add, complete, delete (with confirmation), and filter personal tasks. The application is **already implemented and human-approved**.

| Concern | Choice |
|---|---|
| UI | React (function components and hooks); resolved version is React 19 |
| Build / dev server | Vite with `@vitejs/plugin-react` |
| Language | JavaScript (ES modules) with JSDoc types. **No TypeScript** |
| State | `useReducer` in `useTasks`; `filter` in `App` via `useState` |
| Styling | Plain CSS, custom properties, mobile-first. No CSS framework |
| Persistence | `localStorage` via `src/services/storage.js` only (optional) |
| Dialog | Native `<dialog>` with `showModal()` |
| Tests / lint | Vitest, React Testing Library, user-event, jsdom; ESLint |
| Runtime | Node `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` (see `engines`) |

Commands: `npm run dev`, `build`, `preview`, `lint`, `test` (`vitest run`), `test:watch`, `verify:browser -- [chrome|edge] [preview|dev]`.

## 2. Approved requirements (source: requirements.md v1.0, Gate 1)

Authoritative IDs live in requirements.md; cite them, do not paraphrase them into new requirements.

**Functional**
- FR-1 Add: Enter or Add button; new task has `completed=false`, unique `id`, `createdAt`; input clears and keeps focus.
- FR-2 Validation: reject empty or whitespace-only; trim; max 100 characters after trim; reject duplicates (case-insensitive after trim, compared against all tasks including completed); specific error next to the input, exposed with `role="alert"` and `aria-describedby`; error clears on edit.
- FR-3 Toggle completed and back; visually distinct without relying on colour alone; `createdAt` and position unchanged.
- FR-4 Delete only via a confirmation dialog naming the task; Confirm deletes; Cancel, Escape, and backdrop click keep the task; modal, focus trapped, focus handled per architecture 7.8.
- FR-5 Filters All / Active / Completed (default All, not persisted); selected state exposed (`aria-pressed`); per-filter empty-state messages; active count.
- FR-6 Newest first under every filter; deterministic tie-break by insertion order.
- FR-7 Persistence is a **SHOULD**. Missing, corrupt, or throwing storage must give an empty list and no crash.

**Responsive (RD-1 to RD-9):** mobile-first from 320 px; breakpoints at 600 and 1024 px; no horizontal scroll; 44 x 44 px touch targets; long titles wrap; centred max-width on desktop; dialog fits viewport; usable at 200% zoom.

**Non-functional:** keyboard-only operation with visible focus; contrast 4.5:1 text and 3:1 UI (NFR-2); semantic HTML; ESLint clean; `npm run build` clean; no `dangerouslySetInnerHTML`; no data sent to any external service (NFR-5).

**Gate 1 resolutions:** duplicates rejected (case-insensitive, trimmed); 100-character limit; localStorage stays SHOULD; "Clear completed" is out of scope.

**Out of scope (do not add without approval):** accounts, backend or API, task editing, due dates, priorities, categories, search, drag-and-drop, notifications, i18n, "Clear completed".

## 3. Architecture and implementation constraints (source: architecture.md v1.1)

- Layers with one-way dependencies: components, then `useTasks` hook, then `src/domain` (pure) and `src/services/storage.js`.
- `src/domain` and `src/services` must not import React. Components never touch `localStorage` or the reducer directly.
- Only `storage.js` touches `localStorage`. Storage key: `taskManager.tasks.v1`.
- Visible tasks and active count are **derived during render**, never stored. The stored array is never re-sorted in place.
- IDs are created in `addTask` (not in the reducer) so the reducer stays pure. The `ADD` reducer also rejects duplicates (design-review I4).
- `ConfirmDialog`: React state is the source of truth. Effect-driven `showModal()`/`close()` guarded by `open`; `cancel` and `close` events call `onCancel`; backdrop click only when `event.target === dialogElement`; no padding on the `<dialog>`, padding on an inner wrapper; Cancel gets initial focus.
- Focus must never fall to `<body>` after a user action (architecture 7.8). Focus moves through `pendingFocusRef` in `App`, not scattered `focus()` calls.
- Input has no `maxLength` attribute, so over-length input reports the validation message.
- **Dependency allow-list (architecture 2.1):** runtime `react`, `react-dom`; build `vite`, `@vitejs/plugin-react`; test `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`; lint `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`. `@testing-library/dom` is accepted only as a transitive peer (Gate 4a). **Any other package needs explicit human approval.**
- No state-management library, router, UI kit, CSS framework, error boundary, network call, analytics, or third-party script.

## 4. Human-in-the-loop (HITL) approval requirements

Source: requirements.md Section 9. These bind every session.

- Stages and gates: Requirements (1), Architecture and design review (2), Implementation plan (3), Implementation (4, split 4a/4b), Review and verification (5), Release / PR description (6). Do not start a stage until the previous gate is approved (HITL-1).
- Approval must be an **explicit written human decision**: Approve, Request Changes, or Reject. Silence, elapsed time, or a previous session's approval for a different artifact is not approval (HITL-5).
- Present each artifact with a short summary, assumptions, deviations, and open questions (HITL-6).
- Ask the human when requirements are ambiguous or a choice affects scope, dependencies, or design. Do not assume (HITL-7).
- Changes to approved requirements go back through Gate 1; changes to approved architecture, plan, or reports go through re-approval (HITL-11).
- Significant human approval decisions (gate approvals, change requests, rejections, accepted deviations or limitations) must be recorded in the appropriate evidence document, normally the approval table of the relevant document (HITL-10). Existing documents are **never modified automatically**: name the target document, propose the exact entry text, and write it only after the human instructs. Until it is recorded, say in the session handoff that the decision is unrecorded.
- Never approve on the human's behalf, and never write an approval row they did not give.
- **Merge approval is a human decision only.** Do not state or imply that the work is approved for merge, release, or final sign-off.

## 5. Read-only analysis rules

For review, audit, explanation, and "what is the state of X" tasks:
- Use only read-only tools (Read, Glob, Grep, read-only git such as `status`, `log`, `diff`, `show`).
- Do not edit, create, delete, format, or stage files; do not install packages; do not start servers or run builds or tests unless the human asked for that.
- Report findings with `file_path:line_number` references and say which document and requirement ID each relates to.
- Say plainly what was **not** inspected. Do not fill gaps with assumptions.
- State the scope of analysis up front and keep recommendations separate from facts.

## 6. Implementation change rules

- The application is implemented. **Make no application, test, config, or style change unless the human has explicitly requested it and the change traces to an approved requirement, design item, or defect.**
- Before changing code: name the requirement or finding it addresses, list the files to touch, and get approval for anything beyond a trivial fix.
- Smallest change that solves the problem. No refactoring, new abstractions, extra features, or speculative error handling.
- Keep the layering and the dependency allow-list (Section 3). Update or add tests beside the code (`*.test.js`, `*.test.jsx`); component flows are tested through `src/App.test.jsx`.
- Do not weaken a test, lint rule, or accessibility behaviour to make a check pass.
- Default to no comments; add one only to explain a non-obvious WHY.
- Never delete or overwrite files without approval. Scratch files you created yourself may be removed.

## 7. Code review and verification expectations

- A self-review by an AI agent is **not** independent review (review-report.md says so). Human gate approval is the independent check.
- Verification claims need evidence from a command or check that was actually run in the current session: command, result, date. Cite earlier reports as "recorded in verification-report.md", not as fresh results.
- Standard checks: `npm run lint`, `npm test`, `npm run build`; browser checks via `npm run verify:browser` (Chrome or Edge only). Run them only when the human asks, or when the approved plan for the current task requires it.
- Review against: requirements.md IDs, architecture.md decisions, design-review D1 to D3 and I1 to I6, and the acceptance criteria AC-1 to AC-12.
- List any check that was not run, with the reason. Never write "pass" for something unverified.
- Review findings carry severity and a recommendation. The human decides what to fix.

## 8. Documentation synchronization rules

- Process documents: `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`, `review-report.md`, `verification-report.md`, `pr-description.md`, plus `README.md`.
- Approved documents are **not edited without explicit human instruction**. A code change that makes a document wrong must be reported, with a proposed text change, before the document is touched.
- When a requested change affects behaviour, flag which documents would need updates: README (behaviour, commands, limitations), architecture (design), verification-report and review-report (evidence, limitations), pr-description.
- Keep numbers consistent across documents (test counts, limitation IDs L1 to L8, observation IDs O1 to O11). Do not update a count without re-running the check that produced it.
- Never rewrite or backdate an approval table.
- Several documents still show a "Draft — pending approval" status line although their approval tables record approval. Treat the approval table as the record, and mention the mismatch rather than silently fixing it.

## 9. Known limitations and unresolved risks

Accepted by the human at Step 7 and Gate 5. Do not remove or soften them without new evidence.

- L1 Firefox and Safari **not tested** (TC-5 only partly demonstrated; only Chromium covered).
- L2 No screen reader testing and no automated accessibility audit. **WCAG 2.1 AA conformance is not claimed.**
- L3 No real touch device testing. L4 Zoom was emulated.
- L5 Dev-server build exceeds 100 ms at 500 tasks (production 29 to 67 ms). L7 Native checkbox border contrast unmeasured. L8 Load time measured on localhost only.
- O1 No per-component test files; flows are tested through `App.test.jsx`. Kept as is; not raised at Gate 5.
- O2 Stored data is checked for shape, not title rules.
- O3 Duplicate check is `trim` plus `toLowerCase` only.
- O4 `addTask` returns `ok` if the reducer drops a racing duplicate.
- O7 (Low) Every update re-renders all list items. No memoisation; fine in production at 500 tasks, slower in the dev build (L5). `React.memo` plus stable handlers is the option if headroom is wanted.
- O8 Possible double screen-reader announcements.
- O9 No explicit `aria-modal` (native `showModal()` semantics relied on).
- O10 First-time usability not tested with people.
- O11 (Low) Test coverage not measured. A coverage plugin is not in the approved dependency list; coverage is argued by the requirement-to-test mapping instead.
- Accepted deviations: no hidden "completed" text; the 44 px checkbox target is the whole label row; `@testing-library/dom` as a peer; resolved major versions React 19, Vite 8, Vitest 5, ESLint 10.
- Accepted risks R3 (two tabs overwrite one storage key) and R2 (Safari older than 15.4).
- NFR-1.1 and NFR-2.1 are only **Partial** in review-report.md.

## 10. Git and Pull Request safety rules

- **Read-only Git inspection is permitted** (for example `status`, `log`, `diff`, `show`, `branch --list`, `stash list`, `rev-parse`), unless a task's own instructions forbid Git.
- **Git operations that change repository state require explicit human approval** for that specific action (HITL-9). This includes `add`, `commit`, `push`, `merge`, `rebase`, `reset`, `checkout`/`switch`, `stash` (push/pop/drop), `tag`, creating or deleting branches, `clean`, and `restore`.
- Never force-push, rewrite published history, skip hooks, or change Git config.
- Stage named files only. Never `git add .` or `git add -A`. Show the exact staged-file list and get approval before committing.
- Do not push, open, edit, comment on, or merge a pull request unless asked. A request to create a PR is not approval to merge.
- Never commit secrets or local tool state (`.codemie/`, `.claude/audit/`, `.claude/settings.local.json`, `.env*` are ignored), or `node_modules/`, `dist/`, `coverage/`. `.claude/agents/`, `.claude/skills/`, `.claude/hooks/` and `.claude/settings.json` are eligible for Git tracking (see `.gitignore`).
- Commit messages and PR descriptions: factual, tied to requirement or finding IDs, with no unverified claims. Add the attribution lines the session instructs.
- Check the current branch and `git status` before any approved Git action. The base branch is `master`. The documents were written when the repository had no commits and no remote, so verify the current state rather than relying on them.

## 11. Guidelines for agents, prompts, skills, and hooks

- Subagents, skills, prompts, and hooks must obey every rule in this file. Delegating does not relax a gate; a subagent never approves anything.
- Creating or editing agents, skills, hooks, slash commands, or settings (`.claude/`, `.codemie/`) needs explicit human approval first. `.codemie/` is git-ignored and local-only. In `.claude/`, agents, skills, hooks and `settings.json` are eligible for Git tracking (`.gitignore` lines 7-11); `.claude/audit/` and `.claude/settings.local.json` remain ignored.
- Hooks and automation must not commit, push, install packages, delete files, or call external services without approval.
- Subagents are read-only by default. Give them a self-contained brief: scope, files, what to report, and "do not modify files". Review their output before relying on it; their summary is not evidence.
- Prompts and skills must not embed approval, secrets, or fabricated results, and must require reporting what was not checked.
- Prefer the narrowest tool for each job: Read, Glob, Grep, Edit, Write over shell equivalents.

## 12. Session continuity and evidence preservation

- At the start of a session, read this file and the approval tables of the documents relevant to the task. Read-only Git inspection (`git status`, `git log`) is permitted, and preferred over trusting remembered state, unless the current task explicitly prohibits Git operations. State-changing Git operations always require explicit human approval (Section 10).
- Treat conversation memory and earlier summaries as hints. Re-verify any file, flag, or result before acting on it.
- Preserve evidence: do not delete or overwrite verification output, screenshots, or reports. `verify:browser` writes results to a temporary folder; report its path and do not claim the files are in the repository.
- Never fabricate results, counts, timings, approval entries, or browser coverage. If a check was not run, write "not run" and why.
- When ending or handing off a session, state: what changed (or "nothing"), what was run and its result, what is pending, and which gate awaits human decision.
- Significant human approval decisions must be recorded in the appropriate evidence document (Section 4). Recording never triggers an automatic edit: propose the entry and write it only after the human instructs.
