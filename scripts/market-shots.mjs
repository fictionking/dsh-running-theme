/**
 * Render the storefront screenshots (`assets/screenshots/*.png`).
 *
 * The plugin market gives a theme entry one large cover: the first image in
 * `screenshots.json`. That image has to be a landscape screenshot — the market
 * drops anything wider than 3.2:1, which is why the 1024×200 README strips
 * cannot double as covers (dsh-market's `previewDimensionScore`).
 *
 * The markup is the real component code from `client.js` (running scene, tool
 * rows, expanded call), mounted through jsdom and wrapped in a plain chat frame
 * so the picture shows the row where a reader will actually meet it. Images are
 * inlined as data URIs, so each page is self-contained and headless Chrome can
 * shoot it without a server.
 *
 * Usage: npm run shots
 *        writes out/market-*.html and assets/screenshots/*.png
 */
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const fixture = JSON.parse(readFileSync(join(root, 'test', 'fixtures', 'tool-blocks.json'), 'utf8'))

/**
 * Boot one isolated copy of `client.js` with a fake theme registry, so both
 * built-in themes can be shot in the same run. Each copy keeps its own module
 * state (`themeState`), which is how the banner knows which scene to paint.
 */
async function boot(active) {
  let definition
  const previousWindow = globalThis.window
  globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
  const registry = {
    rev: 7,
    active,
    themes: {
      'cozy-town': { kind: 'builtin', base: 'themes/cozy-town/', manifest: manifests['cozy-town'] },
      office: { kind: 'builtin', base: 'themes/office/', manifest: manifests.office },
    },
  }
  globalThis.fetch = async () => ({ ok: true, json: async () => registry })
  try {
    await import(pathToFileURL(join(root, 'client.js')).href + `?shots=${active}-${Date.now()}`)
    const bundleRequire = (id) => require(id)
    bundleRequire.asset = (reference) => {
      const relative = reference
        .replace(/^plugins\/(?:@local\/dsh-inline-studio|@fictionking\/dsh-running-theme)\//, '')
        .split('?')[0]
      const mime = relative.endsWith('.png') ? 'image/png' : 'image/webp'
      return `data:${mime};base64,` + readFileSync(join(root, relative)).toString('base64')
    }
    const mod = definition.factory(bundleRequire)
    const registrations = []
    mod.apply({
      effect(fn) { fn() },
      locale: { register() { return () => {} } },
      slots: {
        inject(_key, callback) { callback() },
        register(options, component) { registrations.push({ options, component }) },
      },
    })
    // loadThemes() resolves after apply; give its promise a turn to land.
    await new Promise((resolve) => setTimeout(resolve, 30))
    return {
      Tool: registrations.find((row) => row.options.key === 'tool-call').component,
      Banner: registrations.find((row) => row.options.id === 'dsh-inline-studio-running').component,
    }
  } finally {
    globalThis.window = previousWindow
  }
}

const manifests = Object.fromEntries(['cozy-town', 'office'].map((id) => [
  id,
  JSON.parse(readFileSync(join(root, 'assets', 'themes', id, 'theme.json'), 'utf8')),
]))

const t = (key) => ({
  tool: '工具调用',
  preparing: '准备中',
  running: '执行中',
  done: '已完成',
  failed: '失败',
  params: '参数',
  result: '结果',
  inspect: '查看调用详情',
  openFile: '打开文件',
  noOutput: '暂无输出',
  thinking: '思考过程',
  chars: '字',
  working: '正在深度求索',
  'station.think': '思考',
  'station.shell': '命令',
  'station.read': '文件',
  'station.write': '写入',
  'station.search': '搜索',
  'station.web': '网络',
  'station.agent': '代理',
  'station.plan': '计划',
}[key] || key)

const props = (block) => ({
  node: { data: { root: block } },
  t,
  openFile() {},
  inspectCall() {},
})

const render = (Tool, block) => renderToStaticMarkup(React.createElement(Tool, props(block)))

/** Repo-relative paths in the fixtures point at the pre-rename directory. */
const retarget = (text) => text.replaceAll('/Users/wjn/code/dsh-inline-studio', '/Users/wjn/code/dsh-running-theme')

const bashBlock = JSON.parse(retarget(JSON.stringify({
  ...fixture.bash,
  call: {
    name: 'bash',
    argsRaw: JSON.stringify({ command: 'npm test', description: 'Run the DOM and SSR assertions' }),
  },
  content: [{ type: 'text', text: '> node --test --test-force-exit test/*.test.mjs\n\n✔ theme registry (18)\n✔ request gate (7)\n\n25 tests passed' }],
})))

const readBlock = JSON.parse(retarget(JSON.stringify({
  ...fixture.read,
  call: { name: 'read', argsRaw: JSON.stringify({ file_path: '/Users/wjn/code/dsh-running-theme/README.md' }) },
  content: [{ type: 'text', text: '<path>/Users/wjn/code/dsh-running-theme/README.md</path>\n<type>file</type>\n<content>\n1: # @fictionking/dsh-running-theme\n2: \n3: 把 DSH 对话里的过程显示换成 8 个 NPC。\n</content>' }],
})))

const grepBlock = {
  ...fixture.read,
  callId: 'call_00_greppreview',
  name: 'grep',
  kind: 'tool-result',
  call: { name: 'grep', argsRaw: JSON.stringify({ pattern: 'preview', include: '*.mjs' }) },
  content: [{ type: 'text', text: 'scripts/preview.mjs:14:  writes out/preview.html and out/preview-theme.html\nscripts/market-shots.mjs:9:  the market drops anything wider than 3.2:1' }],
  isError: false,
  subCalls: [],
  time: fixture.read.time + 500,
}

/** Mount one tool row in jsdom, click its chip, and return the expanded markup. */
async function renderExpanded(Tool, block) {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  try {
    const { createRoot } = require('react-dom/client')
    const { act } = React
    const container = dom.window.document.getElementById('app')
    const reactRoot = createRoot(container)
    await act(async () => { reactRoot.render(React.createElement(Tool, props(block))) })
    const chip = container.querySelector('.dsi-chip')
    await act(async () => { chip.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })) })
    const html = container.innerHTML
    await act(async () => { reactRoot.unmount() })
    return html
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
}

