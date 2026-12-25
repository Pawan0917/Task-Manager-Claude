---
name: sdlc-implement
description: Workflow 5 - Approved Implementation. Mode B implementation of one approved plan step by the sdlc-implementation-engineer subagent. Refuses to run without quoted human approval, the approved plan step, an exact file list and the authorized checks. Runs only when the user types /sdlc-implement.
argument-hint: "<quoted approval> | <plan and step or defect ID> | <exact files> | <authorized checks>"
disable-model-invocation: true
---

# Workflow 5: Approved Implementation (Mode B, Gate 4 review)

Input: $ARGUMENTS

Typing this command is not approval (HITL-5). Continue only if the human's own words, in the input above or in a message they wrote earlier in this conversation, supply ALL FOUR items:

1. A quoted, explicit written approval to implement this specific change. Silence, "continue" and a general instruction do not count.
2. The approved plan document and the specific step, requirement ID or defect ID it covers.
3. The exact list of files that may be changed.
4. Which checks may be run, chosen from `npm run lint`, `npm test`, `npm run build`, or none.

If any item is missing or unclear, STOP. List what is missing, do not infer it, do not write an approval for the human, and do not delegate.

## Steps

1. Preflight. Read `CLAUDE.md` and the relevant approval tables. Name the requirement or finding being addressed and the files to touch (CLAUDE.md section 6). If Git is allowed, record `git status` before delegating.
2. Delegate with the Agent tool: `subagent_type: "sdlc-implementation-engineer"`. The brief must start with "MODE B" and must quote the human's approval verbatim, the plan step, the exact file list, and the authorized checks. It must also say: change only the listed files; smallest change; keep the layering and the dependency allow-list; no `npm install`, no new dependency, no edits to `package.json`, `.gitignore`, `.claude/` or the SDLC documents; do not weaken any test, lint rule or accessibility behaviour; no state-changing Git command; run only the authorized checks and report real output; if the step needs anything outside the plan, STOP and report it as an open question before making the change.
3. Do not edit any file in the main session. The subagent is the only writer in this workflow.
4. When the subagent returns, confirm the Agent call ran. If Git is allowed, run read-only `git status` and `git diff` and compare the changed files with the approved list. Report any file outside the list as a deviation.
5. Present a change report: files changed, the requirement or finding map, what changed and why, tests added or changed, checks run with exact command and result, and what was not run or not verified.

## Human checkpoints

- Before: the quoted approval above.
- After: the human reviews the code and diff at Gate 4. This workflow does not approve its own output.
- Nothing is staged, committed or pushed. Those need separate explicit approval (HITL-9, CLAUDE.md section 10).
- If documents become wrong because of the change, report which ones and propose text. Do not edit them.

## Validation before presenting

- The diff touches only the listed files. No new dependency. Layering intact.
- Checks are reported only if actually run in this run, with command, result and date. Anything else is "not run".
- No test was weakened. Any changed test is explained.
- No deviation was made silently.

## Rules

- Do not state or imply approval for merge, release or sign-off.
