#!/usr/bin/env node
// PreToolUse safety hook. Emits only "ask" or "deny" (never "allow"); no output means no opinion.
// Reads stdin, writes only the decision JSON, and logs nothing.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const RANK = { none: 0, ask: 1, deny: 2 }
let result = { d: 'none', why: '' }
const note = (d, why) => {
  if (RANK[d] > RANK[result.d]) result = { d, why }
}
const words = (s) => new Set(s.split(/\s+/))

// Known read-only commands. Anything not listed here or handled below asks for approval.
const READ_CMDS = words('ls dir cat type head tail wc grep egrep fgrep rg findstr jq diff cmp comm uniq cut tr nl column basename dirname realpath readlink stat file du df tree pwd cd pushd popd echo printf true false test [ [[ which where whoami hostname date uname sleep md5sum sha1sum sha256sum cksum gc gci gi gl gm sl write-output write-host out-string out-null test-path split-path join-path resolve-path start-sleep foreach-object % ? for foreach in case esac done fi try catch finally switch return exit break continue function param begin process end')
const PREFIX = words('call command env sudo time nohup exec builtin do then else elif if while until !')
const GIT_READ = words('status log diff show blame rev-parse rev-list ls-files ls-tree cat-file describe shortlog grep check-ignore merge-base show-ref for-each-ref name-rev diff-tree diff-index diff-files whatchanged version help')
const PKG = words('npm yarn pnpm')
const PKG_READ = words('ls list ll la view info show outdated explain why help root bin prefix')
const INTERPRETERS = words('node python python3 py perl ruby php deno bun tsx ts-node dotnet java npx pnpx bunx')
const DOWNLOADERS = words('curl wget iwr irm invoke-webrequest invoke-restmethod start-bitstransfer certutil bitsadmin scp sftp ssh ftp')
const SHELLS = words('bash sh zsh pwsh powershell cmd eval')

// A table row that records a human decision, or a claim that merge or release is approved.
const APPROVAL_ROW = /\|\s*\*{0,2}(approve|request changes|reject)\*{0,2}\s*\||\|\s*\*{0,2}(final review )?approved\s+\d{4}-\d{2}-\d{2}|\|\s*\*{0,2}(gate|step)\s+[\w.]+(\s+checkpoint)?\s+result/i
const RELEASE_CLAIM = /\b(approved|ready)\s+(for|to)\s+(the\s+)?(merge|release|sign-?off)\b/i

// Blank out quoted text and escaped characters so keywords inside them are not read as commands.
// `uncertain` is set for unterminated quotes and for command substitution inside double quotes.
function mask(s) {
  let q = ''
  let out = ''
  let uncertain = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '\\' && q !== "'" && i + 1 < s.length) {
      out += '__'
      i++
    } else if (q) {
      if (c === q) {
        q = ''
        out += c
      } else {
        if (q === '"' && (c === '`' || (c === '$' && s[i + 1] === '('))) uncertain = true
        out += '_'
      }
    } else {
      if (c === '"' || c === "'") q = c
      out += c
    }
  }
  return { text: out, uncertain: uncertain || q !== '' }
}

