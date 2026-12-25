/**
 * Build static, self-contained previews of the two chat surfaces.
 *
 * The markup comes from the real component code (client.js) rendered through
 * react-dom, using blocks captured from a real session, so a preview
 * screenshot can be compared against what the plugin paints in the GUI
 * without booting the app.
 *
 * Usage: npm run preview
 *        writes out/preview.html, out/preview-expanded.html and out/preview-theme.html
 */
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { JSDOM } from 'jsdom'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const fixture = JSON.parse(readFileSync(join(root, 'test', 'fixtures', 'tool-blocks.json'), 'utf8'))

let definition
globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
await import(pathToFileURL(join(root, 'client.js')).href + `?preview=${Date.now()}`)
// Resolve package assets to data URIs so the preview renders the real NPCs
// without a DSH asset server.
const bundleRequire = (id) => require(id)
bundleRequire.asset = (reference) => {
  const relative = reference.replace(/^plugins\/(?:@local\/dsh-inline-studio|@fictionking\/dsh-running-theme)\//, '').split('?')[0]
  return 'data:image/webp;base64,' + readFileSync(join(root, relative)).toString('base64')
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

const Tool = registrations.find((row) => row.options.key === 'tool-call').component
const Reason = registrations.find((row) => row.options.name === 'conversation.chat.reasoning.body').component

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
  theme: '主题',
  themeCurrent: '当前主题',
  themeChange: '更换主题',
  themeNew: '新建主题',
  themeBack: '返回',
  themeSave: '保存并启用',
  themeName: '名称',
  themeDesc: '介绍',
  themeBackground: '背景图',
  themeIdle: '空闲',
  themeWork: '干活',
  themeHead: '头像',
  themePositions: '人物位置',
  themeDrag: '拖动人物调整站位',
  themeLocal: '本地主题',
  themeUsing: '使用中',
  themeSaving: '保存中…',
  themeEdit: '编辑',
  themeCopyEdit: '复制并编辑',
  themePreparing: '准备中…',
  themePick: '选择主题',
  themeDemo: '演示',
  themeStop: '停止',
  themeUse: '使用',
  themeClose: '关闭',
  themeDescEmpty: '暂无介绍',
}[key] || key)

const prepared = {
  phase: 'preparing',
  callId: 'call_preparing',
  name: 'web_search',
  args: null,
  turn: 1,
  step: 1,
  time: 100,
  subCalls: [],
}
const failed = {
  ...fixture.read,
  callId: 'call_failed',
  isError: true,
  error: { name: 'SearchError', code: 'SEARCH_FAILED' },
  content: [{ type: 'text', text: 'Error: grep search failed (exit 2)' }],
}
const nested = {
  ...fixture.bash,
  callId: 'call_root',
  subCalls: [{ ...fixture.read, callId: 'call_child' }],
}

const props = (block) => ({
  node: { data: { root: block } },
  t,
  openFile() {},
  inspectCall() {},
})

const render = (block) => renderToStaticMarkup(React.createElement(Tool, props(block)))

/** Render the same component in jsdom, click the first chip, and return live markup. */
async function renderExpanded(block) {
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

const reasoning = renderToStaticMarkup(React.createElement(Reason, {
  rawText: '先确认宿主槽位：工具行是 keyed 影子，思考正文是 single 影子。\n然后把锚点、参数与结果一并保留。',
  text: 'ignored',
  running: true,
  t,
}))

const expanded = await renderExpanded(nested)

const Banner = registrations.find((row) => row.options.id === 'dsh-inline-studio-running').component

/** Render the running-row banner against a fake chat snapshot and a fake host. */
async function renderBanner() {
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
          done('a', 'read', 1, '{"file_path":"/tmp/a.txt"}'),
          done('b', 'grep', 2, '{"pattern":"station"}'),
          start('c', 'bash', 3, '{"command":"npm test"}'),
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
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
    if (previous.observer === undefined) delete globalThis.MutationObserver
    else Object.defineProperty(globalThis, 'MutationObserver', previous.observer)
  }
}

const banner = await renderBanner()

const Studio = registrations.find((row) => row.options.name === 'plugins.bundle.config').component

