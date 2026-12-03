import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { JSDOM } from 'jsdom'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { createRoot } = require('react-dom/client')
const { act } = React

const here = dirname(fileURLToPath(import.meta.url))
const bundlePath = join(here, '..', 'client.js')
const fixture = JSON.parse(readFileSync(join(here, 'fixtures', 'tool-blocks.json'), 'utf8'))

const ZH = {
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
}
const t = (key) => ZH[key] ?? key

let loadSeq = 0

/** Load the client bundle behind a fake ModuleLoader and capture its registrations. */
async function loadBundle() {
  let definition
  const holder = globalThis.window && typeof globalThis.window === 'object' ? globalThis.window : {}
  holder.__ModuleLoader__ = { load(value) { definition = value } }
  globalThis.window = holder
  await import(pathToFileURL(bundlePath).href + `?test=${++loadSeq}`)
  assert.equal(typeof definition, 'object', 'bundle registered itself')
  assert.equal(definition.id, '@local/dsh-inline-studio')
  const mod = definition.factory(require)
  const registrations = []
  mod.apply({
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') return dispose },
    locale: { register() { return () => {} } },
    slots: {
      inject(_key, callback) { callback() },
      register(options, component) { registrations.push({ options, component }) },
    },
  })
  return registrations
}

function entry(registrations, match) {
  const found = registrations.find(match)
  assert.ok(found, 'expected registration')
  return found
}

const Tool = async () => entry(await loadBundle(), (row) => row.options.key === 'tool-call').component
const Reason = async () => entry(await loadBundle(), (row) => row.options.name === 'conversation.chat.reasoning.body').component

const props = (root, extra = {}) => ({
  node: { data: { root } },
  t,
  openFile() {},
  inspectCall() {},
  ...extra,
})

test('registrations target the live slot keys with shadowing priorities', async () => {
  const registrations = await loadBundle()
  const tool = entry(registrations, (row) => row.options.name === 'conversation.chat.node')
  assert.equal(tool.options.key, 'tool-call')
  assert.equal(tool.options.priority, -10)
  assert.equal(tool.options.locale, 'dshInlineStudio')

  const reasoning = entry(registrations, (row) => row.options.name === 'conversation.chat.reasoning.body')
  assert.equal(reasoning.options.priority, 50)
})

test('settled call renders a sprite chip with status and a real-text detail', async () => {
  const ToolStudio = await Tool()
  const html = renderToStaticMarkup(React.createElement(ToolStudio, props(fixture.bash)))

  assert.match(html, /class="dsi-sprite is-done"/)
  assert.match(html, /bash · pwd &amp;&amp; ls -la|bash · pwd && ls -la/)
  assert.match(html, /class="dsi-dot" data-state="done"/)
  assert.match(html, /data-chat-anchor-key="call:call_00_qcb50wl29jau1ee7fny9aisz"/)

})

test('clicking a chip opens the detail and clicking again closes it', async () => {
  const ToolStudio = await Tool()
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
    const container = dom.window.document.getElementById('app')
    const root = createRoot(container)
    const inspected = []
    await act(async () => {
      root.render(React.createElement(ToolStudio, props(fixture.bash, {
        inspectCall: (callId) => inspected.push(callId),
      })))
    })
    assert.equal(container.querySelectorAll('.dsi-chip').length, 1)
    assert.equal(container.querySelector('.dsi-detail'), null)

    const chip = container.querySelector('.dsi-chip')
    await act(async () => { chip.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })) })
    assert.ok(container.querySelector('.dsi-detail'))
    assert.match(container.querySelector('.dsi-detail-head').textContent, /bash/)
    assert.match(container.querySelector('.dsi-detail').textContent, /参数/)
    assert.match(container.querySelector('.dsi-detail').textContent, /pwd && ls -la/)

    const detail = container.querySelector('.dsi-detail')
    assert.match(detail.textContent, /结果/)
    assert.match(detail.textContent, /HANDOFF\.md/)
    assert.equal(detail.querySelectorAll('[data-chat-anchor-key]').length, 0, 'detail must not duplicate the flow anchor')

    const inspectAction = detail.querySelector('.dsi-action')
    assert.ok(inspectAction, 'settled call offers the inspect action')
    await act(async () => { inspectAction.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })) })
    assert.deepEqual(inspected, [fixture.bash.callId])

    const reopened = container.querySelector('.dsi-chip')
    await act(async () => { reopened.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })) })
    assert.equal(container.querySelector('.dsi-detail'), null)

    await act(async () => { root.unmount() })
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('preparing and failed calls keep their status', async () => {
  const ToolStudio = await Tool()
  const preparing = {
    phase: 'preparing',
    callId: 'c-preparing',
    name: 'web_search',
    args: null,
    turn: 1,
    step: 1,
    time: 100,
    subCalls: [],
  }
  const preparingHtml = renderToStaticMarkup(React.createElement(ToolStudio, props(preparing)))
  assert.match(preparingHtml, /data-state="preparing"/)
  assert.match(preparingHtml, /class="dsi-chip"/)

  const failed = {
    ...fixture.read,
    isError: true,
    error: { name: 'SearchError', code: 'SEARCH_FAILED' },
    content: [{ type: 'text', text: 'Error: grep search failed (exit 2)' }],
  }
  const failedHtml = renderToStaticMarkup(React.createElement(ToolStudio, props(failed)))
  assert.match(failedHtml, /class="dsi-dot" data-state="failed"/)
})

test('sub-calls render nested chips', async () => {
  const ToolStudio = await Tool()
  const parent = {
    ...fixture.bash,
    subCalls: [{ ...fixture.read, callId: 'child-1', content: [{ type: 'text', text: 'nested ok' }] }],
  }
  const html = renderToStaticMarkup(React.createElement(ToolStudio, props(parent)))
  assert.equal((html.match(/class="dsi-chip"/g) || []).length, 2)
  assert.match(html, /↳/)
})

test('reasoning body keeps raw text and running state', async () => {
  const Reasoning = await Reason()
  const html = renderToStaticMarkup(React.createElement(Reasoning, {
    rawText: '先确认宿主槽位，再补 DOM 锚点。',
    text: 'ignored',
    running: true,
    t,
  }))
  assert.match(html, /思考过程/)
  assert.match(html, /先确认宿主槽位/)
  assert.match(html, /is-thinking/)
})
