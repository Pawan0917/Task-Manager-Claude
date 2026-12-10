// Browser verification for the Task Manager app (evidence behind verification-report.md).
//
// Drives headless Chrome or Edge over the DevTools protocol against the production build
// (preview) or the Vite dev server (dev) and checks: WCAG contrast, keyboard-only use,
// zoom and text-size reflow, dialog behaviour, the acceptance-criteria flows, persistence,
// 500-task timing, and console and network hygiene.
//
// Usage:  npm run build && npm run verify:browser -- [chrome|edge] [preview|dev]
// Needs:  Node 22+ (global WebSocket and fetch) and Chrome or Edge installed.
//         Set CHROME_PATH or EDGE_PATH if the browser is not in a default location.
// Output: screenshots and results.json under <tmp>/task-manager-verify/<browser>-<mode>/
// Exit:   1 if any check fails. In dev mode the 500-task timing check is informational,
//         because React's development build is slower than the shipped build.
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , browserName = 'chrome', mode = 'preview'] = process.argv
const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const CANDIDATES = {
  chrome: [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ],
  edge: [
    process.env.EDGE_PATH,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/microsoft-edge',
  ],
}
const PORTS = { chrome: 9222, edge: 9223 }

if (!CANDIDATES[browserName] || !['preview', 'dev'].includes(mode)) {
  console.error('Usage: npm run verify:browser -- [chrome|edge] [preview|dev]')
  process.exit(2)
}
const exe = CANDIDATES[browserName].find((p) => p && existsSync(p))
if (!exe) {
  console.error(`Could not find ${browserName}. Set ${browserName.toUpperCase()}_PATH to its executable.`)
  process.exit(2)
}
if (mode === 'preview' && !existsSync(path.join(PROJECT, 'dist', 'index.html'))) {
  console.error('No dist/ folder found. Run `npm run build` first.')
  process.exit(2)
}

const B = { exe, port: PORTS[browserName] }
const APP_PORT = mode === 'dev' ? 5173 : 4173
const APP_URL = `http://localhost:${APP_PORT}/`
const outDir = path.join(tmpdir(), 'task-manager-verify', `${browserName}-${mode}`)
mkdirSync(outDir, { recursive: true })
const profile = mkdtempSync(path.join(tmpdir(), 'task-manager-verify-profile-'))
const STORE = 'taskManager.tasks.v1'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const check = (group, name, ok, detail = '', { informational = false } = {}) => {
  results.push({ group, name, ok, detail, informational })
  const label = ok ? 'PASS' : informational ? 'INFO' : 'FAIL'
  console.log(`${label}  [${group}] ${name}${detail ? '  -> ' + detail : ''}`)
}

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', mode === 'dev' ? 'dev' : 'preview', '--port', String(APP_PORT), '--strictPort'],
  { cwd: PROJECT, stdio: 'ignore' },
)
const browser = spawn(
  B.exe,
  ['--headless=new', `--remote-debugging-port=${B.port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
  { stdio: 'ignore' },
)
const killTree = (p) => {
  try {
    if (process.platform === 'win32') execSync(`taskkill /PID ${p.pid} /T /F`, { stdio: 'ignore' })
    else p.kill('SIGKILL')
  } catch {
    /* already gone */
  }
}
const killAll = () => [browser, server].forEach(killTree)
async function waitFor(fn, ms = 15000) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    try {
      const v = await fn()
      if (v) return v
    } catch {
      /* retry */
    }
    await sleep(150)
  }
  throw new Error('timeout')
}

// ---------- functions evaluated inside the page ----------
function scanContrast(rootSel) {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (!m) return null
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number)
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }
  }
  const lin = (v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
  const ratio = (a, b) => {
    const x = lum(a)
    const y = lum(b)
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
  }
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor)
      if (c && c.a > 0) return c
    }
    return { r: 255, g: 255, b: 255, a: 1 }
  }
  const root = document.querySelector(rootSel)
  const out = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const n = walker.currentNode
    if (!n.textContent.trim()) continue
    const el = n.parentElement
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('.visually-hidden')) continue
    const fg = parse(cs.color)
    const bg = bgOf(el)
    const size = parseFloat(cs.fontSize)
    const weight = parseInt(cs.fontWeight, 10)
    const large = size >= 24 || (size >= 18.66 && weight >= 700)
    const r = Math.round(ratio(fg, bg) * 100) / 100
    out.push({ text: n.textContent.trim().slice(0, 28), fg: cs.color, bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`, ratio: r, need: large ? 3 : 4.5 })
  }
  return out
}

