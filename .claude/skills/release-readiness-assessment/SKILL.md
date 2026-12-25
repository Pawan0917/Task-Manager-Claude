---
name: release-readiness-assessment
description: Read-only, evidence-based release readiness assessment for the Task Manager SDLC project. Use when the user asks whether the work is ready to release or merge, what blockers or outstanding human decisions remain, for a go or no-go view, a release decision register, an approval gate status, or a comparison of the pull request description against the review and verification findings. Classifies items as Confirmed blocker, Potential blocker, Evidence gap or Resolved, and gives an overall assessment of Blocked, Pending human decision or Insufficient evidence. Never approves a release or merge, runs checks, runs Git or edits files.
argument-hint: "[optional scope: a branch or pull request name, a gate, a document, or all]"
---

# Release Readiness Assessment (read-only)

Scope: $ARGUMENTS

If the scope above is empty and the user's request names no branch, pull request, gate or document, assess everything the repository documents describe. If the request is unclear, ask the human and stop.

## Purpose

Collect what the SDLC documents, review findings, verification evidence and pull request description say, check them against each other, and show what stands between the project and a human release or merge decision. The output is analysis input for the human. It is not an approval, not a sign-off, and never a statement that the work is ready.

## Hard rules

- Use only Read, Glob and Grep. Do not use Bash, Git, npm, node, `gh` or any network tool. Do not run tests, lint, builds or browser checks. Do not run Git commands.
- Do not edit, create, delete, format or stage any file. This includes application code, tests, config, the SDLC documents, `CLAUDE.md`, agents, existing skills, `settings.json` and `.gitignore`. Keep the result in the reply. Write it to a file only if the human names the file and instructs it.
- Do not create, open, edit, comment on, push or merge a pull request, and do not stage or commit.
- Do not invent approvals, test results, counts, dates, branch or pull request states, or CI results. A result in a document is a historical statement with that document's date. Never write "passes" or "all clear" in your own voice. Write "recorded as passing in [document] ([date])".
- Never approve anything on the human's behalf. Never write "ready to merge", "ready to release", "approved for merge", "safe to release" or an equivalent. No approval row is written by this skill.
- Release conditions come only from approved documents (see Step 3). Do not invent release criteria, add requirements or propose features. Out of scope for the product: accounts, backend or API, task editing, due dates, priorities, categories, search, drag-and-drop, notifications, i18n, "Clear completed".
- Do not remove or soften accepted limitations (L1 to L8), observations (O1 to O11), accepted deviations or accepted risks (R2, R3). Do not claim WCAG conformance, Firefox or Safari support, screen reader behaviour or real-touch behaviour.
- Subagent summaries and earlier analyses are hints, not evidence. Re-read each cited location before relying on it.

## Required repository documents

Read these first, and say which you could not read:

- `CLAUDE.md`, especially the sections on human approval, verification expectations, known limitations, and Git and pull request safety.
- `requirements.md`: the HITL rules, the gate table, the acceptance criteria, the Gate 1 resolutions and its approval table.
- `architecture.md` and `design-review.md`: approval tables, accepted risks, and design decisions that findings refer to.
- `impl-plan.md`: its gate result rows and its Definition of Done.
- `review-report.md`: findings, the severity scale, resolutions and its approval row.
- `verification-report.md`: recorded evidence, defects found and fixed, limitations and its approval row.
- `pr-description.md` and `README.md`: the claims made to the reviewer and the reader.
- `package.json` for commands and the `engines` field.
- Code, tests and `scripts/verify-browser.mjs` only to spot-check a claim or a finding. Do not read `node_modules` or `dist`.
- Facts the human supplies in this session (for example a pull request state, a CI result, or pasted check output). Label each "supplied by the human, not verified".

## Steps

1. **Preflight.** Read `CLAUDE.md` and every approval table in scope. A "Draft" status line that disagrees with an approved table is reported as a documentation inconsistency. The approval table is the record. State the scope, and state that no Git, GitHub or CI state was inspected unless the human supplied it.

