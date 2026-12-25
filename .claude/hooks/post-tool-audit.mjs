#!/usr/bin/env node
// PostToolUse audit hook. Appends one metadata line per call to <project>/.claude/audit/YYYY-MM-DD.jsonl.
// Records only: ts, event, tool, outcome. It never reads or stores tool arguments, responses or file contents.
// It prints nothing, runs no commands, and always exits 0 so it can never block a tool.
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const EVENTS = { PostToolUse: 'success', PostToolUseFailure: 'failure' }

function record(input) {
  const event = input && Object.hasOwn(EVENTS, input.hook_event_name) ? input.hook_event_name : 'unknown'
  const name = input && typeof input.tool_name === 'string' ? input.tool_name : ''
  return {
    ts: new Date().toISOString(),
    event,
    tool: /^[A-Za-z0-9_.:-]{1,64}$/.test(name) ? name : 'unknown',
    outcome: EVENTS[event] || 'unknown',
  }
}

function projectRoot(input) {
  const cwd = input && typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd()
  let root = process.env.CLAUDE_PROJECT_DIR || cwd
  if (process.platform === 'win32') root = root.replace(/^\/([a-zA-Z])\//, '$1:/')
  return path.resolve(root)
}

try {
  let input = null
  try {
    input = JSON.parse(readFileSync(0, 'utf8'))
  } catch {
    input = null // malformed input is logged as "unknown", never as raw text
  }
  const rec = record(input)
  const dir = path.join(projectRoot(input), '.claude', 'audit')
  mkdirSync(dir, { recursive: true })
  appendFileSync(path.join(dir, `${rec.ts.slice(0, 10)}.jsonl`), JSON.stringify(rec) + '\n')
} catch {
  // Auditing must never interfere with the tool call.
}
process.exitCode = 0
