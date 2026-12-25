---
name: sdlc-code-review
description: Workflow 6 - Code Review. Read-only review of the baseline or a named scope by the sdlc-code-reviewer subagent. Runs only when the user types /sdlc-code-review.
argument-hint: "<scope: 'baseline', file paths, or a diff range>"
disable-model-invocation: true
---

# Workflow 6: Code Review (input to Gate 5)

Scope: $ARGUMENTS

If the scope above is empty, ask the human what to review and stop.

## Steps

1. Preflight. Read `CLAUDE.md` and the approval tables of `requirements.md`, `architecture.md` and `review-report.md`. State the scope of analysis. Read-only Git is allowed unless the human's message forbids Git.
2. State which gates are already approved. Do not reopen them.
3. Delegate with the Agent tool: `subagent_type: "sdlc-code-reviewer"`. Write a self-contained brief: the scope, the files to read (`CLAUDE.md`, `requirements.md`, `architecture.md`, `design-review.md`, `review-report.md`, the relevant files under `src/` and their tests, `package.json`), and these rules: read-only; do not execute tests, lint or builds; no state-changing Git command; do not fix anything; every finding needs `file:line`, an ID, a concrete failure scenario and a recommendation; do not re-raise accepted limitations (L1 to L8, O1 to O11, accepted deviations) as new defects; say the review is not independent of the human gate; list what was not inspected.
4. Confirm the Agent call actually ran. Spot-check the cited `file:line` references for the top findings by Read, and say which you checked.
5. Present severity-ranked findings, existing limitations confirmed or contradicted, what was not inspected, and open questions (HITL-6). If a GATE line says "Awaiting explicit human decision" for an already-approved gate, relabel it as an observation.

## Human checkpoints

- This is input to Gate 5, not a decision. The human decides what to fix and whether any finding is an accepted deviation (HITL-7).
- A self-review by an AI agent is not independent review (CLAUDE.md section 7). Say so.
- Any fix needs a separate request, and `/sdlc-implement` with its own quoted approval.

## Validation before presenting

- Each finding has a citation, an ID, a failure scenario and a recommendation, and follows the review-report severity scale (Blocking, Medium, Low).
- Accepted items are referenced, not re-raised. "No findings" is stated plainly if true, with what was and was not inspected.
- No state-changing command was used and no file was modified.

## Rules

- Do not edit any file, including `review-report.md`.
- Do not state or imply approval for merge, release or sign-off.