function scanUi(items) {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/)
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number)
    return { r: p[0], g: p[1], b: p[2] }
  }
  const lin = (v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const m = getComputedStyle(e).backgroundColor.match(/rgba?\(([^)]+)\)/)
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number)
      if (p.length < 4 || p[3] > 0) return { r: p[0], g: p[1], b: p[2] }
    }
    return { r: 255, g: 255, b: 255 }
  }
  return items.map(({ sel, prop, label }) => {
    const el = document.querySelector(sel)
    if (!el) return { label, missing: true }
    const cs = getComputedStyle(el)
    const colorStr = prop === 'border' ? cs.borderTopColor : prop === 'outline' ? cs.outlineColor : cs.backgroundColor
    const against = el.parentElement ? bgOf(el.parentElement) : { r: 255, g: 255, b: 255 }
    return { label, ratio: Math.round(ratio(parse(colorStr), against) * 100) / 100, color: colorStr }
  })
}

function scanLayout() {
  const clipped = [...document.querySelectorAll('button, label, input')]
    .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.tagName !== 'INPUT')
    .map((e) => (e.textContent || '').trim().slice(0, 20))
  const small = [...document.querySelectorAll('button, .task-item__toggle, .task-form__input')]
    .map((e) => {
      const r = e.getBoundingClientRect()
      return { c: e.className, t: (e.textContent || '').slice(0, 14), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }
    })
    .filter((x) => x.w < 43.9 || x.h < 43.9)
  return {
    inner: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    clipped,
    small,
  }
}

const FOCUS_INFO = `(() => {
  const e = document.activeElement
  const cs = getComputedStyle(e)
  return {
    name: e.getAttribute('aria-label') || e.labels?.[0]?.textContent?.trim() || (e.textContent || '').trim() || e.id || e.tagName,
    type: e.type || e.tagName.toLowerCase(),
    focusVisible: e.matches(':focus-visible'),
    outline: cs.outlineStyle + ' ' + cs.outlineWidth,
  }
})()`