function checkGit(args, seg) {
  if (/--no-verify|--no-gpg-sign|commit\.gpgsign=false|core\.hookspath/i.test(seg)) {
    return note('deny', 'Skipping Git hooks or signing is never allowed (CLAUDE.md section 10).')
  }
  let i = 0
  while (i < args.length && args[i].startsWith('-')) {
    i += ['-C', '-c', '--git-dir', '--work-tree', '--namespace'].includes(args[i]) ? 2 : 1
  }
  const sub = (args[i] || '').toLowerCase()
  const rest = args.slice(i + 1)
  const flag = (re) => rest.some((a) => re.test(a))
  const plain = rest.filter((a) => !a.startsWith('-'))
  const deny = (what) => note('deny', `${what} is never allowed (CLAUDE.md section 10).`)
  const ask = () => note('ask', 'Git operations that change state, or are not known to be read-only, need explicit human approval (CLAUDE.md section 10).')
  if (sub === 'commit' && flag(/^-[A-Za-z]*n$|^-n[A-Za-z]*$/)) deny('Skipping Git hooks with "git commit -n"')
  else if (sub === 'push' && (flag(/^(-f|--force.*|--mirror)$/i) || flag(/^\+/))) deny('Force-push')
  else if (sub === 'push' && (flag(/^(-d|--delete)$/) || plain.some((a) => a.startsWith(':')))) deny('Deleting a remote branch')
  else if (sub === 'reset' && flag(/^--hard$/)) deny('"git reset --hard"')
  else if (sub === 'clean' && flag(/^(-[A-Za-z]*f[A-Za-z]*|--force)$/)) deny('"git clean -f"')
  else if (['filter-branch', 'filter-repo'].includes(sub) || (sub === 'reflog' && /^(expire|delete)$/.test(rest[0] || ''))) deny('Rewriting or destroying history')
  else if (sub === 'branch' && flag(/^(-[A-Za-z]*[dD][A-Za-z]*|--delete)$/)) deny('Deleting a branch')
  else if (sub === 'config') {
    const read = flag(/^(--get.*|--list|-l|--show-origin|--show-scope)$/i)
    const write = flag(/^(--(unset.*|add|replace-all|edit|rename-section|remove-section)|-e)$/i) || (!read && plain.length >= 2)
    if (write) deny('Changing Git config')
  } else if (sub === 'add' && flag(/^(\.|-A|--all|:\/|\*)$/)) deny('"git add ." and "-A" (stage named files only)')
  else if (sub === 'stash') {
    if (!['list', 'show'].includes((rest[0] || '').toLowerCase())) ask()
  } else if (sub === 'tag') {
    if (plain.length && !flag(/^(-l|--list|--contains|--points-at)$/)) ask()
  } else if (sub === 'branch') {
    const change = flag(/^(-[mMcCuf]|--(move|copy|force|set-upstream-to.*|unset-upstream))$/)
    if (change || (plain.length && !flag(/^(-l|--list|--contains|--merged|--no-merged)$/))) ask()
  } else if (sub === 'remote') {
    if (rest.length && !['-v', 'show', 'get-url'].includes(rest[0])) ask()
  } else if (sub === 'worktree') {
    if (rest[0] !== 'list') ask()
  } else if (sub && !GIT_READ.has(sub)) ask()
}

function checkGh(args) {
  const [g = '', v = ''] = args.filter((a) => !a.startsWith('-')).map((a) => a.toLowerCase())
  if ((g === 'pr' && v === 'merge') || (g === 'release' && v === 'create')) {
    return note('deny', 'Merge and release are human decisions (CLAUDE.md section 4).')
  }
  const apiRead = g === 'api' && !args.some((a) => /^(-X|--method|-f|-F|--field|--raw-field|--input)/i.test(a))
  const read = apiRead || ['view', 'list', 'status', 'diff', 'checks'].includes(v) || (!g && args.every((a) => /^(-v|--version|-h|--help)$/.test(a)))
  if (!read) note('ask', 'GitHub commands that create or change anything, or are not known to be read-only, need explicit human approval (CLAUDE.md section 10).')
}

function checkPkg(args) {
  const sub = (args.find((a) => !a.startsWith('-')) || '').toLowerCase()
  if (sub === 'publish') return note('deny', 'Publishing is a release action reserved for the human (CLAUDE.md section 4).')
  const read = PKG_READ.has(sub) || (sub === 'audit' && !args.includes('fix')) || (!sub && args.length > 0 && args.every((a) => /^(-v|--version)$/.test(a)))
  if (!read) note('ask', 'Installs, scripts and other package commands need explicit human approval (CLAUDE.md sections 3, 5 and 7).')
}

