# Add Task Manager web app (React + Vite)

| Field | Value |
|---|---|
| Document | pr-description.md |
| Status | **Draft for Gate 5 and Gate 6 review (2026-12-10). At that date no commit, push, or pull request existed. This describes the repository on 2026-12-10, not its current state or GitHub status.** |
| Repository | `Task Manager App Claude/` (own Git repository; at 2026-12-10: branch `master`, no commits, no remote) |
| Date | 2026-12-10 |

---

## Summary

- Adds a client-only Task Manager built with React 19 and Vite 8 in JavaScript: add tasks with validation, mark them completed, delete with a confirmation dialog, filter All / Active / Completed, newest first, responsive from 320 px up.
- Built through a gated, human-in-the-loop process. Requirements, architecture, design review, implementation plan, two code checkpoints, and verification were each approved in writing before the next stage started. The approval trail is in the tables at the end of each document.
- Task persistence in `localStorage` is optional by design: a missing, corrupt, or unavailable store gives an empty list instead of an error.

## Behaviour

| Feature | How it works |
|---|---|
| Add | Enter or the Add button. Input is cleared and refocused on success; refocused with the error on failure |
| Validation | Empty or whitespace-only rejected; trimmed; 100-character maximum; duplicates rejected case-insensitively after trimming (including against completed tasks). Error shown under the input and announced |
| Complete | Checkbox toggles completed and active. Completed tasks use strikethrough (not colour alone) |
| Delete | Delete button opens a modal naming the task. Confirm deletes; Cancel, Escape, or a click outside keeps it. Focus is trapped in the dialog and moves to a sensible neighbour afterwards |
| Filter | All, Active, Completed with a count of tasks left and a message when a view is empty |
| Order | Newest first under every filter; ties broken by insertion order |
| Layout | Single column on phones; input and Add share a row from 600 px; centred card from 1024 px. All controls at least 44 × 44 px |
| Accessibility | Keyboard-operable with a visible focus ring; focus never falls to the page when a task leaves the view; status messages for completed, reactivated, and deleted tasks |

## Architecture in brief

Three layers with one-way dependencies: components, then the `useTasks` hook, then pure domain functions and a storage adapter. Domain code (`validation`, `filters`, `sorting`, `task`) and storage import no React. The visible list is derived at render time, never stored. See `architecture.md` for details and the alternatives considered.

## Test plan

Results from the final working tree.

- [x] `npm run lint`: no errors or warnings
- [x] `npm test`: 7 files, 78 tests passed (domain 26, storage 7, hook 12, application flows 33)
- [x] `npm run build`: succeeds with no warnings
- [x] `npm audit`: 0 vulnerabilities
- [x] No `dangerouslySetInnerHTML`, no network calls in source; zero external requests in the browser
- [x] Contrast: every measured text and UI pair meets WCAG AA (lowest text ratio 6.47:1)
- [x] Keyboard-only: 13-stop Tab order, visible focus on each stop, full add / filter / toggle / delete flow
- [x] Layouts at 320, 768, and 1280 px; 200% and 400% zoom; 200% text size
- [x] Chrome 158 and Edge 158: 72/72 browser checks each, including dialog Escape, backdrop, focus trap, persistence, corrupt storage, and 500-task timing (re-run from `scripts/verify-browser.mjs` on the final tree)
- [ ] Firefox and Safari: **not tested**
- [ ] Screen reader and real touch device: **not tested**

Details: `verification-report.md`. Requirement-by-requirement status: `review-report.md`.

## Known limitations

Accepted at the Step 7 approval.

1. **Firefox and Safari were not tested.** Firefox is not installed on the machine used, and Safari does not run on Windows. Chrome and Edge share one engine, so TC-5 is only partly demonstrated. Please check native `<dialog>` and focus rings in Firefox and Safari before relying on them.
2. **No screen reader testing and no automated accessibility audit.** Roles, names, and descriptions are covered by tests, but announcements were not heard. WCAG 2.1 AA conformance is not claimed.
3. **No real touch device testing.** Target sizes are measured, touch behaviour is not.
4. **Zoom was emulated** through viewport and scale settings, not the browser's zoom control.
5. **Dev-server timing:** with 500 tasks, toggle and add take about 245 to 362 ms in the development build. The production build takes 29 to 67 ms (target: under 100 ms).
6. **The browser verification script covers Chrome and Edge only.** It is kept in the repository as `scripts/verify-browser.mjs` (`npm run verify:browser`), but it is a manual tool: it is not part of `npm test` or any automated pipeline, and it needs Chrome or Edge installed.
7. Load time was measured on localhost only, and the unchecked native checkbox border contrast was not measured.

