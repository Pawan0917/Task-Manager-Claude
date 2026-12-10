# Task Manager Web Application — Architecture

| Field | Value |
|---|---|
| Document | architecture.md |
| Version | 1.1 |
| Status | Approved (Gate 2); v1.1 amendments A1 to A5 approved via design review on 2026-12-09 |
| Input | requirements.md v1.0 (Gate 1 approved 2026-12-09), design-review.md v1.0 (approved 2026-12-09) |

**Change note v1.1:** Applied design-review amendments A1 (delete focus rule), A2 (new Section 7.8 Focus Management), A3 (ConfirmDialog event handling), A4 (touch-target mechanism), A5 (dev dependency list). Changed sections are marked "(v1.1)".

---

## 1. Goals and Constraints

- Client-only single-page app: React (function components + hooks), Vite, plain JavaScript (TC-1..TC-4).
- Business logic (validation, filtering, ordering) is pure and separated from UI so it is unit-testable (NFR-4.2).
- `localStorage` persistence is optional (FR-7.1 is SHOULD): the app must work fully if storage is unavailable, empty, or corrupt.
- Mobile-first responsive layout, WCAG 2.1 AA, keyboard-operable (RD, NFR-2).
- No backend, no external network calls (NFR-5.2).

## 2. Technology Choices

| Concern | Choice | Rationale |
|---|---|---|
| UI | React 18+ function components, hooks | TC-1 |
| Build / dev server | Vite with `@vitejs/plugin-react` | TC-2 |
| Language | JavaScript (ES modules), JSDoc typedefs for the Task shape | TC-3; documents types without TypeScript |
| State | `useReducer` in a single `useTasks` hook; filter in `useState` | Small state, explicit transitions, no extra dependency |
| Styling | Plain CSS with custom properties, mobile-first media queries (one global file plus per-component CSS files) | No dependency; simple responsive rules |
| Persistence | `localStorage` behind a small `storage` module | Isolated, optional, failure-tolerant |
| IDs | `crypto.randomUUID()` with a counter-based fallback | Unique `id` (FR-1.3) |
| Lint | ESLint (react-hooks, react-refresh rules) | NFR-4.3 |
| Tests | Vitest + React Testing Library + jsdom | NFR-4.5; native Vite integration |
| Dialog | Native `<dialog>` element opened with `showModal()` | Built-in modal behavior, focus trap, and Escape handling (FR-4.5..4.7) |

No state-management library, router, UI kit, or CSS framework is used; the scope does not justify them.

### 2.1 Dependency List (v1.1)

| Type | Packages |
|---|---|
| Runtime | `react`, `react-dom` |
| Build | `vite`, `@vitejs/plugin-react` |
| Test | `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` |
| Lint | `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` |

This is the complete allowed set. Adding any other package requires human approval (HITL-7).

## 3. High-Level Architecture

Three layers with one-way dependencies (UI → hooks → pure logic / storage):

```
┌─────────────────────────────────────────────┐
│ Presentation: components (React, CSS)       │
│  App → TaskForm, FilterBar, TaskList        │
│        └ TaskItem, ConfirmDialog, EmptyState│
└──────────────────────┬──────────────────────┘
                       │ props / callbacks
┌──────────────────────▼──────────────────────┐
│ State: hooks                                │
│  useTasks (reducer + persistence wiring)    │
└───────────┬───────────────────────┬─────────┘
            │                       │
┌───────────▼──────────┐ ┌──────────▼─────────┐
│ Domain (pure JS)     │ │ Storage adapter    │
│ validation, filter,  │ │ load/save, safe    │
│ sort, task factory   │ │ parse, try/catch   │
└──────────────────────┘ └──────────┬─────────┘
                                    │
                              localStorage
```

Rules:
- Domain modules import nothing from React or the browser except `crypto` in the task factory.
- Components never touch `localStorage` or the reducer directly; they receive data and callbacks.
- Derived data (visible tasks, active count) is computed during render from `tasks` and `filter`, never stored.

## 4. Project Structure

