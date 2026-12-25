---
name: test-evidence-analysis
description: Read-only analysis of the existing automated test evidence and verification claims for the Task Manager SDLC project. Use when the user asks whether the tests really prove a requirement, whether the reported results (78 tests, 72/72 browser checks, lint, build) can be trusted, to compare verification-report.md with the test sources or scripts/verify-browser.mjs, to review assertion quality, or to find missing test scenarios. Classifies each evidence item as Pass evidenced, Fail evidenced, Reported pass (unconfirmed), Not evidenced or Not applicable. Never runs checks, edits files or approves a release or merge.
argument-hint: "[optional scope: a test file, requirement family, report section, browser check group, or all]"
---

# Test Evidence Analysis (read-only)

Scope: $ARGUMENTS

If the scope above is empty and the user's request names no file, requirement, report section or check group, treat the scope as all test sources, all recorded verification claims and the browser script. If the request is unclear, ask the human and stop.

## Purpose

Show what the existing tests and checks actually assert, what the project documents claim about their results, and how well the two agree. The output is analysis input for the human. It is not a test result, not an approval, and not a statement about merge or release.

## Hard rules

- Use only Read, Glob and Grep. Do not use Bash, Git, npm, node or any server. Do not run tests, lint, builds or browser checks. Do not run Git commands. If the human wants fresh results, point them to `/sdlc-qa-verify`, which needs their named authorization.
- Do not edit, create, delete, format or stage any file. This includes application code, tests, test setup, config, the SDLC documents, `CLAUDE.md`, agents, existing skills and workflows, `settings.json` and `.gitignore`. Keep the result in the reply. Write it to a file only if the human names the file and instructs it.
- Never invent or infer an execution result. A test that exists has not been shown to pass. A static count of `it(` or `test(` declarations, or of `check(` calls, is a count of declarations, never a result.
- Never treat a historical result as fresh. Every result recorded in a document carries that document's date and describes the tree at that time. Do not write "passes" or "passed" in your own voice. Write "recorded as passing in verification-report.md (date)".
- Do not weaken, skip or rewrite any test, rule or check, and do not propose to. Do not add features or requirements. Missing scenarios must trace to an approved requirement clause, a design-review item or an accepted risk.
- Do not claim WCAG conformance, Firefox or Safari support, screen reader behaviour or real-touch behaviour. Keep the accepted limitations (L1 to L8, O1 to O11, accepted deviations, risks R2 and R3) visible and unsoftened.
- Never approve on the human's behalf. Write no approval row and no "ready to merge" or equivalent wording.
- Subagent summaries are not evidence. Re-read every cited location before relying on it.

## Required repository documents

Read these before judging anything, and say which you could not read:

- `CLAUDE.md` (sections 4, 7, 8, 9, 12) and the approval tables of the documents you rely on.
- `requirements.md`: the requirement clauses and acceptance criteria that the tests are meant to cover.
- `verification-report.md`: results, counts, defects fixed, closure tables and its addendum about the script.
- `review-report.md`, `impl-plan.md` (Step 6 and Step 7 test plans, gate rows), `pr-description.md` and `README.md`: other places where results or counts are stated.
- `design-review.md`: items D1 to D3 and I1 to I6, when a test or claim refers to them. `architecture.md` for the dialog and focus design (R1 on the jsdom limit).
- `package.json` (scripts, `engines`), `vite.config.js` (test environment and setup file), `eslint.config.js`.
- Test sources: every `*.test.js` and `*.test.jsx` under `src/`, and `src/test/setup.js`.
- `scripts/verify-browser.mjs`, which is the only committed browser check.

Do not read `node_modules` or `dist`. Do not read a result file outside the repository unless the human gives its path.

## Steps

1. **Preflight.** Read `CLAUDE.md` and the approval tables in scope. State the scope of analysis. Say that no Git state was inspected, so you cannot tell whether the recorded results match the current tree. Note what each report says about the tree it ran against.

