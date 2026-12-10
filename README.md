# Task Manager
This implementation was created using Claude Code via CodeMie CLI as part of the Agentic SDLC Capstone project.
A small client-side task manager built with React and Vite in JavaScript. Add tasks, mark them completed, delete them with a confirmation, and filter by All, Active, or Completed. Newest tasks come first, and the layout works from 320 px phones up to desktop.

## Quick start

Requires Node 22.22+ or 24.15+ (see `engines` in `package.json`).

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run all unit and component tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run verify:browser -- [chrome\|edge] [preview\|dev]` | Run the real-browser verification (see below) |

## Behaviour

- **Add:** type a title and press Enter or Add. Titles are trimmed, must not be empty, may be at most 100 characters, and must not duplicate an existing task (compared ignoring case and surrounding spaces).
- **Complete:** tick the checkbox to mark a task completed; tick again to reopen it. Completed tasks are struck through.
- **Delete:** the Delete button opens a confirmation naming the task. Confirm, Cancel, Escape, or a click outside closes it.
- **Filter:** All, Active, or Completed, with a count of tasks left.
- **Persistence:** tasks are saved in the browser's `localStorage` and restored on reload. This is optional: if storage is missing, corrupt, or blocked, the app starts empty and keeps working in memory.
- **Accessibility:** fully keyboard-operable with a visible focus ring, labelled controls, and status announcements.

## Project layout

```
src/
  App.jsx             composition, filter and delete state, focus management
  components/         TaskForm, TaskItem, TaskList, FilterBar, ConfirmDialog (+ CSS)
  hooks/useTasks.js   task state (reducer) and persistence wiring
  domain/             pure logic: task, validation, filters, sorting
  services/storage.js localStorage adapter (the only code that touches storage)
  test/setup.js       test setup, including a stub for the <dialog> API in jsdom
scripts/
  verify-browser.mjs  real-browser verification (contrast, keyboard, zoom, flows)
```

Tests sit beside the code they cover (`*.test.js`, `*.test.jsx`). The application flows are tested through `src/App.test.jsx`.

## Browser verification

`npm run verify:browser` drives headless Chrome or Edge against the app and checks colour contrast, keyboard-only use, zoom and text-size reflow, the delete dialog, the main flows, persistence, 500-task timing, and console and network activity. Run `npm run build` first for the default `preview` mode.

- Needs Chrome or Edge installed. Set `CHROME_PATH` or `EDGE_PATH` if the browser is not in a default location.
- Screenshots and `results.json` are written to a temporary folder; the path is printed at the end.
- It exits with code 1 if any check fails. In `dev` mode the 500-task timing is reported as informational, because React's development build is slower than the production build.
- It is not part of `npm test` and is not run automatically.

## Known limitations

- Firefox and Safari have not been tested; verification covered Chrome and Edge only.
- No screen reader or real touch device testing, and no WCAG conformance claim.
- With 500 tasks, updates take 29 to 67 ms in the production build but can exceed 100 ms in the development build.

Details are in `verification-report.md` and `review-report.md`.

## Project documents

This project was built through a gated, human-approved process. Each document records its approval in a table at the end.

| Document | Purpose |
|---|---|
| `requirements.md` | What the application must do |
| `architecture.md` | How it is structured, and why |
| `design-review.md` | Review of the architecture, with amendments |
| `impl-plan.md` | Step-by-step implementation plan and gates |
| `verification-report.md` | What was checked, results, and gaps |
| `review-report.md` | Review against requirements, deviations, limitations |
| `pr-description.md` | Draft pull request description |
