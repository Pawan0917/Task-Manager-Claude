# Task Manager Web Application — Requirements Specification

| Field | Value |
|---|---|
| Document | requirements.md |
| Version | 1.0 |
| Status | Draft — pending human approval |
| Technology | React + Vite, JavaScript (ES2020+) |

---

## 1. Purpose

This document specifies the requirements for a Task Manager web application. The application lets a user create, track, complete, filter, and delete personal tasks in a responsive browser interface. The project is developed through an agentic SDLC in which AI agents produce artifacts and a human approves each stage before work proceeds.

## 2. Scope

### 2.1 In Scope
- Adding tasks with input validation
- Marking tasks as completed (and reverting to active)
- Deleting tasks with a confirmation step
- Filtering tasks by All, Active, and Completed
- Displaying tasks newest first
- Responsive layout for mobile, tablet, and desktop
- A human-in-the-loop approval process governing the development workflow

### 2.2 Out of Scope
- User accounts, authentication, and multi-user collaboration
- Backend server, database, or API
- Task editing, due dates, priorities, categories, or search
- Drag-and-drop reordering
- Notifications and reminders
- Internationalization

## 3. Definitions

| Term | Definition |
|---|---|
| Task | A single to-do item with a title, completion state, and creation timestamp |
| Active task | A task that is not completed |
| Completed task | A task marked as done |
| HITL | Human-in-the-loop: a human reviews and explicitly approves AI-generated output before the next stage begins |

## 4. Technology Constraints

| ID | Requirement |
|---|---|
| TC-1 | The application MUST be built with React (function components and hooks) |
| TC-2 | The application MUST use Vite as the build tool and development server |
| TC-3 | The source code MUST be written in JavaScript (no TypeScript) |
| TC-4 | The application MUST run entirely client-side with no backend dependency |
| TC-5 | The application MUST support the latest two versions of Chrome, Edge, Firefox, and Safari |

## 5. Data Model

A Task has the following attributes:

| Attribute | Type | Description |
|---|---|---|
| `id` | string | Unique identifier, generated at creation, immutable |
| `title` | string | Trimmed task text entered by the user |
| `completed` | boolean | `false` on creation |
| `createdAt` | number | Creation timestamp (epoch milliseconds), used for ordering |

## 6. Functional Requirements

### 6.1 Add Task

| ID | Requirement |
|---|---|
| FR-1.1 | The system SHALL provide a text input and an "Add" control for creating a task |
| FR-1.2 | The system SHALL create a task when the user activates the "Add" control or presses Enter in the input |
| FR-1.3 | A new task SHALL be created with `completed = false` and a unique `id` and `createdAt` |
| FR-1.4 | After a successful add, the input SHALL be cleared and retain focus |
| FR-1.5 | The new task SHALL appear immediately in the list without a page reload |

### 6.2 Task Validation

| ID | Requirement |
|---|---|
| FR-2.1 | The system SHALL reject an empty title |
| FR-2.2 | The system SHALL reject a title consisting only of whitespace |
| FR-2.3 | The system SHALL trim leading and trailing whitespace from the title before saving |
| FR-2.4 | The system SHALL enforce a maximum title length of 100 characters after trimming |
| FR-2.5 | The system SHALL reject a title that duplicates an existing task title (case-insensitive, after trimming) |
| FR-2.6 | When validation fails, the system SHALL NOT create a task and SHALL display a clear, specific error message adjacent to the input |
| FR-2.7 | The error message SHALL clear when the user edits the input or after a successful add |
| FR-2.8 | The error message SHALL be exposed to assistive technology (e.g., `role="alert"` and `aria-describedby` association) |

### 6.3 Mark Task Completed

| ID | Requirement |
|---|---|
| FR-3.1 | Each task SHALL have a control (checkbox or toggle) to mark it completed |
| FR-3.2 | Activating the control on an active task SHALL set `completed = true` |
| FR-3.3 | Activating the control on a completed task SHALL set `completed = false` |
| FR-3.4 | Completed tasks SHALL be visually distinct from active tasks (e.g., strikethrough and reduced emphasis), and the distinction SHALL NOT rely on color alone |
| FR-3.5 | Toggling completion SHALL NOT change the task's `createdAt` or its position relative to other tasks |

### 6.4 Delete Task with Confirmation

| ID | Requirement |
|---|---|
| FR-4.1 | Each task SHALL have a "Delete" control |
| FR-4.2 | Activating "Delete" SHALL open a confirmation dialog that names the task being deleted |
| FR-4.3 | The dialog SHALL offer "Confirm" (delete) and "Cancel" actions |
| FR-4.4 | On Confirm, the task SHALL be permanently removed from the list |
| FR-4.5 | On Cancel, pressing Escape, or clicking outside the dialog, the task SHALL remain unchanged |
| FR-4.6 | The dialog SHALL be modal, trap keyboard focus while open, and return focus to the triggering control when closed |
| FR-4.7 | The dialog SHALL use appropriate ARIA semantics (`role="dialog"` or `alertdialog`, `aria-modal`, labelled title) |

