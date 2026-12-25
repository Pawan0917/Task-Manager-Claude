---
name: sdlc-architecture-assess
description: Workflow 2 - Architecture Assessment. Read-only assessment of the existing design against approved requirements and, if asked, the code, delegated to the sdlc-architecture-designer subagent. Runs only when the user types /sdlc-architecture-assess.
argument-hint: "<focus area, or 'baseline'>"
disable-model-invocation: true
---

# Workflow 2: Architecture Assessment (observations only)

Focus: $ARGUMENTS

If the focus above is empty, assess the whole baseline.

## Steps

1. Preflight. Read `CLAUDE.md` and the approval tables of `architecture.md` and `design-review.md`. State the scope of analysis. Read-only Git is allowed unless the human's message forbids Git.
2. State which gates are already approved according to the approval tables. Do not reopen them.
3. Delegate with the Agent tool: `subagent_type: "sdlc-architecture-designer"`. Write a self-contained brief: the focus, the files to read (`CLAUDE.md`, `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`; `src/` only if the focus needs a code comparison), the approved gate state, and these rules: read-only, do not propose new features, do not change approved decisions, report inconsistencies as findings with `file:line`, list what was not inspected.
4. Confirm the Agent call actually ran. Spot-check several cited `file:line` references with Read. The subagent summary is not evidence.
5. Present the result: summary, findings by severity, risks, what was not inspected, any errors. Relabel an "Awaiting decision" GATE line for an already-approved gate as an observation.

## Human checkpoints

- Findings are observations only. They approve nothing and change nothing.
- If a finding would need an architecture change, stop and offer workflow 3 (`/sdlc-design-review`) for the human to decide. A requirements change goes back to Gate 1.
- Documentation inconsistencies are carried forward for `/sdlc-doc-sync`. Do not fix them here.

## Validation before presenting

- Every requirement group is mapped or marked a gap.
- Layering rules and the dependency allow-list are confirmed intact or flagged.
- Every finding cites a document section or `file:line`.
- No file was created, edited or deleted.

## Rules

- Do not edit any file. Do not propose new application features.
- Do not state or imply approval for merge, release or sign-off.
- Write no approval row and no record entry unless the human instructs.