2. **Inventory the test sources.** Glob the test files and read `vite.config.js` and `src/test/setup.js`. For each file, count `it(` and `test(` declarations with Grep, and search for `.skip`, `.only`, `.todo`, `.each`, `describe.skip`, conditional tests, fake timers, mocks and stubs, and console suppression. Record the static counts per file and in total, and say each is a declaration count.

3. **Analyse assertions.** Read every test you cite, not only its title. For each, note what it asserts: observable behaviour, the DOM state, a focus target, an ARIA attribute, a storage call, or only presence. Look for assertions that cannot fail, missing `await` on async calls, assertions inside callbacks that may never run, `try` and `catch` that swallow failures, tests that assert only on a stub, duplicate test names, and tests whose title claims more than the body checks. Note where tests dispatch synthetic events instead of real input, and where jsdom limits what a test can prove (no layout, a `<dialog>` stub, no real focus trap). Say which requirement clause or design item each test covers, and which it only touches.

4. **Extract the recorded claims.** From `verification-report.md` first, then `review-report.md`, `impl-plan.md`, `pr-description.md` and `README.md`, list every result claim with its document, line, date and wording: counts of files, tests and checks, per-group results, pass statements, defect and fix records, timings, and the browser versions. Do not paraphrase a claim into a stronger one.

5. **Compare claims with the test sources.** For each claim, check it against the static facts you read:
   - Counts: does the recorded total equal the declaration count? Do any per-area splits match the files?
   - Named tests or behaviours: does a test with that behaviour exist, and does its assertion cover the claim?
   - Aggregate results: a recorded "all tests passed" covers a test only if the recorded count equals the current declaration count. If the counts differ, name the tests that are unaccounted for and do not assume they passed.
   Report matches as "consistent with the recorded count (static)", never as a result.

6. **Compare claims with the browser script.** Read `scripts/verify-browser.mjs` in full and list its checks by group, expanding loops and tables, with a static total. Read how it records a check, how it handles informational results, and how it sets the exit code. Then map each browser row that a report claims to a script check, or to "no matching check in the committed script". Say plainly when a report states that the repository script has "the same" checks and the script does not contain them. Note what the script cannot show: browsers it does not drive, devices, screen readers, real zoom, and timing on other machines. Note where it writes its output, and that the output is not in the repository.

7. **Find missing test scenarios.** For each requirement clause, acceptance criterion, design-review item and accepted risk in scope, Grep the tests and the script for a check that asserts it. List candidates where none is found, or where the only check touches the clause without asserting it. For each give the scenario, what it traces to, why the existing evidence does not cover it, and what kind of check could cover it (jsdom test, browser script or manual check). These are observations. Do not write tests, and do not propose new features or requirements.

8. **Classify each evidence item** with the rules below. Evidence items are: each aggregate result (lint, test, build, browser run), each recorded claim, each script check group, each test file, and each missing scenario.

9. **Present** the result in the output format below.

## Classification rules

Apply these in order and say which evidence decided it.

| Class | Rule |
|---|---|
| **Not applicable** | The item does not apply to what is being assessed, with a reason cited from an approved document. Examples: a process requirement (HITL) that has no automated check by nature, or a check for something `requirements.md` lists as out of scope. "Hard to test" and "accepted limitation" are not reasons. State the citation. |
| **Fail evidenced** | Failing output for the check was supplied by the human for a run in this session, or a document records the failure as still open. Mark a document-recorded failure "recorded, not re-run". Do not downgrade a known failure because it is old or because a later report is silent. If a report says pass and supplied output says fail, classify as Fail evidenced and report the contradiction. |
| **Pass evidenced** | The human supplied output from a run made in this session on the current tree: the command, the outcome, the date and an identification of the check or counts. The supplied output is not independently verified by this skill, so label it "supplied by the human". Static analysis and reading a report can never produce this class. If nothing was supplied, state plainly that there are zero Pass evidenced items. |
| **Reported pass (unconfirmed)** | A document states the pass, count or result, with a date, and nothing from this session confirms it. Add one flag: **source present** (the named test or check exists in committed source and its assertion covers the claim), **recorded only** (no committed test or script contains the check), **count consistent** or **count mismatch** (against the static count), or **contradicted** (code or another document disagrees). The flag must appear, because it shows how reproducible the claim is. |
| **Not evidenced** | No execution output and no recorded claim exists for the item, or a test exists but no result is recorded for it and no aggregate covers it, or a required scenario has no check at all. |

