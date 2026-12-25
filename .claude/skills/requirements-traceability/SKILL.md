---
name: requirements-traceability
description: Read-only requirements traceability analysis for the Task Manager SDLC project. Use when the user asks for traceability, a requirement-to-code or requirement-to-test mapping, coverage of FR, RD, NFR, TC, HITL or AC IDs, the evidence behind a requirement, whether a requirement is implemented, tested or verified, or a gap analysis against requirements.md. Classifies each requirement as Verified, Implemented but Unverified, Gap or Unknown from evidence read in this session. Never runs checks, edits files or approves anything.
argument-hint: "[optional scope: requirement IDs, a family such as FR or NFR, or all]"
---

# Requirements Traceability (read-only analysis)

Scope: $ARGUMENTS

If the scope above is empty and the user's request names no requirement, ID range or family, treat the scope as every requirement ID in `requirements.md`. If the request is unclear, ask the human and stop.

## Purpose

For each approved requirement, show what implements it, what tests it, and what verification evidence exists, then classify it from that evidence. The output is analysis input for the human. It is not a pass result, not an approval, and not a statement about merge or release.

## Hard rules

- Use only Read, Glob and Grep. Do not use Bash, Git, npm, node or any server. Do not run tests, lint, builds or browser checks. If the human wants fresh results, point them to `/sdlc-qa-verify`, which needs their named authorization.
- Do not edit, create, delete, format or stage any file. This includes application code, tests, config, the SDLC documents, `CLAUDE.md`, agents, skills, settings and `.gitignore`. Keep the result in the reply. Write it to a file only if the human names the file and instructs it.
- Preserve the approved requirements and scope. Quote IDs exactly as written in `requirements.md`. Do not paraphrase a requirement into a new one, add IDs, reword SHALL, SHOULD or MAY, or propose features. Out of scope: accounts, backend or API, task editing, due dates, priorities, categories, search, drag-and-drop, notifications, i18n, "Clear completed".
- Do not invent or assume results. A test that exists has not been shown to pass. A recorded pass is a historical statement, not a fresh result. Never write "pass" for anything not run in this session, and never fabricate counts, timings, line numbers or approval entries.
- Do not claim WCAG conformance, Firefox or Safari support, screen reader behaviour or real-touch behaviour. Keep the accepted limitations visible (see Step 7).
- Never approve on the human's behalf. Write no approval row and no "ready to merge" or equivalent wording.
- Subagent summaries are not evidence. Re-read every cited location before relying on it.

## Required repository documents

Read these before judging anything, and say which you could not read:

- `CLAUDE.md` (sections 2, 3, 4, 7, 8, 9).
- `requirements.md`: the requirement inventory and the approval table (Gate 1 resolutions are in its last section).
- `architecture.md`: the component map and its requirement traceability table, as a pointer only.
- `impl-plan.md`: its traceability table and its gate result rows.
- `verification-report.md` and `review-report.md`: recorded evidence, with their dates.
- `design-review.md`: only when a requirement links to D1 to D3 or I1 to I6.
- `README.md` and `package.json`: commands, scripts and the `engines` field.
- Code and checks: `src/` (components, hooks, domain, services, CSS), the `*.test.js` and `*.test.jsx` files, `scripts/verify-browser.mjs`, `eslint.config.js`, `vite.config.js` and `index.html`.

Do not read `node_modules` or `dist`.

## Steps

1. **Preflight.** Read `CLAUDE.md` and the approval table of every document in scope. The approval table is the record. A "Draft" status line that disagrees with an approved table is reported as a documentation inconsistency, not corrected. State the scope of analysis, which approval rows you found, and that no Git state was inspected (this skill does not run Git).

2. **Build the requirement inventory.** Grep `requirements.md` for table rows starting with each ID prefix (TC, FR, RD, NFR, HITL, AC) and list the IDs found. Record the modality (SHALL, MUST, SHOULD or MAY) as written. Take every count from this run's Grep, never from memory or another document. If the human limited the scope, still note which IDs were excluded.

3. **Find implementation evidence.** Use `architecture.md` and `impl-plan.md` traceability tables only as a pointer to where to look. Then read the code itself and cite `file:line` for the behaviour that satisfies the requirement clause. Evidence must be read, not inferred from a file or function name. Typical locations, to be confirmed by reading:
   - Validation, filters, sorting, task creation: `src/domain`.
   - Persistence: `src/services/storage.js`.
   - State, reducer, add and delete logic: `src/hooks/useTasks.js`.
   - UI, ARIA, focus handling and dialog behaviour: `src/App.jsx` and `src/components`.
   - Layout, targets, tokens and focus styles: the CSS files.
   - Technology constraints, scripts and lint: `package.json`, `vite.config.js`, `eslint.config.js`, `index.html`.
   - Prohibitions (for example no network call, no unsafe HTML): a Grep over `src/` and `scripts/`. Record the pattern and the paths searched, so a missing match is reported as "not found by this search", not as proof.
   - Process requirements (HITL IDs): the approval tables and `CLAUDE.md`. Decisions made outside the repository are not visible and are Unknown.
   - Acceptance criteria (AC IDs): composite. Map each to the requirement IDs it cites, then classify it from those constituents.

4. **Find test evidence.** Locate tests by Grep and Read, and cite `file:line` and the test name. A test counts for a requirement clause only if its assertions check that clause. A test that merely exercises the code path does not. Check for `.skip`, `.only` and `.todo`. Remember that jsdom has no layout and uses a stub for `<dialog>`, so tests cannot show layout, contrast or real-browser dialog behaviour. A static count of test declarations is not a test result. Do not run tests.