```
Task Manager App Claude/
├── index.html
├── package.json
├── vite.config.js              # React plugin, Vitest config (jsdom)
├── eslint.config.js
├── public/
└── src/
    ├── main.jsx                # React root, imports global CSS
    ├── App.jsx                 # Composition, owns filter + pending-delete state
    ├── App.css
    ├── index.css               # Design tokens, reset, base layout
    ├── components/
    │   ├── TaskForm.jsx        # Input + Add button + error message
    │   ├── FilterBar.jsx       # All / Active / Completed + active count
    │   ├── TaskList.jsx        # <ul>, empty state
    │   ├── TaskItem.jsx        # Checkbox, title, Delete button
    │   ├── ConfirmDialog.jsx   # Modal delete confirmation
    │   └── *.css               # One stylesheet per component
    ├── hooks/
    │   └── useTasks.js         # Reducer, actions, persistence effect
    ├── domain/
    │   ├── task.js             # createTask(title), Task typedef
    │   ├── validation.js       # validateTitle(title, existingTasks)
    │   ├── filters.js          # FILTERS constant, filterTasks(tasks, filter)
    │   └── sorting.js          # sortNewestFirst(tasks)
    ├── services/
    │   └── storage.js          # loadTasks(), saveTasks(tasks)
    └── __tests__/              # Or co-located *.test.js(x)
```

## 5. Data Model

```js
/**
 * @typedef {Object} Task
 * @property {string}  id         unique, immutable
 * @property {string}  title      trimmed, 1..100 chars
 * @property {boolean} completed  false on creation
 * @property {number}  createdAt  epoch ms
 */
```

`tasks` is held as an array in insertion order. Display order is derived (Section 7.3), so the stored array is never re-sorted in place.

Storage format: key `taskManager.tasks.v1`, value `JSON.stringify(Task[])`. The `v1` suffix leaves room for a future migration.

## 6. Components

| Component | Responsibility | Props | Requirements |
|---|---|---|---|
| `App` | Owns `filter` and `taskPendingDelete` state, calls `useTasks`, derives visible list and active count | — | FR-5, FR-6 |
| `TaskForm` | Controlled input, submit on Enter or Add, displays validation error, refocuses input after success | `onAdd(title) → {ok, error}` | FR-1, FR-2 |
| `FilterBar` | Three filter buttons with `aria-pressed`, active count | `filter`, `onChange`, `activeCount` | FR-5.1..5.4, 5.7 |
| `TaskList` | Renders `<ul>` of `TaskItem`s or `EmptyState` | `tasks`, `filter`, `onToggle`, `onRequestDelete` | FR-5.6 |
| `TaskItem` | Checkbox with label, title, Delete button; completed styling | `task`, `onToggle`, `onRequestDelete` | FR-3, FR-4.1 |
| `ConfirmDialog` (v1.1) | Modal confirmation naming the task; Confirm / Cancel. React state is the source of truth; the dialog element only reflects it (see 7.6) | `task \| null`, `onConfirm`, `onCancel` | FR-4.2..4.7 |

### 6.1 Component Tree

```
App
├── <main>
│   ├── <h1>
│   ├── TaskForm
│   ├── FilterBar
│   └── TaskList
│       └── TaskItem × n   (or empty-state message)
└── ConfirmDialog
```

## 7. State and Logic

### 7.1 State Ownership

| State | Location | Notes |
|---|---|---|
| `tasks` | `useTasks` (`useReducer`) | Initialized lazily from `storage.loadTasks()` |
| `filter` | `App` (`useState`, default `'all'`) | Not persisted (FR-7.3) |
| `taskPendingDelete` | `App` (`useState`, default `null`) | Non-null opens the dialog |
| Input value, error | `TaskForm` (local `useState`) | Error cleared on change and on success (FR-2.7) |

### 7.2 Reducer Actions

| Action | Effect |
|---|---|
| `ADD` `{task}` | Appends the new task |
| `TOGGLE` `{id}` | Flips `completed` for that task; all other fields unchanged (FR-3.5) |
| `DELETE` `{id}` | Removes the task |