Observations in `review-report.md`: O5 (declare the Node version), O6 (README), and L6 (keep the script) were resolved at Gate 5. O1 stays as is: component behaviour is tested through `App.test.jsx` rather than in per-component test files.

## Running it

Requires Node 22.22+ or 24.15+, declared in the `engines` field of `package.json` (npm warns on other versions; it does not block the install).

```
npm install
npm run dev       # development server
npm test          # run all tests once
npm run lint      # ESLint
npm run build     # production build into dist/
npm run preview   # serve the production build
npm run verify:browser -- chrome preview   # real-browser checks (run npm run build first)
```

See `README.md` for more.

## Dependencies

Runtime: `react`, `react-dom`. Dev: `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`. This is the list approved in `architecture.md` 2.1. `@testing-library/dom` is installed automatically as a required peer package (accepted at Gate 4a).

## Files in this change

43 files, all new.

| Area | Files |
|---|---|
| Process documents (audit trail) | `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`, `verification-report.md`, `review-report.md`, `pr-description.md` |
| Project docs | `README.md` |
| Project config | `package.json`, `package-lock.json`, `vite.config.js`, `eslint.config.js`, `index.html`, `.gitignore` |
| Tooling | `scripts/verify-browser.mjs` |
| App | `src/main.jsx`, `src/App.jsx`, `src/App.css`, `src/index.css` |
| Components | `src/components/`: `TaskForm`, `TaskItem`, `TaskList`, `FilterBar`, `ConfirmDialog` (each `.jsx` and `.css`) |
| State and logic | `src/hooks/useTasks.js`, `src/domain/{task,validation,filters,sorting}.js`, `src/services/storage.js` |
| Tests | `src/App.test.jsx`, `src/domain/*.test.js` (4), `src/services/storage.test.js`, `src/hooks/useTasks.test.js`, `src/test/setup.js` |

Not included (ignored): `node_modules/`, `dist/`, `.codemie/`, `.claude/audit/`, `.claude/settings.local.json`. `.claude/agents/`, `.claude/skills/`, `.claude/hooks/` and `.claude/settings.json` are eligible for Git tracking (`.gitignore` lines 7-11) but are not in the 43-file list above; including them is a separate human decision.

## Gate 6: proposed commit (a proposal as of 2026-12-10; not executed then)

Files are staged by name only. The repository root is the project folder, so the earlier home-directory repository is not involved. Branch stays `master`; at 2026-12-10 there was no remote, so nothing was to be pushed and no pull request opened. These steps were proposals from that date, not statements about current GitHub status.

```
git add .gitignore README.md architecture.md design-review.md eslint.config.js \
  impl-plan.md index.html package.json package-lock.json pr-description.md \
  requirements.md review-report.md verification-report.md vite.config.js \
  scripts src
git status            # confirm exactly the 43 files above are staged
git commit            # message below
```

Proposed commit message:

```
Add Task Manager app with requirements, design, and verification docs

React + Vite client-only task manager: add with validation, complete,
delete with confirmation, All/Active/Completed filters, newest first,
responsive layout, optional localStorage persistence. Includes the gated
SDLC documents that record each human approval.

Co-Authored-By: Claude Code <noreply@anthropic.com>
```

Decisions made at Gate 5:

1. **Commit, push, PR:** not yet. Nothing is run until you explicitly ask (HITL-9).
2. **Branch name:** keep `master` for now; it can be renamed later.
3. **Remote and PR:** no remote URL yet, so remote and PR steps are skipped.
4. **Documents:** all seven process documents are included in the repository.
5. **Added at Gate 5:** `engines` field, `README.md`, and `scripts/verify-browser.mjs`.

Open as of 2026-12-10: whether to commit now, and the commit message above.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
