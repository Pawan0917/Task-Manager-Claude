---
name: sdlc-pr-assess
description: Workflow 8 - Pull Request Assessment. Read-only check of pr-description.md claims against the documents and read-only Git state, delegated to the sdlc-code-reviewer subagent. Never touches a pull request. Runs only when the user types /sdlc-pr-assess.
argument-hint: "<branch or scope, e.g. current branch against master>"
disable-model-invocation: true
---

# Workflow 8: Pull Request Assessment (read-only)

Scope: $ARGUMENTS

If the scope above is empty, use the current branch against `master`. If the human's message forbids Git, say so and limit the assessment to the documents.

## Steps

1. Preflight. Read `CLAUDE.md` (sections 7, 8 and 10) and the approval tables. Run read-only Git only: `status`, `log`, `diff`, `show`, `branch --list`, `rev-parse`. Verify the current state instead of relying on what the documents say.
2. Delegate with the Agent tool: `subagent_type: "sdlc-code-reviewer"`. This agent has Bash, so the brief must restrict it to read-only Git and file inspection. The brief must list the files to read (`pr-description.md`, `verification-report.md`, `review-report.md`, `impl-plan.md`, `README.md`, `CLAUDE.md`) and ask for: a claim-by-claim table of `pr-description.md` against the evidence, each claim marked recorded, fresh or unverified; stale statements, such as claims about commits or branches that do not match the Git state; the file list in the description against the actual diff; the known limitations carried into the description without softening; "do not run tests, lint or builds; do not modify files; do not open, edit or comment on a pull request".
3. Confirm the Agent call actually ran. Check the Git facts yourself with read-only commands where cheap. Spot-check cited `file:line` references.
4. Present the result: the claim table, stale statements, diff versus description, risks, what was not inspected, and open questions (HITL-6).

## Human checkpoints

- Never push, open, edit, comment on or merge a pull request, and never stage or commit. A request for this assessment is not a request for any of those (HITL-9, CLAUDE.md section 10).
- Merge approval is a human decision only. Do not write "ready to merge", "approved for merge" or equivalent.
- The meaning of "Gate 6" differs between `requirements.md` and `impl-plan.md` according to an earlier assessment in this project. Quote the document you rely on and flag the mismatch for the human. Do not resolve it by assumption.

## Validation before presenting

- Each claim is marked recorded, fresh or unverified. Nothing unverified is called a pass.
- Stale or contradicted statements are listed with `file:line`.
- Limitations are carried over intact.
- No state-changing Git command was used and no file was modified.

## Rules

- Do not edit `pr-description.md` or any other file. Proposed text stays in the reply.
- Do not state or imply approval for merge, release or sign-off.