`useTasks` exposes `{ tasks, addTask(title), toggleTask(id), deleteTask(id) }`. `addTask` runs `validateTitle` against current tasks; on failure it returns `{ ok: false, error }` and dispatches nothing, on success it dispatches `ADD` and returns `{ ok: true }`.

### 7.3 Derived Data

```
visibleTasks = sortNewestFirst(filterTasks(tasks, filter))
activeCount  = tasks.filter(t => !t.completed).length
```

`sortNewestFirst` sorts by `createdAt` descending. Ties are broken by original array index, descending, so later insertions appear first (FR-6.4). Sorting copies the array and never mutates state. Both are memoized with `useMemo`.

### 7.4 Validation (`validateTitle`)

Applied in this order; the first failure wins:

| Check | Error message |
|---|---|
| `trimmed.length === 0` | "Task title cannot be empty." |
| `trimmed.length > 100` | "Task title must be 100 characters or fewer." |
| Another task has `title.trim().toLowerCase() === trimmed.toLowerCase()` | "A task with this title already exists." |

Returns `{ valid: true, value: trimmed }` or `{ valid: false, error }`. The saved title is the trimmed value (FR-2.3). The input deliberately has no `maxLength` attribute, so over-length input is reported through the validation message rather than silently truncated (FR-2.6).

### 7.5 Add Flow

```
TaskForm submit
  → onAdd(title)  [useTasks.addTask]
      → validateTitle(title, tasks)
          fail → return {ok:false, error}  → TaskForm shows error, input keeps value
          ok   → createTask(trimmed) → dispatch ADD → return {ok:true}
                  → TaskForm clears input, clears error, refocuses input
```

### 7.6 Delete Flow (v1.1)

```
TaskItem Delete → App sets taskPendingDelete = task
ConfirmDialog opens (showModal, driven by an effect on `task`)
  Confirm → deleteTask(task.id); taskPendingDelete = null
            focus moves per 7.8 (next task, else previous, else input)
  Cancel / Esc / backdrop click → taskPendingDelete = null (task unchanged)
            focus returns to the Delete button that opened the dialog
```

If the confirmed task no longer exists (e.g., removed in another tab and reloaded), `DELETE` is a no-op.

**ConfirmDialog contract (A3):**
- An effect keyed on `task` calls `showModal()` when `task` becomes non-null and `close()` when it becomes null, guarding with the element's `open` property to avoid calling `showModal()` on an already open dialog.
- The dialog's `cancel` event (fired on Escape) and `close` event both call `onCancel` when `task` is still non-null. This keeps `taskPendingDelete` in sync when the browser closes the dialog itself, so a later Delete click on the same task reopens it correctly.
- Backdrop click: a `click` handler on the `<dialog>` calls `onCancel` only when `event.target === dialogElement`. For this to work the `<dialog>` has no padding, and all visible content sits inside an inner wrapper element that carries the padding.
- Confirm and Cancel are `<button type="button">` elements; Cancel receives initial focus (safe default for a destructive action).

### 7.7 Persistence (optional, FR-7)

- `useTasks` initializes with `loadTasks()`; a `useEffect` on `tasks` calls `saveTasks(tasks)`.
- `loadTasks()` wraps `getItem` and `JSON.parse` in `try/catch`, verifies the result is an array, and keeps only items with a string `id`, a string `title`, a boolean `completed`, and a finite numeric `createdAt`. Any failure returns `[]` (FR-7.2).
- `saveTasks()` wraps `setItem` in `try/catch` and silently ignores failures (private mode, quota exceeded), so the app continues in memory only.
- Because persistence is a SHOULD, it is isolated in `services/storage.js` and can be disabled by stubbing the two functions without touching any other code.

### 7.8 Focus Management (v1.1)

Focus must never fall to `<body>` as a result of a user action. After each action, focus is placed as follows. Focus calls run after the render commit (in an effect or `useLayoutEffect`), using refs, not DOM queries by text.

