---
name: sdlc-qa-verify
description: Workflow 7 - QA Verification. Verification plan by default, and runs only the checks the human named, delegated to the sdlc-qa-verifier subagent. Runs only when the user types /sdlc-qa-verify.
argument-hint: "<authorized checks: none | lint | test | build | browser, and scope>"
disable-model-invocation: true
---

# Workflow 7: QA Verification (input to Gate 5)

Authorization and scope: $ARGUMENTS

## Authorization rule

- Default is planning only. If the input above names no check, authorize none.
- A check is authorized only if the human named it in this input or in an earlier message of their own. The authorizable checks are `npm run lint`, `npm test`, `npm run build` and `npm run verify:browser -- [chrome|edge] [preview|dev]`. Nothing else may be run.
- Never infer an authorization. Never write an authorization on the human's behalf.

## Steps

1. Preflight. Read `CLAUDE.md`, the approval tables, and the baseline in `verification-report.md`. State the scope and exactly which checks are authorized, quoting the human's words.
2. Delegate with the Agent tool: `subagent_type: "sdlc-qa-verifier"`. The brief must quote the authorization, list the files to read (`CLAUDE.md`, `requirements.md`, `impl-plan.md` Step 7, `verification-report.md`, `review-report.md`, `README.md`, `package.json`, `scripts/verify-browser.mjs`), and say: run only the quoted checks; list every other check under NOT RUN with the reason "not authorized"; never fix a failure; no `npm install`; no state-changing Git command; a result is fresh only if run in this run and earlier numbers are cited as "recorded in verification-report.md"; keep limitations L1 to L8 visible; never claim WCAG conformance; list what was not verified.
3. Confirm the Agent call actually ran. Compare the CHECKS RUN section with the authorization, and flag any check that ran without authorization.
4. Present AC-1 to AC-12 status marked fresh or recorded, the baseline comparison, failures and regressions with exact output, NOT RUN with reasons, limitations, and open questions (HITL-6). Relabel a misleading GATE line if needed.

## Human checkpoints

- The human authorizes each check by name. Add checks only on a new instruction.
- `build` writes the git-ignored `dist/`. `verify:browser` writes to a temporary folder. Report that and the path. Do not claim those files are in the repository and do not delete earlier evidence.
- Results feed Gate 5. They do not approve anything. Updating `verification-report.md` happens only on the human's instruction, and approved documents are not edited automatically.

## Validation before presenting

- Every "pass" has a command, result and date from this run. Every skipped check is in NOT RUN with a reason.
- No untested browser or area is reported as passing. Limitations are intact and no WCAG claim is made.
- No file was edited.

## Rules

- Do not state or imply approval for merge, release or sign-off.