2. **Extract the explicit reviewer decisions.** From each approval table and gate result row, record: reviewer, decision (Approve, Request Changes or Reject), date, the artifact it covers, the exact scope of what was approved, and the comments. Quote the scope wording. Note that file-based records cannot prove who wrote them, and say so once.

3. **Establish the release conditions** from approved documents only: the gate table and HITL rules in `requirements.md`, the acceptance criteria, the Definition of Done in `impl-plan.md`, and the rules in `CLAUDE.md`. Cite each as `document:line`. If a gate is defined differently in two documents, quote both and flag the mismatch for the human. Do not choose between them. If no document states a condition for an item, do not invent one. Classify that item as a Potential blocker or an Evidence gap and ask.

4. **Collect the findings and defects.** Gather every finding from `review-report.md`, `verification-report.md`, any review output the human supplied, and any defect recorded as found, fixed or open. Keep the source severity (the scale in `review-report.md`: Blocking, Medium, Low). If a source gives none, write "unrated". Do not create new defects. Contradictions you find yourself go under Conflicting claims, not under defects.

5. **Assess the test and acceptance evidence.** For each acceptance criterion and each recorded aggregate result (lint, tests, build, browser run), record what the documents state, with date and document. Mark each as recorded, or supplied by the human. If a recorded browser claim is not present in the committed script, or a recorded count differs from a static count, report it as a conflict. Nothing is fresh unless the human supplied output from this session. The vocabulary of the `test-evidence-analysis` skill (Pass evidenced, Fail evidenced, Reported pass (unconfirmed), Not evidenced, Not applicable) may be used. Without supplied output, expect everything to be Reported.

6. **Compare the pull request claims with the review findings.** List every claim in `pr-description.md` about status, scope, files, results, limitations and process. For each, say whether it is supported, unsupported, contradicted or omits a limitation, with `document:line` on both sides. Check that every accepted limitation and deviation is carried into the description without softening. Check that the description's account of the repository state (commits, branches, remote) agrees with what the other documents and any supplied facts say, and flag stale statements. If the repository state was not supplied, mark it as an Evidence gap.

7. **Find conflicting claims** between documents, between documents and code, and between documents and the script. List each with `document:line` on both sides and why it matters to a release decision. Do not resolve a conflict by assumption.

8. **Build the release decision register.** One row per decision a human must or did make before release, including each gate, each accepted limitation or deviation, each open question from the findings, and the final merge or release decision. For each row give: the decision, who decides, the evidence of a decision (the cited row or "none found"), and the status: **Recorded**, **Not recorded**, or **Ambiguous** (documents disagree on what the decision is).

9. **Classify each item** with the rules below, then give the overall assessment.

## Classification rules

Choose the strongest class the evidence supports. Every item cites the release condition it affects and the evidence that decided its class.

| Class | Rule |
|---|---|
| **Confirmed blocker** | Evidence you read shows a stated release condition is unmet: an open finding rated Blocking; a SHALL or MUST requirement shown unmet with no recorded human acceptance; a failing check evidenced (supplied output, or a document that records it as still open); a required gate with no explicit written approval and no recorded alternative; or a document recording that a decision is still pending. |
| **Potential blocker** | The evidence suggests a release condition might be unmet, but it is not conclusive: an open Medium finding awaiting a decision; a contradiction whose effect on a release condition is unclear; a gate definition that differs between documents; a recorded claim contradicted by the committed script. State what would confirm or clear it. |
| **Evidence gap** | Needed evidence is missing or unreadable, so the item cannot be classed as a blocker or as resolved: no fresh results; an unknown pull request, CI or repository state; a missing approval record; an unverifiable claim. State exactly what evidence would close it and who can supply it. |
| **Resolved** | Closing evidence is cited: a fix read in source with a later recorded verification, or a human decision recorded in an approval table that names the item. Say which kind it is: "fixed" or "accepted by the human". Add "recorded, not re-run" when the closure relies on a historical result. A resolved item is not a fresh pass, and an accepted limitation stays visible. |