### 6.5 Filter Tasks

| ID | Requirement |
|---|---|
| FR-5.1 | The system SHALL provide three filters: All, Active, Completed |
| FR-5.2 | "All" SHALL be selected by default on first load |
| FR-5.3 | "All" SHALL show every task; "Active" SHALL show only tasks with `completed = false`; "Completed" SHALL show only tasks with `completed = true` |
| FR-5.4 | The currently selected filter SHALL be visually indicated and exposed to assistive technology (e.g., `aria-pressed` or `aria-current`) |
| FR-5.5 | The list SHALL update immediately when the filter changes or when a task's state changes while a filter is selected |
| FR-5.6 | When the filtered list is empty, the system SHALL show a context-appropriate empty-state message (e.g., "No tasks yet", "No active tasks", "No completed tasks") |
| FR-5.7 | The system SHOULD display a count of active tasks remaining |

### 6.6 Ordering

| ID | Requirement |
|---|---|
| FR-6.1 | Tasks SHALL be displayed in descending order of `createdAt` (newest first) |
| FR-6.2 | The ordering SHALL apply under every filter |
| FR-6.3 | A newly added task SHALL appear at the top of the list |
| FR-6.4 | Tasks with identical `createdAt` values SHALL have a deterministic order (e.g., by insertion sequence) |

### 6.7 Persistence

| ID | Requirement |
|---|---|
| FR-7.1 | The system SHOULD persist tasks in browser `localStorage` so they survive a page reload |
| FR-7.2 | If stored data is missing, malformed, or unreadable, the system SHALL start with an empty list and SHALL NOT crash |
| FR-7.3 | The selected filter need not be persisted |

## 7. Responsive Design Requirements

| ID | Requirement |
|---|---|
| RD-1 | The layout SHALL be mobile-first and usable from 320 px viewport width upward |
| RD-2 | The application SHALL be fully functional at three reference breakpoints: mobile (< 600 px), tablet (600–1023 px), desktop (≥ 1024 px) |
| RD-3 | No horizontal scrolling SHALL occur at any supported viewport width |
| RD-4 | Interactive controls SHALL have a touch target of at least 44 × 44 px on touch viewports |
| RD-5 | Long task titles SHALL wrap or truncate gracefully without breaking the layout or hiding controls |
| RD-6 | On desktop, the content SHALL be constrained to a readable maximum width and centered |
| RD-7 | On narrow screens, the add form and filter controls SHALL reflow (e.g., stack vertically) while remaining fully usable |
| RD-8 | The confirmation dialog SHALL fit within the viewport on all supported sizes |
| RD-9 | The application SHOULD remain usable at 200% browser zoom |

## 8. Non-Functional Requirements

### 8.1 Usability
| ID | Requirement |
|---|---|
| NFR-1.1 | A first-time user SHALL be able to add, complete, and delete a task without instructions |
| NFR-1.2 | All user actions SHALL give immediate visual feedback |

### 8.2 Accessibility
| ID | Requirement |
|---|---|
| NFR-2.1 | The application SHOULD conform to WCAG 2.1 Level AA |
| NFR-2.2 | All functionality SHALL be operable by keyboard alone, with a visible focus indicator |
| NFR-2.3 | Text and interactive elements SHALL meet a minimum 4.5:1 contrast ratio (3:1 for large text and UI components) |
| NFR-2.4 | Semantic HTML (`main`, `form`, `ul`/`li`, `button`, `label`) SHALL be used; every input SHALL have an associated label |

### 8.3 Performance
| ID | Requirement |
|---|---|
| NFR-3.1 | Initial load on a typical broadband connection SHOULD complete in under 2 seconds |
| NFR-3.2 | UI updates for add, toggle, delete, and filter SHOULD render in under 100 ms for lists of up to 500 tasks |

### 8.4 Maintainability and Quality
| ID | Requirement |
|---|---|
| NFR-4.1 | The code SHALL be organized into small, reusable components with clear single responsibilities |
| NFR-4.2 | Business logic (validation, filtering, sorting) SHOULD be separated from presentation so it can be unit tested |
| NFR-4.3 | The code SHALL pass ESLint with no errors |
| NFR-4.4 | The project SHALL build with `npm run build` without errors or warnings |
| NFR-4.5 | Unit tests SHOULD cover validation, filtering, and ordering logic; component tests SHOULD cover add, toggle, delete-with-confirmation, and filter flows |

### 8.5 Security
| ID | Requirement |
|---|---|
| NFR-5.1 | User-entered text SHALL be rendered as text only; the application SHALL NOT use `dangerouslySetInnerHTML` or equivalent |
| NFR-5.2 | The application SHALL NOT transmit user data to any external service |

## 9. Human-in-the-Loop (HITL) Approval Process