/** Mount the theme studio, optionally clicking a button, and return its markup. */
async function renderStudio(clickIndex) {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true })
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
    const { createRoot } = require('react-dom/client')
    const { act } = React
    const container = dom.window.document.getElementById('app')
    const reactRoot = createRoot(container)
    await act(async () => { reactRoot.render(React.createElement(Studio, { view: 'page', t })) })
    if (clickIndex !== undefined) {
      const buttons = [...container.querySelectorAll('button')]
      const target = buttons.filter((button) => button.textContent !== '← 返回')[clickIndex]
      if (target) await act(async () => { target.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })) })
    }
    const style = container.querySelector('style') ? container.querySelector('style').outerHTML : ''
    let html
    if (clickIndex === undefined) {
      const pageEl = container.querySelector('.dsi-theme-page')
      html = pageEl ? pageEl.outerHTML : container.innerHTML
    } else {
      const backdrop = dom.window.document.querySelector('.dsi-modal-backdrop')
      html = style + (backdrop ? backdrop.outerHTML : container.innerHTML)
    }
    await act(async () => { reactRoot.unmount() })
    return html
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
    if (previous.observer === undefined) delete globalThis.MutationObserver
    else Object.defineProperty(globalThis, 'MutationObserver', previous.observer)
  }
}

const studioHome = await renderStudio()
const studioPick = await renderStudio(0)
const studioCreate = await renderStudio(2)


const panel = (title, inner, dark) => `
<section class="panel ${dark ? 'dark' : 'light'}">
  <div class="panel-title">${title}</div>
  <div class="row">${inner}</div>
</section>`

const page = (title, sections) => `<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><style>
  body{margin:0;padding:24px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;background:#f6f7f9;color:#1d2230}
  h1{font-size:15px;margin:0 0 14px;font-weight:600;opacity:.7}
  .panel{border-radius:14px;padding:14px 18px;margin-bottom:14px;max-width:860px}
  .panel.light{background:#fff;color:#1d2230}
  .panel.dark{background:#161a22;color:#e7eaf0}
  .panel-title{font-size:11px;text-transform:uppercase;letter-spacing:.06em;opacity:.45;margin-bottom:8px}
  .row{padding:2px 0;min-height:34px}
  .gap{height:10px}
  .panel .dsi-modal-backdrop{position:relative;inset:auto;z-index:auto;padding:0;background:transparent;display:block}
  .panel .dsi-modal{width:100%;max-height:none;box-shadow:none;background:#1b1a20;color:#e9ebf0}
  .panel .dsi-modal .dsi-btn{border-color:rgba(255,255,255,.25);color:#e9ebf0}
  .panel .dsi-modal .dsi-btn.is-primary{border-color:#7ea2ff;color:#7ea2ff}
  .panel .dsi-modal .dsi-input{color:#e9ebf0;border-color:rgba(255,255,255,.2)}
</style></head><body>
<h1>dsh-running-theme · ${title}</h1>
${sections.join('\n')}
</body></html>`

const outDir = join(root, 'out')
mkdirSync(outDir, { recursive: true })

writeFileSync(join(outDir, 'preview.html'), page('静态渲染预览', [
  panel('正在深度求索：一排工位 · 亮色', banner, false),
  panel('正在深度求索：一排工位 · 暗色', banner, true),
  panel('工具调用：一排小精灵 · 亮色', render(fixture.bash) + '<div class="gap"></div>' + render(prepared) + '<div class="gap"></div>' + render(failed), false),
  panel('工具调用：一排小精灵 · 暗色', render(nested), true),
  panel('思考正文（展开后）· 暗色', reasoning, true),
]))
writeFileSync(join(outDir, 'preview-expanded.html'), page('展开态预览', [
  panel('点开 chip：参数 / 结果 / 动作 · 亮色', expanded, false),
]))
writeFileSync(join(outDir, 'preview-theme.html'), page('主题管理预览', [
  panel('插件详情 · 当前主题', studioHome, false),
  panel('更换主题 · 全部主题', studioPick, false),
  panel('新建主题 · 上传与拖动定位', studioCreate, false),
]))
console.log('wrote out/preview.html, out/preview-expanded.html and out/preview-theme.html')