function checkSegment(seg) {
  const t = seg.trim().split(/\s+/).filter(Boolean)
  while (t.length && (/^[A-Za-z_]\w*=/.test(t[0]) || PREFIX.has(t[0].toLowerCase()))) t.shift()
  if (!t.length) return
  if (/["']/.test(t[0])) return note('ask', 'A quoted command name cannot be inspected; confirm it manually.')
  const cmd = path.basename(t[0]).toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '')
  const args = t.slice(1)
  const has = (re) => args.some((a) => re.test(a))
  if (cmd === 'git') return checkGit(args, seg)
  if (cmd === 'gh') return checkGh(args)
  if (PKG.has(cmd)) return checkPkg(args)
  if (DOWNLOADERS.has(cmd)) return note('ask', 'Downloads and network transfers can write files or send data; human approval required (CLAUDE.md sections 6 and 11).')
  if (SHELLS.has(cmd)) return note('ask', 'A nested shell command cannot be inspected; confirm it manually.')
  if (INTERPRETERS.has(cmd)) {
    const safe = cmd === 'node' ? /^(--check|-c|--version|-v)$/ : /^(--version|-V)$/
    if (!has(safe) || has(/^(-e|--eval|-p|--print)$/)) note('ask', 'Interpreters can run code and write files; human approval required (CLAUDE.md section 6).')
    return
  }
  if (cmd === 'find') {
    if (has(/^-(delete|exec|execdir|ok|okdir|fprint.*|fls)$/)) note('ask', 'This find option can delete or write files; human approval required (CLAUDE.md section 6).')
    return
  }
  if (cmd === 'sed') {
    if (has(/^(-[A-Za-z]*i|--in-place)/)) note('ask', 'In-place edits need explicit human approval (CLAUDE.md section 6).')
    return
  }
  if (cmd === 'sort') {
    if (has(/^(-o|--output.*)$/)) note('ask', 'Writing sorted output to a file needs explicit human approval (CLAUDE.md section 6).')
    return
  }
  if (READ_CMDS.has(cmd) || /^(get|select|where|sort|measure|format|convertto|convertfrom)-/.test(cmd)) return
  note('ask', 'Unrecognised or potentially modifying command; human approval required (CLAUDE.md sections 5 and 6).')
}

function checkShell(command) {
  const { text, uncertain } = mask(command)
  if (uncertain) note('ask', 'Quoting, escapes or command substitution could hide a command; confirm it manually.')
  const bare = text.replace(/\d*>&\d+|\d*>>?\s*(\/dev\/null|nul|\$null)\b/gi, '')
  if (bare.includes('>')) note('ask', 'Shell redirection can overwrite files; human approval required (CLAUDE.md section 6).')
  for (const seg of bare.split(/&&|\|\||[;|&\r\n`(){}]/)) checkSegment(seg)
}

function readText(file) {
  try {
    return existsSync(file) ? readFileSync(file, 'utf8') : ''
  } catch {
    return ''
  }
}

// Every full line of `text` that contains `frag`, so a partial edit of any approval row is seen.
function around(text, frag) {
  if (!frag) return ''
  let out = ''
  for (let i = text.indexOf(frag); i >= 0; i = text.indexOf(frag, i + frag.length)) {
    const s = text.lastIndexOf('\n', i) + 1
    const e = text.indexOf('\n', i + frag.length)
    out += text.slice(s, e < 0 ? text.length : e) + '\n'
  }
  return out || frag
}

const rows = (s) => String(s || '').split(/\r?\n/).filter((l) => APPROVAL_ROW.test(l))
const claim = (s) => RELEASE_CLAIM.test(String(s || ''))

function checkFile(input, root, cwd, tool) {
  const target = input.file_path || input.notebook_path
  if (typeof target !== 'string' || !target) return
  const abs = path.resolve(cwd, target)
  const rel = path.relative(root, abs)
  if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) return // outside project: no opinion
  const disk = readText(abs)
  const REWRITE = 'Existing approval records must never be rewritten or backdated (CLAUDE.md sections 4 and 8).'
  let added = false
  if (tool === 'Write') {
    const next = String(input.content || '')
    if (rows(disk).some((l) => !next.includes(l.trim()))) note('deny', REWRITE)
    added = rows(next).some((l) => !disk.includes(l.trim())) || (claim(next) && !claim(disk))
  } else {
    for (const ed of Array.isArray(input.edits) ? input.edits : [input]) {
      const oldS = String((ed && ed.old_string) || '')
      const newS = String((ed && ed.new_string) || '')
      if (rows(around(disk, oldS)).length) note('deny', REWRITE)
      added = added || rows(newS).some((l) => !oldS.includes(l.trim())) || (claim(newS) && !claim(oldS))
    }
  }
  if (added) note('ask', 'Approval records and merge or release approvals are written only on explicit human instruction (CLAUDE.md sections 4 and 8).')
  note('ask', `Changing project file "${rel}" needs explicit human approval (CLAUDE.md sections 6, 8 and 11).`)
}

function main() {
  let input
  try {
    input = JSON.parse(readFileSync(0, 'utf8'))
  } catch {
    return note('ask', 'Safety hook could not read its input; confirm this action manually.')
  }
  const tool = String((input && input.tool_name) || '')
  const args = input && typeof input.tool_input === 'object' && input.tool_input ? input.tool_input : {}
  const cwd = typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd()
  let root = process.env.CLAUDE_PROJECT_DIR || cwd
  if (process.platform === 'win32') root = root.replace(/^\/([a-zA-Z])\//, '$1:/')
  root = path.resolve(root)
  if (tool === 'Bash' || tool === 'PowerShell') checkShell(String(args.command || ''))
  else if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) checkFile(args, root, cwd, tool)
}

try {
  main()
} catch {
  note('ask', 'Safety hook error; confirm this action manually.')
}

if (result.d !== 'none') {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: result.d, permissionDecisionReason: result.why },
  }))
}
