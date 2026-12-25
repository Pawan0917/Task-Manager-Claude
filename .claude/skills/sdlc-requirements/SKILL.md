---
name: sdlc-requirements
description: Workflow 1 - Requirements Analysis. Read-only analysis of a stated need or change request against the approved requirements, delegated to the sdlc-requirements-analyst subagent. Runs only when the user types /sdlc-requirements.
argument-hint: "<need, change request, or question>"
disable-model-invocation: true
---

# Workflow 1: Requirements Analysis (Gate 1 input)

Request: $ARGUMENTS

If the request above is empty, ask the human what to analyse and stop.

## Steps

1. Preflight. Read `CLAUDE.md` and the approval table of `requirements.md`. State the scope of analysis. Read-only Git (`status`, `log`) is allowed unless the human's message forbids Git.
2. State which gates are already approved according to the approval tables. Do not reopen them.
3. Delegate with the Agent tool: `subagent_type: "sdlc-requirements-analyst"`. Write a self-contained brief: the request, the files to read (`CLAUDE.md`, `requirements.md`, `README.md`; for impact only `architecture.md`, `impl-plan.md`, `review-report.md`), the already-approved gate state, "do not modify files", and "list what you did not inspect". Do the analysis through the subagent, not in the main session.
4. When the subagent returns, confirm the Agent call actually ran. Spot-check several cited `file:line` references with Read. The subagent summary is not evidence.
5. Present the result with a short summary, assumptions, deviations and open questions (HITL-6). If the subagent's GATE line says "Awaiting explicit human decision" for an already-approved gate, relabel it as an observation and say so.

## Human checkpoints

- Any change to an approved requirement needs Gate 1 re-approval (HITL-11). Mark it REQUIRES GATE 1 RE-APPROVAL.
- Ambiguities go to the human as open questions (HITL-7). Do not resolve them by assumption.
- Do not start workflow 2, 3 or 4 for a changed requirement until the human has approved it in writing (HITL-1, HITL-5).
- Never approve on the human's behalf. Do not write any approval row.

## Validation before presenting

- Every cited requirement ID exists in `requirements.md` (Grep).
- No out-of-scope feature is added. "Clear completed" stays out of scope.
- Every proposed requirement is testable and carries an ID and a re-approval flag where it changes an approved item.
- No file was created, edited or deleted. No approval wording appears.
- A "not inspected" list is present.

## Rules

- Do not edit any file, including the SDLC documents and `CLAUDE.md`. Proposals stay in the reply.
- Propose HITL-10 record text if useful, but name the target document and write nothing until the human instructs.
- Do not state or imply approval for merge, release or sign-off.