try {
  await waitFor(async () => (await fetch(`http://127.0.0.1:${B.port}/json/version`)).ok)
  await waitFor(async () => (await fetch(APP_URL)).ok)
  const version = (await (await fetch(`http://127.0.0.1:${B.port}/json/version`)).json()).Browser
  console.log(`Browser: ${version}   Mode: ${mode}   App: ${APP_URL}`)

  const targets = await (await fetch(`http://127.0.0.1:${B.port}/json`)).json()
  const pages = targets.filter((t) => t.type === 'page')
  const page = pages.find((t) => t.url === 'about:blank') ?? pages[0]
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let nextId = 0
  const pending = new Map()
  const events = { console: [], exceptions: [], logs: [], requests: [] }
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id)
      pending.delete(m.id)
      if (m.error) rej(new Error(JSON.stringify(m.error)))
      else res(m.result)
    } else if (m.method === 'Runtime.consoleAPICalled') {
      events.console.push({ type: m.params.type, text: m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200) })
    } else if (m.method === 'Runtime.exceptionThrown') {
      events.exceptions.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description ?? '').slice(0, 200))
    } else if (m.method === 'Log.entryAdded') {
      events.logs.push({ level: m.params.entry.level, text: m.params.entry.text.slice(0, 200), url: m.params.entry.url })
    } else if (m.method === 'Network.requestWillBeSent') {
      events.requests.push(m.params.request.url)
    }
  })
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++nextId
      pending.set(id, { res, rej })
      ws.send(JSON.stringify({ id, method, params }))
    })
  const js = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400))
    return r.result.value
  }
  const call = (fn, ...args) => js(`(${fn})(${args.map((a) => JSON.stringify(a)).join(',')})`)
  const goto = async () => {
    await send('Page.navigate', { url: APP_URL })
    await waitFor(() => js('document.readyState==="complete" && !!document.querySelector("main")'))
  }
  const shot = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(path.join(outDir, name), Buffer.from(data, 'base64'))
  }
  const rectOf = (sel) =>
    js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()`)
  const mouse = async (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  const click = async (sel) => {
    await js(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center'})`)
    await sleep(60)
    const r = await rectOf(sel)
    const x = r.x + r.w / 2
    const y = r.y + r.h / 2
    await mouse('mousePressed', x, y)
    await mouse('mouseReleased', x, y)
    await sleep(120)
  }
  const hover = async (sel) => {
    await js(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center'})`)
    await sleep(60)
    const r = await rectOf(sel)
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x + r.w / 2, y: r.y + r.h / 2 })
    await sleep(120)
  }
  const key = async (k, code, vk, extra = {}) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, ...extra })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk })
    await sleep(100)
  }
  const tab = async (n = 1, shift = false) => {
    for (let i = 0; i < n; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 })
      await sleep(80)
    }
  }
  const enter = () => key('Enter', 'Enter', 13, { text: '\r' })
  const space = () => key(' ', 'Space', 32, { text: ' ' })
  const escape = () => key('Escape', 'Escape', 27)
  const typeText = async (t) => {
    await send('Input.insertText', { text: t })
    await sleep(60)
  }
  const focus = () => js(FOCUS_INFO)
  const items = () => js('document.querySelectorAll(".task-item").length')
  const titles = () => js('[...document.querySelectorAll(".task-item__title")].map(e=>e.textContent)')
  const dialogOpen = () => js('document.querySelector("dialog").open')
  const seedStore = (arr) => js(`localStorage.setItem(${JSON.stringify(STORE)}, ${JSON.stringify(JSON.stringify(arr))})`)
  const viewport = (width, height, dsf = 1) =>
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dsf, mobile: false })

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Log.enable')
  await send('Network.enable')
  await goto()

  const now = Date.now()
  const seed = [
    { id: '1', title: 'Buy milk', completed: false, createdAt: now - 5000 },
    { id: '2', title: 'Pay electricity bill', completed: true, createdAt: now - 4000 },
    { id: '3', title: 'Averyveryveryverylongtitlewithoutanyspacesthatshouldwrapinsteadofoverflowingthelayoutonsmallscreens1234567890', completed: false, createdAt: now - 3000 },
    { id: '4', title: 'Call the dentist and schedule a check-up for next month', completed: false, createdAt: now - 2000 },
  ]
  await viewport(1280, 900)
  await seedStore(seed)
  await goto()

  // ===== 1. CONTRAST =====
  const G1 = 'contrast'
  const textScan = async (label, root) => {
    const rows = await call(scanContrast, root)
    const fails = rows.filter((r) => r.ratio < r.need)
    check(G1, `${label}: all ${rows.length} text runs meet WCAG AA`, fails.length === 0, fails.length ? JSON.stringify(fails) : `lowest ratio ${Math.min(...rows.map((r) => r.ratio))}`)
    return rows
  }
  const defaultRows = await textScan('default list (All filter, completed task present)', 'main')
  await shot('contrast-default.png')
  const completedRow = defaultRows.find((r) => r.text.startsWith('Pay electricity'))
  check(G1, 'completed task title contrast', completedRow && completedRow.ratio >= 4.5, completedRow ? `${completedRow.ratio}:1` : 'missing')

  await click('.task-form__button')
  await textScan('validation error visible', 'main')
  await shot('contrast-error.png')
  await click('[aria-label="Delete task: Buy milk"]')
  await textScan('delete dialog open', 'dialog')
  await shot('contrast-dialog.png')
  await escape()

  for (const [label, sel] of [
    ['Delete button hover', '.task-item__delete'],
    ['Add button hover', '.task-form__button'],
    ['unselected filter hover', '.filter-bar__button:nth-child(2)'],
    ['selected filter hover', '.filter-bar__button:nth-child(1)'],
  ]) {
    await hover(sel)
    const r = await js(`(${function (s) {
      const e = document.querySelector(s)
      const cs = getComputedStyle(e)
      return { fg: cs.color, bg: cs.backgroundColor }
    }})(${JSON.stringify(sel)})`)
    const rr = await call(function (fg, bg) {
      const p = (c) => c.match(/[\d.]+/g).map(Number)
      const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
      const L = (a) => 0.2126 * lin(a[0]) + 0.7152 * lin(a[1]) + 0.0722 * lin(a[2])
      const a = L(p(fg))
      const b = L(p(bg))
      return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100
    }, r.fg, r.bg)
    check(G1, `${label}: text contrast`, rr >= 4.5, `${rr}:1 (${r.fg} on ${r.bg})`)
  }
  await hover('h1')

  const ui = await call(scanUi, [
    { sel: '.task-form__input', prop: 'border', label: 'text input border vs surface (needs 3:1)' },
    { sel: '.filter-bar__button:nth-child(2)', prop: 'border', label: 'unselected filter border vs surface (3:1)' },
    { sel: '.filter-bar__button:nth-child(1)', prop: 'bg', label: 'selected filter fill vs surface (3:1)' },
    { sel: '.task-form__button', prop: 'bg', label: 'Add button fill vs surface (3:1)' },
    { sel: '.task-item__delete', prop: 'border', label: 'Delete button border vs surface (3:1)' },
  ])
  for (const u of ui) check(G1, u.label, !u.missing && u.ratio >= 3, u.missing ? 'missing' : `${u.ratio}:1`)
  const focusColor = await js(`getComputedStyle(document.documentElement).getPropertyValue('--color-focus').trim()`)
  const surface = await js(`getComputedStyle(document.documentElement).getPropertyValue('--color-surface').trim()`)
  const hexToRgb = (h) => { const x = h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h; return [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)) }
  const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
  const L = (a) => 0.2126 * lin(a[0]) + 0.7152 * lin(a[1]) + 0.0722 * lin(a[2])
  const cr = (h1, h2) => {
    const a = L(hexToRgb(h1))
    const b = L(hexToRgb(h2))
    return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100
  }
  const focusRatio = cr(focusColor, surface)
  check(G1, 'focus ring colour vs surface (needs 3:1)', focusRatio >= 3, `${focusRatio}:1 (${focusColor} on ${surface})`)
  // Token table for the report
  const tokens = await js(`(()=>{const cs=getComputedStyle(document.documentElement);return Object.fromEntries(['--color-bg','--color-surface','--color-text','--color-text-muted','--color-text-completed','--color-border-control','--color-border-subtle','--color-primary','--color-primary-hover','--color-on-primary','--color-danger','--color-danger-hover','--color-danger-tint','--color-on-danger','--color-focus'].map(k=>[k,cs.getPropertyValue(k).trim()]))})()`)
  const t = tokens
  const pairs = [
    ['text on surface', t['--color-text'], t['--color-surface'], 4.5],
    ['text on page bg', t['--color-text'], t['--color-bg'], 4.5],
    ['muted text on surface', t['--color-text-muted'], t['--color-surface'], 4.5],
    ['completed text on surface', t['--color-text-completed'], t['--color-surface'], 4.5],
    ['control border on surface', t['--color-border-control'], t['--color-surface'], 3],
    ['on-primary on primary', t['--color-on-primary'], t['--color-primary'], 4.5],
    ['on-primary on primary-hover', t['--color-on-primary'], t['--color-primary-hover'], 4.5],
    ['on-danger on danger', t['--color-on-danger'], t['--color-danger'], 4.5],
    ['on-danger on danger-hover', t['--color-on-danger'], t['--color-danger-hover'], 4.5],
    ['danger text on surface', t['--color-danger'], t['--color-surface'], 4.5],
    ['danger-hover text on danger tint', t['--color-danger-hover'], t['--color-danger-tint'], 4.5],
    ['text on page bg (filter hover)', t['--color-text'], t['--color-bg'], 4.5],
    ['primary vs surface (fill boundary)', t['--color-primary'], t['--color-surface'], 3],
    ['focus ring vs surface', t['--color-focus'], t['--color-surface'], 3],
  ].map(([n, a, b, need]) => ({ pair: n, fg: a, bg: b, ratio: cr(a, b), need }))
  for (const p of pairs) check(G1, `token pair: ${p.pair}`, p.ratio >= p.need, `${p.ratio}:1 (need ${p.need}) ${p.fg} on ${p.bg}`)

  // ===== 2. KEYBOARD =====
  const G2 = 'keyboard'
  await viewport(1280, 900)
  await seedStore(seed)
  await goto()
  await js('document.body.focus(); document.activeElement.blur()')
  const stops = []
  for (let i = 0; i < 13; i++) {
    await tab()
    stops.push(await focus())
  }
  const names = stops.map((s) => s.name)
  check(G2, 'Tab order follows visual order (input, Add, filters, then checkbox/Delete per task)',
    names[0] === 'New task' && names[1] === 'Add' && names[2] === 'All' && names[3] === 'Active' && names[4] === 'Completed' &&
      names[5].startsWith('Call the dentist') && names[6] === 'Delete task: Call the dentist and schedule a check-up for next month' &&
      names[7].startsWith('Averyvery') && names[8].startsWith('Delete task: Averyvery') && names[9].startsWith('Pay electricity') &&
      names[10] === 'Delete task: Pay electricity bill' && names[11] === 'Buy milk' && names[12] === 'Delete task: Buy milk',
    JSON.stringify(names.map((n) => n.slice(0, 22))))
  check(G2, 'every one of the 13 focus stops shows a visible focus indicator (:focus-visible, solid 3px outline)',
    stops.every((s) => s.focusVisible && s.outline === 'solid 3px'), JSON.stringify(stops.filter((s) => !(s.focusVisible && s.outline === 'solid 3px'))))
  await tab(1, true)
  check(G2, 'Shift+Tab moves backwards', (await focus()).name === 'Buy milk', (await focus()).name)

  // functional keyboard-only flow
  await goto()
  await tab() // input
  await typeText('Keyboard only task')
  await enter()
  check(G2, 'type + Enter adds a task at the top and keeps focus in the input', (await titles())[0] === 'Keyboard only task' && (await focus()).name === 'New task', JSON.stringify((await titles()).slice(0, 2)))
  await enter()
  check(G2, 'Enter on empty input shows error and keeps focus in the input', (await js('document.querySelector("[role=alert]").textContent')).length > 0 && (await focus()).name === 'New task')
  await tab(3) // Add, All, Active
  await space()
  check(G2, 'Space on Active filter selects it (aria-pressed) and hides completed tasks',
    (await js('document.querySelector(".filter-bar__button:nth-child(2)").getAttribute("aria-pressed")')) === 'true' && !(await titles()).includes('Pay electricity bill'))
  await tab() // Completed
  await enter()
  check(G2, 'Enter on Completed filter shows only completed tasks', JSON.stringify(await titles()) === JSON.stringify(['Pay electricity bill']), JSON.stringify(await titles()))
  await tab() // checkbox of Pay
  await space()
  const f1 = await focus()
  check(G2, 'Space toggles a task; when it leaves the filtered view focus moves to the Completed filter button', f1.name === 'Completed' && (await items()) === 0, JSON.stringify(f1))
  await tab(2, true) // Active, All
  await enter()
  await tab(3) // Active, Completed, first checkbox
  await tab() // first Delete
  const delName = (await focus()).name
  await enter()
  const dlg = await js('({open: document.querySelector("dialog").open, focus: document.activeElement.textContent.trim()})')
  check(G2, 'Enter on Delete opens the dialog with focus on Cancel', dlg.open && dlg.focus === 'Cancel', JSON.stringify({ delName, ...dlg }))
  await tab()
  const f2 = await focus()
  check(G2, 'Tab moves from Cancel to the destructive Delete button', f2.name === 'Delete', f2.name)
  const before = await items()
  await enter()
  const after = await items()
  const f3 = await focus()
  check(G2, 'Enter on dialog Delete removes the task and moves focus to the next task Delete button', after === before - 1 && f3.name.startsWith('Delete task:') && !(await dialogOpen()), `before=${before} after=${after} focus=${f3.name.slice(0, 30)}`)
  const openerName = (await focus()).name
  const itemsBefore = await items()
  await enter()
  const reopened = await dialogOpen()
  await escape()
  check(G2, 'Escape closes the dialog without deleting and returns focus to the opener',
    reopened && !(await dialogOpen()) && (await items()) === itemsBefore && (await focus()).name === openerName, openerName.slice(0, 40))

  // ===== 3. ZOOM / REFLOW / TEXT SCALING =====
  const G3 = 'zoom'
  const zoomCases = [
    { label: '200% browser zoom (1280px window)', w: 640, h: 450, dsf: 2, font: 100 },
    { label: '400% browser zoom (1280px window, reflow at 320 CSS px)', w: 320, h: 225, dsf: 4, font: 100 },
    { label: '200% text size at 320px width', w: 320, h: 800, dsf: 1, font: 200 },
    { label: '200% text size at 768px width', w: 768, h: 1000, dsf: 1, font: 200 },
  ]
  for (const z of zoomCases) {
    await viewport(z.w, z.h, z.dsf)
    await seedStore(seed)
    await goto()
    await js(`document.documentElement.style.fontSize='${z.font}%'`)
    await sleep(150)
    const lay = await call(scanLayout)
    check(G3, `${z.label}: no horizontal scroll`, lay.scroll <= lay.inner, `scroll=${lay.scroll} inner=${lay.inner}`)
    check(G3, `${z.label}: no control text overflows`, lay.clipped.length === 0, JSON.stringify(lay.clipped))
    check(G3, `${z.label}: controls keep >= 44px targets`, lay.small.length === 0, JSON.stringify(lay.small))
    await shot(`zoom-${z.label.replace(/[^a-z0-9]+/gi, '_').slice(0, 30)}.png`)
    await click('[aria-label="Delete task: Buy milk"]')
    const d = await js(`(()=>{const e=document.querySelector('dialog');const r=e.getBoundingClientRect();return {open:e.open,l:r.left,t:r.top,r:r.right,b:r.bottom,w:innerWidth,h:innerHeight,scrolls:e.scrollHeight>e.clientHeight}})()`)
    check(G3, `${z.label}: dialog fits viewport (scrolls inside if needed)`, d.open && d.l >= 0 && d.t >= 0 && d.r <= d.w + 0.5 && d.b <= d.h + 0.5, JSON.stringify(d))
    await shot(`zoom-dialog-${z.label.replace(/[^a-z0-9]+/gi, '_').slice(0, 24)}.png`)
    await escape()
  }

  // ===== 4. FUNCTIONAL FLOWS IN A REAL BROWSER (acceptance criteria) =====
  const G4 = 'functional'
  await viewport(1280, 900)
  await js('localStorage.clear()')
  await goto()
  await click('#new-task-input')
  await typeText('First')
  await enter()
  await typeText('Second')
  await enter()
  await typeText('Third')
  await enter()
  check(G4, 'AC-1/AC-8: tasks added and listed newest first', JSON.stringify(await titles()) === JSON.stringify(['Third', 'Second', 'First']), JSON.stringify(await titles()))
  const errText = async () => js('document.querySelector("[role=alert]").textContent')
  await typeText('   ')
  await enter()
  check(G4, 'AC-2: whitespace-only rejected with message', (await errText()) === 'Task title cannot be empty.' && (await items()) === 3, await errText())
  await js(`document.querySelector('.task-form__input').select()`)
  await typeText('a'.repeat(101))
  await enter()
  check(G4, 'AC-3: 101 characters rejected', (await errText()).includes('100 characters') && (await items()) === 3, await errText())
  await js(`document.querySelector('.task-form__input').select()`)
  await typeText('  fIrSt  ')
  await enter()
  check(G4, 'AC-3: duplicate (case/space-insensitive) rejected', (await errText()).includes('already exists') && (await items()) === 3, await errText())
  await js(`document.querySelector('.task-form__input').select()`)
  await typeText('a'.repeat(100))
  await enter()
  check(G4, 'exactly 100 characters accepted', (await items()) === 4 && (await errText()) === '')
  await click('.task-item:nth-child(3) .task-item__checkbox')
  check(G4, 'AC-4: click toggles completion; line-through applied', await js('getComputedStyle(document.querySelector(".task-item--completed .task-item__title")).textDecorationLine') === 'line-through')
  await click('.filter-bar__button:nth-child(2)')
  const activeTitles = await titles()
  await click('.filter-bar__button:nth-child(3)')
  const completedTitles = await titles()
  check(G4, 'AC-7: Active and Completed filters show the right tasks', activeTitles.length === 3 && completedTitles.length === 1, `active=${activeTitles.length} completed=${completedTitles.length}`)
  await click('.filter-bar__button:nth-child(1)')
  await click('[aria-label="Delete task: Third"]')
  await click('.confirm-dialog__confirm')
  check(G4, 'AC-5: Delete then Confirm removes the task', !(await titles()).includes('Third'), JSON.stringify((await titles()).map((x) => x.slice(0, 10))))
  await click('[aria-label="Delete task: Second"]')
  await click('.confirm-dialog__cancel')
  check(G4, 'AC-6: Delete then Cancel keeps the task', (await titles()).includes('Second'))
  await goto()
  check(G4, 'AC-11: tasks persist across reload (with completion state)', (await items()) === 3 && (await js('document.querySelectorAll(".task-item--completed").length')) === 1)
  await js(`localStorage.setItem(${JSON.stringify(STORE)}, '{bad json')`)
  await goto()
  check(G4, 'AC-11: corrupt storage -> empty list, no crash', (await js('document.querySelector(".task-list__empty")?.textContent')) === 'No tasks yet.')
  await js(`localStorage.setItem(${JSON.stringify(STORE)}, JSON.stringify([{id:'x',title:'<img src=x onerror=alert(1)>',completed:false,createdAt:1}]))`)
  await goto()
  check(G4, 'script-like title rendered as text; no <img> created', (await js('document.querySelectorAll("main img").length')) === 0 && (await titles())[0] === '<img src=x onerror=alert(1)>')

  // ===== 5. PERFORMANCE =====
  const G5 = 'performance'
  const big = Array.from({ length: 500 }, (_, i) => ({ id: `t${i}`, title: `Task number ${i}`, completed: i % 2 === 0, createdAt: now + i }))
  await seedStore(big)
  await goto()
  const nav = await js('(()=>{const n=performance.getEntriesByType("navigation")[0];return {domContentLoaded:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd)}})()')
  check(G5, `page load with 500 stored tasks under 2000 ms (localhost, ${mode} server)`, nav.load < 2000, JSON.stringify(nav))
  const perf = await js(`(async()=>{
    const out={}
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const time=async(fn)=>{const t=performance.now();fn();await raf();return Math.round(performance.now()-t)}
    out.toggle=await time(()=>document.querySelector('.task-item__checkbox').click())
    out.filterActive=await time(()=>document.querySelectorAll('.filter-bar__button')[1].click())
    out.filterAll=await time(()=>document.querySelectorAll('.filter-bar__button')[0].click())
    const input=document.querySelector('.task-form__input')
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set
    set.call(input,'Brand new task'); input.dispatchEvent(new Event('input',{bubbles:true}))
    out.add=await time(()=>document.querySelector('.task-form__button').click())
    out.items=document.querySelectorAll('.task-item').length
    return out
  })()`)
  check(G5, '500 tasks: toggle, filter and add each render within 100 ms (two animation frames)', perf.toggle < 100 && perf.filterActive < 100 && perf.filterAll < 100 && perf.add < 100, JSON.stringify(perf), { informational: mode === 'dev' })

  // ===== 6. NETWORK & CONSOLE =====
  const G6 = 'runtime'
  const origin = new URL(APP_URL).origin
  // Only web traffic counts. Browser-internal URLs (edge://, chrome://, devtools://) are not the app's.
  const external = events.requests.filter((u) => /^(https?|wss?):/.test(u) && !u.startsWith(origin))
  check(G6, 'no network requests leave the app origin', external.length === 0, `${events.requests.length} requests, external: ${JSON.stringify(external)}`)
  const bad = [
    ...events.console.filter((c) => c.type === 'error' || c.type === 'warning').map((c) => `${c.type}: ${c.text}`),
    ...events.exceptions,
    ...events.logs.filter((l) => l.level === 'error' || l.level === 'warning').map((l) => `${l.level}: ${l.text} ${l.url ?? ''}`),
  ]
  check(G6, `no console errors/warnings or uncaught exceptions during the whole session (${mode} mode)`, bad.length === 0, JSON.stringify(bad.slice(0, 5)))

  ws.close()
} catch (e) {
  console.log('SCRIPT ERROR', e.stack ?? e.message)
  results.push({ group: 'script', name: 'script ran to completion', ok: false, detail: e.message })
} finally {
  killAll()
  writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(results, null, 2))
  const passed = results.filter((r) => r.ok).length
  const failed = results.filter((r) => !r.ok && !r.informational).length
  const info = results.filter((r) => !r.ok && r.informational).length
  console.log(
    `\n${browserName}/${mode}: ${passed}/${results.length} checks passed, ${failed} failed` +
      `${info ? `, ${info} informational` : ''}. Output: ${outDir}`,
  )
  process.exit(failed === 0 ? 0 : 1)
}