The development of this application SHALL follow a staged workflow in which an AI agent produces an artifact and a human reviewer must explicitly approve it before the next stage begins.

### 9.1 Workflow Stages and Approval Gates

| Stage | AI Agent Output | Human Approval Gate |
|---|---|---|
| 1. Requirements | `requirements.md` | Gate 1: Human approves the requirements |
| 2. Architecture / Design | `architecture.md`, design review | Gate 2: Human approves the design |
| 3. Implementation Plan | `impl-plan.md` | Gate 3: Human approves the plan |
| 4. Implementation | Source code | Gate 4: Human reviews the code and diffs |
| 5. Review and Verification | Review report, verification report | Gate 5: Human approves the results |
| 6. Release | Pull request description | Gate 6: Human approves the merge |

### 9.2 HITL Requirements

| ID | Requirement |
|---|---|
| HITL-1 | The AI agent SHALL NOT start a stage until the preceding stage's gate has been approved by a human |
| HITL-2 | At each gate, the human reviewer SHALL be able to respond with Approve, Request Changes (with comments), or Reject |
| HITL-3 | On Request Changes, the AI agent SHALL revise the artifact and resubmit it for approval; the gate remains closed until approved |
| HITL-4 | On Reject, the workflow SHALL return to the earliest affected stage |
| HITL-5 | Approval SHALL be an explicit human action (e.g., an explicit written confirmation); silence or the passage of time SHALL NOT count as approval |
| HITL-6 | The AI agent SHALL present each artifact in a reviewable form (document, diff, or report) with a brief summary of what was produced and any assumptions or open questions |
| HITL-7 | The AI agent SHALL ask the human for a decision whenever requirements are ambiguous or a choice materially affects scope, rather than assuming |
| HITL-8 | The AI agent SHALL NOT perform destructive or hard-to-reverse actions (deleting files, force-pushing, merging, publishing) without explicit human approval |
| HITL-9 | The AI agent SHALL NOT commit, push, or open a pull request unless the human has explicitly requested it |
| HITL-10 | Each approval decision, with its stage and reviewer comments, SHOULD be recorded in the project (e.g., in the pull request or an approvals log) to provide an audit trail |
| HITL-11 | Any change to approved requirements SHALL be re-submitted through Gate 1 and downstream artifacts re-validated |

## 10. Acceptance Criteria

| ID | Criterion | Related Requirements |
|---|---|---|
| AC-1 | Given a valid title, when the user adds it, then it appears at the top of the list, the input clears, and no error is shown | FR-1, FR-6.3 |
| AC-2 | Given an empty or whitespace-only input, when the user submits, then no task is created and an error message is shown | FR-2.1, FR-2.2, FR-2.6 |
| AC-3 | Given a title longer than 100 characters or a duplicate title, when the user submits, then no task is created and a specific error is shown | FR-2.4, FR-2.5 |
| AC-4 | Given an active task, when the user toggles it, then it becomes completed and is visually distinct; toggling again restores it to active | FR-3 |
| AC-5 | Given a task, when the user clicks Delete and then Confirm, then the task is removed | FR-4.2–FR-4.4 |
| AC-6 | Given a task, when the user clicks Delete and then Cancel (or presses Escape), then the task remains | FR-4.5 |
| AC-7 | Given a mix of tasks, when the user selects Active or Completed, then only matching tasks are shown, and All shows every task | FR-5 |
| AC-8 | Given multiple tasks, then they are always listed newest first under every filter | FR-6 |
| AC-9 | Given viewports of 320 px, 768 px, and 1280 px, then the app is fully usable with no horizontal scroll | RD-1–RD-7 |
| AC-10 | Given the app is used with only a keyboard, then every feature is reachable and operable with visible focus | NFR-2.2, FR-4.6 |
| AC-11 | Given the page is reloaded, then previously saved tasks are restored (and corrupt storage does not crash the app) | FR-7 |
| AC-12 | Given any stage artifact, then the next stage does not begin until a human has explicitly approved it | HITL-1, HITL-5 |

## 11. Assumptions and Constraints

- The application is single-user and used in a single browser profile.
- Data is stored locally only; clearing browser storage removes all tasks.
- The 100-character title limit and case-insensitive duplicate rule are defaults that the reviewer may change at Gate 1.
- Node.js (LTS) and npm are available for development and build.

## 12. Gate 1 Resolutions

1. Duplicate task titles remain rejected, using case-insensitive comparison after trimming (FR-2.5 confirmed).
2. Maximum title length of 100 characters accepted (FR-2.4 unchanged).
3. `localStorage` persistence remains optional (SHOULD, not MUST) (FR-7.1 confirmed).
4. "Clear completed" remains out of scope.

---

**Approval (Gate 1)**

| Reviewer | Decision | Date | Comments |
|---|---|---|---|
| Pawan | Approve | 2026-12-09 | Keep localStorage as SHOULD; keep case-insensitive, trimmed duplicate validation. |