/** Render the running row against a fake open turn and return its host markup. */
async function renderBanner(Banner) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    observer: Object.getOwnPropertyDescriptor(globalThis, 'MutationObserver'),
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.MutationObserver = dom.window.MutationObserver
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  try {
    const view = dom.window.document.createElement('div')
    view.setAttribute('data-conversation-content', '')
    const host = dom.window.document.createElement('div')
    host.setAttribute('data-chat-running', '')
    host.innerHTML = '<span>深度求索中，用时 1 分 5 秒</span>'
    view.appendChild(host)

    const node = (callId, name, time, root) => ({
      kind: 'tool-call',
      location: { kind: 'turn', turn: { turn: 3 } },
      data: { root: { callId, name, time, subCalls: [], ...root } },
    })
    const start = (callId, name, time, argsRaw) => node(callId, name, time, { phase: 'start', argsRaw, turn: 3 })
    const done = (callId, name, time, argsRaw) => node(callId, name, time, {
      kind: 'tool-result',
      call: { name, argsRaw },
      content: [{ type: 'text', text: 'ok' }],
      isError: false,
    })
    const snapshot = {
      timeline: { turns: new Map([[3, { turn: 3, status: 'open', start: { time: Date.now() - 65_000 } }]]) },
      nodes: {
        values: () => [
          done('a', 'read', 1, '{"file_path":"README.md"}'),
          done('b', 'grep', 2, '{"pattern":"scene"}'),
          start('c', 'bash', 3, '{"command":"npm run preview"}'),
        ],
      },
    }

    const { createRoot } = require('react-dom/client')
    const { act } = React
    const container = dom.window.document.createElement('div')
    view.appendChild(container)
    dom.window.document.body.appendChild(view)
    const reactRoot = createRoot(container)
    await act(async () => {
      reactRoot.render(React.createElement(Banner, { useChat: (selector) => selector(snapshot), t }))
    })
    const html = host.outerHTML
    await act(async () => { reactRoot.unmount() })
    return html
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', { value: previous.navigator, configurable: true, writable: true })
    if (previous.observer === undefined) delete globalThis.MutationObserver
    else Object.defineProperty(globalThis, 'MutationObserver', previous.observer)
  }
}

const cozy = await boot('cozy-town')
const bash = render(cozy.Tool, bashBlock)
const read = render(cozy.Tool, readBlock)
const grep = render(cozy.Tool, grepBlock)
const expanded = await renderExpanded(cozy.Tool, bashBlock)
const bannerCozy = await renderBanner(cozy.Banner)

const office = await boot('office')
const bannerOffice = await renderBanner(office.Banner)