## Overall assessment

Give exactly one of these, with the items that decided it. Apply them in order:

1. **Blocked:** at least one Confirmed blocker exists.
2. **Insufficient evidence:** no Confirmed blocker, but at least one Potential blocker or a material Evidence gap prevents an informed human decision. State which items.
3. **Pending human decision:** no Confirmed blocker, no Potential blocker, no material Evidence gap, and the remaining items are decisions only the human can make.

None of these means the work is ready. Always add the line: **Final human approval (merge or release): Not recorded.** Change it only if an explicit authorized record exists: a written Approve decision by the named human reviewer that names the merge or release itself, found in an approval row or supplied by the human in their own words in this session. An approval of a review, a checkpoint, a commit step or a different artifact is not a merge approval (HITL-5). Even then, write "recorded in [document]:[line]; authorship not independently verifiable", and do not write that the work is approved.

## Output format

1. **Scope and evidence reviewed:** documents and rows read, supplied facts (labelled), and what could not be read.
2. **Release decision register:** table of the Step 8 rows.
3. **Explicit reviewer decisions:** the Step 2 table, with each decision's exact scope.
4. **Approval gates:** each gate as defined in `requirements.md`, each additional gate recorded in `impl-plan.md`, and the evidence found for each, with status Recorded, Not recorded or Ambiguous. Show the Final human approval line here.
5. **Severity-ranked defects and findings:** open and closed, ranked by source severity, each with its class and its release condition.
6. **Test and acceptance evidence:** the Step 5 results, each labelled recorded or supplied, with dates.
7. **Pull request claims against review findings:** the Step 6 table.
8. **Conflicting claims:** the Step 7 table.
9. **Outstanding human decisions:** each as a question with the options the documents allow. Do not choose an option.
10. **Overall assessment:** one of Blocked, Insufficient evidence or Pending human decision, with the deciding items, and the Final human approval line.
11. **Not inspected:** with reasons.
12. **Optional HITL-10 text:** if a decision should be recorded, name the target document and give the exact proposed entry. Write nothing, and say the decision is unrecorded until the human instructs.

## Human checkpoints

- The release and merge decision is the human's alone. This skill never approves, recommends merging, or implies readiness.
- Fresh results need `/sdlc-qa-verify` with the human naming each check. Pull request actions, staging and commits need the human's explicit instruction for that specific action. Fixes need a separate request and `/sdlc-implement` with its own quoted approval. Document corrections go through `/sdlc-doc-sync` proposals and the human's per-document instruction.
- A change to an approved requirement goes back through Gate 1 (HITL-11). Mark any such suggestion **REQUIRES GATE 1 RE-APPROVAL**.
- Accepting a limitation, deviation or blocker is a human decision. It is recorded only on their instruction.
- Optional delegation: for a large scope you may use a read-only subagent without Bash, with a self-contained brief, "do not modify files" and "list what was not inspected". Do not use agents that have Bash for this skill. A subagent never approves anything, and delegation does not relax any rule above.

## Validation before presenting

- Every class and status has cited evidence (`document:line`, with date for results). Every blocker names the release condition it affects.
- No sentence says that something passes, or that the work is ready, approved, safe or clear. Results are worded "recorded as ... in [document] ([date])".
- Accepted limitations, deviations and risks appear intact. No WCAG conformance claim appears.
- The overall assessment is one of the three allowed values, chosen by the stated order, and the Final human approval line is present.
- The "Conflicting claims" and "Not inspected" sections are present, even if the former says none were found, with what was compared.
- No file was created, edited or deleted, no command was run, no pull request action was taken, and no approval wording was written.
