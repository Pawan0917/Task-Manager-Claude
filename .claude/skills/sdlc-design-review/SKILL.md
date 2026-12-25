---
name: sdlc-design-review
description: Workflow 3 - Design Review. Gate 2 style review of a proposed design change or amendment, delegated to the sdlc-architecture-designer subagent. Runs only when the user types /sdlc-design-review.
argument-hint: "<the proposed design change, or a path to the proposal text>"
disable-model-invocation: true
---

# Workflow 3: Design Review (Gate 2 input)

Proposal under review: $ARGUMENTS

If the proposal above is empty or does not state which approved requirement it traces to, ask the human and stop.

## Steps

1. Preflight. Read `CLAUDE.md` and the approval tables of `requirements.md`, `architecture.md` and `design-review.md`. State the scope of analysis. Read-only Git is allowed unless the human's message forbids Git.
2. Check the precondition. If the proposal needs a new or changed requirement, stop and tell the human it must pass Gate 1 first (`/sdlc-requirements`). Do not proceed on an unapproved requirement change (HITL-1, HITL-11).
3. Delegate with the Agent tool: `subagent_type: "sdlc-architecture-designer"`. Write a self-contained brief: the proposal text, the approved requirement IDs it traces to, the files to read (`CLAUDE.md`, `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`), the approved decisions to preserve, "propose amendments in the A1 to A5 style (ID, target section, exact change text, re-approval flag)", "list alternatives with reasons and risks", "do not modify files", and "list what was not inspected".
4. Confirm the Agent call actually ran. Spot-check several cited `file:line` references with Read.
5. Present the result with summary, assumptions, deviations and open questions (HITL-6). Relabel the subagent's GATE line if it misstates the gate status.

## Human checkpoints

- Gate 2 is the human's decision: Approve, Request Changes or Reject (HITL-2). An amendment is a proposal until the human approves it in writing.
- Any change to approved architecture is marked REQUIRES RE-APPROVAL (HITL-11).
- A new dependency or a departure from an approved decision is shown as a DEVIATION and never adopted.
- Do not start workflow 4 until the human has approved the amendment.

## Validation before presenting

- Every amendment has an ID, a target section, exact change text and a re-approval flag.
- Alternatives carry reasons. Layering and the dependency allow-list are intact.
- The traceability impact is stated.
- No file was created, edited or deleted. No approval wording appears.

## Rules

- Do not edit `architecture.md`, `design-review.md` or any other file. Proposed text stays in the reply.
- Do not state or imply approval for merge, release or sign-off.