const frame = (title, conversation, { width = 1520, height = null } = {}) => `<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>${title}</title><style>
  * { box-sizing: border-box; }
  html, body { margin: 0; }
  body {
    width: 1600px; height: 1000px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;
    color: #1f2328; background: #e9ebf0;
    background-image: radial-gradient(1200px 600px at 50% -10%, #f7f4ee 0%, #e9ebf0 70%);
    display: flex; align-items: center; justify-content: center;
  }
  .window {
    width: ${width}px; height: ${height === null ? 'auto' : height + 'px'}; background: #fff; border-radius: 20px;
    box-shadow: 0 30px 80px rgba(23, 28, 41, .14), 0 2px 6px rgba(23, 28, 41, .06);
    display: flex; flex-direction: column; overflow: hidden;
  }
  .bar { height: 46px; flex: none; display: flex; align-items: center; gap: 7px; padding: 0 18px; border-bottom: 1px solid #edeff3; }
  .dot { width: 11px; height: 11px; border-radius: 50%; background: #e4e7ec; }
  .bar .title { margin-left: auto; color: #9aa1ad; font-size: 12.5px; letter-spacing: .01em; }
  .bar .right { margin-left: auto; color: #b3b9c4; font-size: 12.5px; }
  .chat { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 16px; padding: 30px 46px 0; }
  .bubble {
    align-self: flex-end; max-width: 560px; background: #eef2fb; border-radius: 16px 16px 5px 16px;
    padding: 11px 16px; font-size: 15.5px; line-height: 25px;
  }
  .say { font-size: 15.5px; line-height: 26px; color: #1f2328; }
  .say .muted { color: #6b7280; }
  .tools { display: flex; flex-direction: column; gap: 4px; margin-top: 2px; }
  .tools .dsi-toolbar, .tools .dsi-call, .tools .dsi-row { margin: 0; }
  .scene { margin-top: auto; padding: 6px 0 10px; }
  .scene > [data-chat-running] { border-radius: 14px; overflow: hidden; }
  .composer {
    flex: none; margin: 0 46px 26px; height: 58px; border: 1px solid #e3e6ec; border-radius: 15px;
    display: flex; align-items: center; justify-content: space-between; padding: 0 12px 0 20px;
    color: #a3aab6; font-size: 14.5px; background: #fff;
  }
  .composer .send { width: 34px; height: 34px; border-radius: 10px; background: #f1f3f7; color: #98a0ad; display: grid; place-items: center; font-size: 16px; }
  .expanded { font-size: 15px; }
</style></head><body>
<div class="window">
  <div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="title">DeepSeek Harness</span></div>
  <div class="chat">
    ${conversation}
  </div>
  <div class="composer"><span>给 DeepSeek Harness 发消息…</span><span class="send">↑</span></div>
</div>
</body></html>`

const scenePage = frame('running scene', `
    <div class="bubble">给主题编辑加上每个角色的缩放和左右反转吧。</div>
    <div class="say">加了。空闲和干活两张图能分别调，保存后立即生效。<span class="muted">放大时只改渲染，不裁图。</span></div>
    <div class="bubble">那把两套主题的演示重新录一遍。</div>
    <div class="say">先跑测试，确认主题素材没被改坏。</div>
    <div class="tools">${read}${grep}${bash}</div>
    <div class="scene">${bannerCozy}</div>`)

const officePage = frame('office theme', `
    <div class="bubble">另一套办公室主题也是内置的？换过去头像会跟着变吗？</div>
    <div class="say">内置的。主题页点「使用」，场景、站位和工具行头像一起换。</div>
    <div class="bubble">那两套都截一张放进市场吧。</div>
    <div class="say">截图脚本会分别渲染两套主题。</div>
    <div class="tools">${read}${grep}${bash}</div>
    <div class="scene">${bannerOffice}</div>`)

const toolsPage = frame('tool rows', `
    <div class="bubble">跑一遍测试，把失败的那几条贴给我。</div>
    <div class="say"><span class="muted">测试已经过了，25 项全绿。</span></div>
    <div class="tools expanded">${expanded}${read}${grep}</div>`)

const outDir = join(root, 'out')
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'market-scene.html'), scenePage)
writeFileSync(join(outDir, 'market-office.html'), officePage)
writeFileSync(join(outDir, 'market-tools.html'), toolsPage)

const chrome = process.env.CHROME
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/usr/bin/google-chrome', '/usr/bin/chromium'].find((candidate) => existsSync(candidate))
if (!chrome) {
  console.log('no Chrome found; wrote out/market-*.html')
  process.exit(0)
}

const shotsDir = join(root, 'assets', 'screenshots')
mkdirSync(shotsDir, { recursive: true })
const shots = [
  ['market-scene.html', 'running-scene.png'],
  ['market-office.html', 'running-scene-office.png'],
  ['market-tools.html', 'tool-rows.png'],
]
for (const [page, file] of shots) {
  const target = join(shotsDir, file)
  const run = spawnSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--run-all-compositor-stages-before-draw',
    '--window-size=1600,1000', '--virtual-time-budget=8000',
    `--screenshot=${target}`, pathToFileURL(join(outDir, page)).href,
  ], { stdio: 'inherit' })
  if (run.status !== 0) {
    console.error(`Chrome exited ${run.status} while shooting ${file}`)
    process.exit(run.status || 1)
  }
  console.log(`wrote assets/screenshots/${file}`)
}