| Action | Focus target |
|---|---|
| Add succeeds | Task input (FR-1.4) |
| Add fails validation | Task input, so the user can correct and resubmit; the `role="alert"` message is read in context |
| Delete dialog cancelled (Cancel, Esc, backdrop) | The Delete button that opened the dialog |
| Delete confirmed | Delete button of the next task in the visible list; if none, the previous task's; if the list is now empty, the task input |
| Toggle while filter is All | Stays on the toggled checkbox (the item remains visible) |
| Toggle while filter is Active or Completed (item leaves the view) | Checkbox of the next visible task; if none, the previous task's; if the list is now empty, the button for the current filter |
| Filter button pressed | Stays on that filter button |

Implementation notes:
- `App` records the visible index of the affected task before dispatching, and `TaskList` exposes per-task refs (a map keyed by `id`) so `App` can focus the target after the update.
- An optional polite live region announces the outcome ("Task completed", "Task marked active", "Task deleted"). It is visually hidden, separate from the active-count region, and cleared shortly after announcing.

## 8. Accessibility Design

| Area | Design |
|---|---|
| Landmarks | Single `<main>`, one `<h1>` |
| Form | `<form>` with a visible or visually hidden `<label>` bound to the input; error rendered with `role="alert"` and linked via `aria-describedby`; `aria-invalid` set on error (FR-2.8) |
| Task list | `<ul>/<li>`; each checkbox labelled by the task title |
| Completed state | Strikethrough plus reduced emphasis, plus a visually hidden "completed" text where useful, so meaning is not color-only (FR-3.4) |
| Filters | Group of `<button>`s with `aria-pressed` for the selected one (FR-5.4) |
| Dialog | Native `<dialog>` via `showModal()`: modal, focus trapped, Escape closes; `aria-labelledby` (title) and `aria-describedby` (task name); backdrop click closes; focus returns to the trigger on cancel and moves to a neighbouring task on confirm (FR-4.6, 4.7; see 7.6, 7.8) |
| Focus | Visible `:focus-visible` outline on all controls; deterministic focus targets after every action (see 7.8) |
| Empty state | Text message in the list region; `aria-live="polite"` on the active count |
| Contrast | Design tokens chosen to meet 4.5:1 text and 3:1 UI-component contrast (NFR-2.3) |

## 9. Responsive Design

Mobile-first CSS using custom properties and three breakpoints matching RD-2.

| Breakpoint | Layout |
|---|---|
| Base (< 600 px) | Single column; form input above full-width Add button; filter buttons share the row equally; controls at least 44 × 44 px |
| Tablet (≥ 600 px) | Input and Add button on one row; filters inline with the count |
| Desktop (≥ 1024 px) | Content in a centered container with `max-width` of about 640 px; larger spacing |