Notes:
- The default state of this skill is that nothing was run. Most items will therefore be Reported pass (unconfirmed) or Not evidenced. Do not hunt for a way to award Pass evidenced.
- Classify an aggregate separately from its parts. A recorded aggregate does not make an individual test Pass evidenced.
- Informational checks that do not fail the script (for example a timing note) must be reported as informational, not as passes.

## Output format

1. **Scope and inputs:** what was in scope, which documents and approval rows were read, and what could not be read. State that nothing was run and no Git state was inspected.
2. **Summary table:** counts per class, taken from this run's reading, with the static declaration counts shown separately and labelled as declaration counts.
3. **Test-source findings:** per file, the static count, what the tests assert, any weak or unreachable assertions, and what jsdom cannot show, each with `file:line`.
4. **Claim comparison table**, one row per recorded claim:

| Claim (document:line, date) | Test or script evidence read | Classification and flag | Missing evidence or risks |
|---|---|---|---|

5. **Browser-script comparison:** the check list by group, the static total, the mapping of claimed rows to checks, and the claims with no matching check.
6. **Missing test scenarios:** the table from Step 7.
7. **Contradictions and documentation inconsistencies,** with `file:line` on both sides. Do not fix them.
8. **Not inspected,** with reasons.
9. **Open questions for the human** (HITL-7). Do not resolve ambiguities by assumption.
10. **Optional HITL-10 text:** if a decision should be recorded, name the target document and give the exact proposed entry. Write nothing, and say the decision is unrecorded until the human instructs.

## Human checkpoints

- Classification is evidence-based analysis, not a decision. The human decides what to fix, accept or defer. Accepting a limitation or deviation is recorded only on their instruction.
- Fresh results need `/sdlc-qa-verify` with the human naming each check. If the human pastes output instead, ask for the exact command, the full output, the date and the tree state, and label it "supplied by the human".
- Test changes, new tests and script changes are implementation changes. They need a separate request and `/sdlc-implement` with its own quoted approval. Never weaken a test.
- Corrections to reports go through `/sdlc-doc-sync` proposals, and the human instructs per document. A change to an approved requirement goes back through Gate 1 (HITL-11). Mark such a suggestion **REQUIRES GATE 1 RE-APPROVAL**.
- Optional delegation: for a large scope you may use a read-only subagent without Bash, such as `sdlc-requirements-analyst`, with a self-contained brief, "do not modify files" and "list what was not inspected". Do not use agents that have Bash for this skill. Re-read its citations yourself. A subagent never approves anything.
- Requirement-level mapping to code, tests and verification belongs to the `requirements-traceability` skill. Use it for that purpose and keep this skill on the quality and reliability of the evidence.

## Validation before presenting

- Every class assigned has its deciding evidence cited with `file:line` or a document line and date.
- No sentence says that something passes unless it names the supplied output that shows it, or says "recorded as passing in [document] ([date])".
- Counts are labelled declaration counts or recorded counts, and are never mixed.
- Every "Reported pass" carries one flag. Every "Not applicable" cites its reason.
- Missing scenarios trace to an approved requirement, design item or accepted risk, and none is a new feature.
- Accepted limitations appear intact, no WCAG conformance claim appears, and the "Not inspected" list is present.
- No file was created, edited or deleted, no command was run, and no approval wording appears.
