---
name: sdlc-impl-plan
description: Workflow 4 - Implementation Planning. Read-only Mode A plan for a change, delegated to the sdlc-implementation-engineer subagent in Mode A only. Runs only when the user types /sdlc-impl-plan.
argument-hint: "<the approved change, requirement or finding IDs it traces to>"
disable-model-invocation: true
---

# Workflow 4: Implementation Planning (Gate 3 input, Mode A only)

Change to plan: $ARGUMENTS

If the change above is empty or names no requirement, design item or defect, ask the human and stop. No application, test, config or style change is allowed unless it traces to an approved requirement, design item or defect.

## Steps

1. Preflight. Read `CLAUDE.md` and the approval tables of `requirements.md`, `architecture.md`, `design-review.md` and `impl-plan.md`. State the scope. If Git is allowed, record `git status` before delegating so you can compare afterwards.
2. State which gates are already approved. If the change depends on a requirement or design change that is not approved, stop and name the missing gate.
3. Delegate with the Agent tool: `subagent_type: "sdlc-implementation-engineer"`. The brief must say: "MODE A ONLY. Read-only. Do not enter Mode B. No implementation change has been approved. Do not use Edit or Write. Do not run Bash except read-only Git." Include the change, the files to read (`CLAUDE.md`, `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`, `README.md`, `package.json`, source files it depends on), the dependency allow-list rule, "no new application features", and "list what was not inspected".
4. Confirm the Agent call actually ran and that the reply states Mode A. If Git is allowed, run `git status` again and confirm nothing changed.
5. Spot-check several cited `file:line` references. Present the plan as a proposal with summary, assumptions, deviations and open questions (HITL-6). Relabel the GATE line if it misstates the gate status.

## Human checkpoints

- The plan needs the human's explicit written Gate 3 decision (HITL-2, HITL-5). Do not start `/sdlc-implement` on the strength of this plan alone.
- Decisions that affect scope, dependencies or design go to the human as open questions (HITL-7).
- Changes to an approved plan go through re-approval (HITL-11).

## Validation before presenting

- Every step has files, behaviour, tests, an exit check and a requirement trace.
- No new dependency outside the allow-list. No out-of-scope feature.
- Mode A is stated in the reply and no file was changed.
- No approval wording appears.

## Rules

- Do not write the plan to a file and do not edit `impl-plan.md`. The plan stays in the reply.
- Do not state or imply approval for merge, release or sign-off.
