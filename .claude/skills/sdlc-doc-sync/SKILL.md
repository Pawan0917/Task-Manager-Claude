---
name: sdlc-doc-sync
description: Workflow 9 - Documentation Synchronization. Read-only search for drift between SDLC documents, CLAUDE.md, package.json and the code, with exact proposed text changes. Edits nothing. Runs only when the user types /sdlc-doc-sync.
argument-hint: "<documents or topic to check, or 'all'>"
disable-model-invocation: true
---

# Workflow 9: Documentation Synchronization (proposals only)

Scope: $ARGUMENTS

If the scope above is empty, ask the human which documents or topic to check and stop.

## Steps

1. Preflight. Read `CLAUDE.md` (sections 4, 8 and 12). State the scope of analysis. Read-only Git is allowed unless the human's message forbids Git.
2. Read the approval table of each document in scope before judging it. The approval table is the record. A "Draft - pending approval" status line that disagrees with an approved table is reported, not silently fixed.
3. Find drift between documents, and between documents and the code, `package.json` or the Git state. Check: status lines against approval tables; test counts, limitation IDs L1 to L8 and observation IDs O1 to O11; accepted deviations; commands and Node versions in `README.md` against `package.json`; statements about commits, branches or the repository state; prop lists and component descriptions against `src/`; cross-references between documents.
4. Delegation is optional and there is no dedicated agent for this workflow. If a code-versus-document check needs delegation, use the Agent tool with `subagent_type: "sdlc-code-reviewer"` and a self-contained brief: the specific claims to check, the files to read, "read-only, do not modify files, no state-changing Git command, list what was not inspected". Otherwise do the read-only checks in the main session with Read, Glob and Grep.
5. Treat earlier subagent observations as hints, not facts. Re-verify each one by reading the cited location before listing it.
6. Present, per target document, each item as: document and line, what is wrong, the trigger (code, other document or Git state), the exact proposed before and after text, and whether it touches approved content and so needs re-approval (HITL-11).

## Human checkpoints

- Approved documents are not edited without explicit human instruction. The human instructs per document, after reviewing the proposed text (CLAUDE.md section 8).
- When a change affects behaviour, flag which documents need updates: README, architecture, verification-report, review-report, pr-description.
- Never rewrite or backdate an approval table. Never write an approval row the human did not give.
- A HITL-10 record is proposed with its target document and exact text, and written only after the human instructs. Until then say the decision is unrecorded.

## Validation before presenting

- Every item cites the document and line, and the trigger.
- No count is updated without re-running the check that produced it. An unrerun count is reported as "not re-run".
- Draft-versus-approved status mismatches are mentioned, not hidden.
- No file was created, edited or deleted.

## Rules

- Do not edit any document in this workflow, including `CLAUDE.md`.
- Do not state or imply approval for merge, release or sign-off.