Details:
- **Touch targets (v1.1):** each checkbox is wrapped in a `<label>` styled with `min-width` and `min-height` of 2.75rem (44 px at the default font size), so the whole label area is the hit target; the native checkbox inside is visually enlarged (about 1.5rem) and centered. Delete and filter buttons use the same 2.75rem minimum. Targets are not allowed to overlap.
- `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- Long titles use `overflow-wrap: anywhere` so they wrap without hiding the Delete or checkbox controls (RD-5); `min-width: 0` on flex children.
- No fixed widths; `box-sizing: border-box` globally to prevent horizontal scroll (RD-3).
- The dialog is capped with `max-width: calc(100vw - 2rem)` and `max-height` to fit small viewports (RD-8).
- Sizes in `rem` so the layout survives 200% zoom (RD-9).

## 10. Error Handling

| Scenario | Handling |
|---|---|
| Validation failure | Inline message, no state change |
| Corrupt or missing stored data | Start with empty list |
| `localStorage` unavailable or write fails | Continue in memory, no crash, no error shown |
| `crypto.randomUUID` unavailable | Fallback ID from timestamp plus counter/random suffix |
| Unexpected render error | An error boundary is not planned; the scope is small and the reducer and domain logic are total functions |

## 11. Security

- All user text is rendered through React's default escaping; `dangerouslySetInnerHTML` is not used (NFR-5.1).
- No network requests, third-party scripts, or analytics (NFR-5.2).
- Stored data is validated on load, since `localStorage` content is untrusted input.
- Dependencies are limited to React, Vite, ESLint, and the test tooling; versions are pinned by `package-lock.json`.

## 12. Testing Strategy

| Level | Scope | Tools |
|---|---|---|
| Unit | `validateTitle` (empty, whitespace, trim, 100 vs 101 chars, duplicate case/space variants), `filterTasks`, `sortNewestFirst` (including ties), `createTask`, `storage` (missing, malformed JSON, wrong shape, throwing storage) | Vitest |
| Hook | `useTasks` reducer transitions and `addTask` result contract | Vitest + RTL `renderHook` |
| Component | Add valid/invalid, toggle, delete confirm and cancel (including Escape), filters and empty states, newest-first order | RTL + `user-event` |
| Build / lint | `npm run lint`, `npm run build` | ESLint, Vite |
| Manual | Viewports 320 / 768 / 1280 px, keyboard-only pass, reload persistence | Browser |

`<dialog>` support in jsdom is incomplete (`showModal` may be missing). The test setup will provide a small polyfill/stub for `HTMLDialogElement.showModal` and `close`.

## 13. Requirements Traceability

| Requirement | Architecture element |
|---|---|
| TC-1..TC-5 | Section 2; client-only design |
| FR-1 Add | `TaskForm`, `useTasks.addTask`, `createTask` |
| FR-2 Validation | `domain/validation.js`, `TaskForm` error region |
| FR-3 Complete | `TOGGLE` action, `TaskItem` |
| FR-4 Delete | `App.taskPendingDelete`, `ConfirmDialog` |
| FR-5 Filter | `domain/filters.js`, `FilterBar`, `TaskList` empty state |
| FR-6 Ordering | `domain/sorting.js`, derived in `App` |
| FR-7 Persistence | `services/storage.js` (optional, isolated) |
| RD-1..RD-9 | Section 9; per-component mobile-first CSS |
| NFR-2 Accessibility | Section 8; native `<dialog>`, ARIA, semantic HTML |
| NFR-3 Performance | Derived data memoized; no heavy dependencies; list sizes up to 500 render directly without virtualization |
| NFR-4 Quality | Layering, pure domain functions, ESLint, Vitest |
| NFR-5 Security | Section 11 |
| HITL-1..11 | Process requirement, not a runtime component; enforced by the stage gates below |

## 14. Design Decisions and Alternatives

| Decision | Alternative considered | Why this choice |
|---|---|---|
| `useReducer` in a custom hook | Context + reducer; Redux/Zustand | Only one consumer tree level of depth; props are sufficient and keep the code simple |
| Native `<dialog>` | Custom modal with a focus-trap library | Built-in focus trap, Escape, and top-layer rendering; fewer dependencies |
| Derive sorted/filtered list at render | Store sorted array in state | A single source of truth avoids sync bugs |
| `crypto.randomUUID()` | Incrementing counter | Stays unique across reloads when persistence is enabled |
| Plain CSS | Tailwind / CSS-in-JS | No added build or runtime dependency for a small UI |
| Vitest | Jest | Shares Vite config and transforms |

## 15. Risks and Open Items

| # | Item | Mitigation |
|---|---|---|
| R1 | jsdom lacks full `<dialog>` support | Test-setup stub; verify real behavior manually in browsers |
| R2 | Safari older than 15.4 lacks `<dialog>` | Out of scope under TC-5 (latest two versions) |
| R3 | Two tabs editing the same storage key can overwrite each other | Accepted; single-user, single-tab assumption from requirements |
| R4 | Stored `createdAt` ties after reload | Tie-break uses array order, which persists with the data |

No requirement conflicts or ambiguities were found. Decisions that could reasonably go another way are listed in Section 14 for the reviewer.

## 16. Next Stages (HITL gates)

1. **Gate 2 (this document):** human approves, requests changes, or rejects.
2. Implementation plan (`impl-plan.md`): starts only after Gate 2 approval (HITL-1).

---

**Approval (Gate 2)**

| Reviewer | Decision | Date | Comments |
|---|---|---|---|
| Pawan | Approve | 2026-12-09 | Architecture is clear and aligns with requirements and project scope. |