5. **Find verification evidence.** Use `verification-report.md` and `review-report.md`. Cite the section or `file:line`, the stated date, and the wording. For every browser check or measurement that a report claims, trace it to a check in `scripts/verify-browser.mjs` by reading the script. Label the result:
   - **Recorded and reproduced:** the committed script or a committed test contains the check. The result is still historical.
   - **Recorded only:** the report states it, but no committed test or script contains the check. Say this plainly.
   - **Contradicted:** the code or a document says otherwise.
   Verification evidence is never "fresh" in this skill. A result becomes fresh only if the human supplies output from a run in this session, and you then cite it with its command and date.

6. **Classify each requirement** with the rules below. Classify at the lowest ID. A family roll-up must not hide a weaker child.

7. **Carry limitations, do not re-raise them.** Where a requirement is affected by an accepted limitation (L1 to L8), observation (O1 to O11), accepted deviation or accepted risk (R2, R3) listed in `CLAUDE.md` section 9 or `review-report.md`, reference it in "Missing evidence or risks". Do not soften it, and do not present it as a new finding. Do not remove it. Verify that each ID you cite exists in the document you cite it from.

8. **Check for contradictions.** Note any place where a document, the code and a test disagree about a requirement. Report these as observations with `file:line` on both sides. Do not fix them.

9. **Present** the result in the output format below.

## Classification rules

Apply the first rule that fits. Say which evidence decided it.

| Class | Rule |
|---|---|
| **Verified** | Implementation evidence was read this session, AND clause-specific test evidence exists in source (or, for clauses tests cannot reach, a repeatable check in `scripts/verify-browser.mjs` traced to the clause), AND a dated verification record names the requirement, AND nothing contradicts it. This is an evidence-chain statement. It never means the checks pass now. State that results are recorded and not re-run. |
| **Implemented but Unverified** | Implementation evidence exists, but test or verification evidence is missing, partial, only "recorded only", or contradicted. State exactly which link is missing. |
| **Gap** | The requirement was examined and no implementation evidence was found, or the evidence shows the clause is not met as written (including an accepted deviation: keep the class and cite the acceptance, because acceptance is a human decision and does not make the clause met). |
| **Unknown** | The requirement cannot be assessed with Read, Glob and Grep: it needs a running app, a real browser, a device, a screen reader, a network, the Git or GitHub state, or a decision outside the repository. Also use it when a needed file could not be read. |

Notes:
- Gap means examined and absent. Unknown means not examinable. Do not use Unknown to avoid reporting a gap you could have found.
- SHOULD and MAY requirements use the same classes. Show the modality so the human can weigh it.
- If one clause of a requirement is met and another is not, classify the whole ID by its weakest clause and list the clauses.
- A requirement supported only by a recorded claim that no committed test or script reproduces is Implemented but Unverified, with the reason.

## Output format

1. **Scope and inputs:** what was in scope, which documents and approval rows were read, and what could not be read.
2. **Summary table:** counts per class and per family, taken from this run's inventory. Say that results are recorded, not re-run.
3. **Per-requirement records**, one row per ID, with these fields:

| Requirement ID (modality) | Implementation evidence | Test evidence | Verification evidence | Classification | Missing evidence or risks |
|---|---|---|---|---|---|
| exact ID | `file:line` and behaviour | `file:line` and test name, or "none found" | report section and date, marked recorded and reproduced, recorded only or contradicted | one of the four classes | the missing link, accepted limitation IDs, contradictions |

   Use "none found by [search]" and name the search. Do not leave a cell blank.
4. **Contradictions and documentation inconsistencies** (observations, with `file:line` on both sides).
5. **Not inspected:** what you did not read or could not examine, and why.
6. **Open questions for the human** (HITL-7). Do not resolve ambiguities by assumption.
7. **Optional HITL-10 text:** if a decision should be recorded, name the target document and give the exact proposed entry. Write nothing, and say the decision is unrecorded until the human instructs.

## Human checkpoints

- Classification is evidence-based analysis, not a decision. The human decides what to fix, accept or defer. Accepting a Gap is a human decision, and it is recorded only on their instruction.
- A change to an approved requirement goes back through Gate 1 (HITL-11). Mark any such suggestion **REQUIRES GATE 1 RE-APPROVAL** and do not draft it as already agreed.
- Fixes need a separate request and `/sdlc-implement` with its own quoted approval. Fresh test, lint, build or browser results need `/sdlc-qa-verify` with the human's named authorization. Document updates need `/sdlc-doc-sync` proposals and the human's per-document instruction.
- Optional delegation: for a large scope you may split by requirement family and use the `sdlc-requirements-analyst` subagent, which has read-only tools. Give it a self-contained brief with the IDs, the files, "do not modify files" and "list what was not inspected". Do not use agents that have Bash for this skill. Re-read its citations yourself.
- A subagent never approves anything, and delegation does not relax any rule above.

## Validation before presenting

- Every requirement ID in scope appears once, written exactly as in `requirements.md`, and no ID was invented.
- Every implementation and test cell has a `file:line` that you read, or an explicit "none found" with the search used.
- Every verification cell says recorded and reproduced, recorded only, or contradicted, with a date. Nothing is called fresh unless the human supplied output from this session.
- No class says or implies "pass" for something unverified, and no WCAG conformance claim appears.
- Accepted limitations are referenced intact. The "Not inspected" list is present.
- No file was created, edited or deleted, no command was run, and no approval wording appears.
