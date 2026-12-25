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
const { Simulate } = require('react-dom/test-utils')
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
  theme: '主题',
  themeCurrent: '当前主题',
  themeChange: '更换主题',
  themeNew: '新建主题',
  themePick: '选择主题',
  themeListFailed: '主题列表没能从宿主读出来，现在只显示内置默认主题',
  themeRetry: '重试',
  themeDemo: '演示',
  themeUse: '使用',
  themeStop: '停止',
  themeIdle: '空闲',
  themeWork: '干活',
  themeGroup: '整体',
  themeGroupHint: '拖动某个角色，把它的空闲与干活一起平移、相对位置保持不变；另一套站位错开时以半透明显示。',
  themeClose: '关闭',
  themeEdit: '编辑',
  themeCopyEdit: '复制并编辑',
}
const t = (key) => ZH[key] ?? key

let loadSeq = 0

/** Load the client bundle behind a fake ModuleLoader and capture its registrations. */
async function loadBundle(options = {}) {
  let definition
  const holder = globalThis.window && typeof globalThis.window === 'object' ? globalThis.window : {}
  holder.__ModuleLoader__ = { load(value) { definition = value } }
  globalThis.window = holder
  await import(pathToFileURL(bundlePath).href + `?test=${++loadSeq}`)
  assert.equal(typeof definition, 'object', 'bundle registered itself')
  assert.equal(definition.id, '@fictionking/dsh-running-theme')
  const req = (id) => require(id)
  if (options.assets === true) {
    req.asset = (reference) => '/plugins/' + reference.replace(/^plugins\//, '')
  }
  const mod = definition.factory(req)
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

  assert.match(html, /class="dsi-avatar is-done"/)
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

test('live running row is replaced by a row of workstation banners', async () => {
  const registrations = await loadBundle()
  const Banner = entry(registrations, (row) => row.options.id === 'dsh-inline-studio-running').component
  assert.equal(entry(registrations, (row) => row.options.id === 'dsh-inline-studio-running').options.name, 'conversation.composer.dock')

  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  const previousObserver = Object.getOwnPropertyDescriptor(globalThis, 'MutationObserver')
  globalThis.MutationObserver = dom.window.MutationObserver
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  try {
    const chat = dom.window.document.createElement('div')
    chat.setAttribute('data-conversation-content', '')
    chat.setAttribute('data-conversation-region', 'chat')
    const host = dom.window.document.createElement('div')
    host.setAttribute('data-chat-running', '')
    host.innerHTML = '<span class="native-running">深度求索中</span>'
    chat.appendChild(host)

    const startedAt = Date.now() - 65_000
    const call = (callId, name, phase, time, argsRaw = '{"command":"ls"}') => ({
      kind: 'tool-call',
      location: { kind: 'turn', turn: { turn: 7 } },
      data: { root: { phase, callId, name, argsRaw, turn: 7, time, subCalls: [] } },
    })
    const done = {
      kind: 'tool-call',
      location: { kind: 'turn', turn: { turn: 7 } },
      data: { root: { kind: 'tool-result', callId: 'call-read', name: 'read', call: { name: 'read', argsRaw: '{"file_path":"/tmp/a.txt"}' }, content: [{ type: 'text', text: 'ok' }], isError: false, time: 2, subCalls: [] } },
    }
    const snapshot = {
      timeline: { turns: new Map([[7, { turn: 7, status: 'open', start: { time: startedAt } }]]) },
      nodes: { values: () => [done, call('call-bash', 'bash', 'start', 3)] },
    }

    const container = dom.window.document.createElement('div')
    chat.appendChild(container)
    dom.window.document.body.appendChild(chat)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Banner, { useChat: (selector) => selector(snapshot), t }))
    })

    assert.equal(host.getAttribute('data-dsi-running'), '')
    const row = host.querySelector('.dsi-running-row')
    assert.ok(row, 'banner replaces the native running text')
    const stations = [...host.querySelectorAll('.dsi-station')]
    assert.deepEqual(
      stations.map((node) => node.getAttribute('data-station')),
      ['think', 'shell', 'read', 'write', 'search', 'web', 'agent', 'plan'],
      'every workstation stays visible even without work',
    )
    const active = stations.filter((node) => node.getAttribute('data-active') === 'true')
    assert.deepEqual(active.map((node) => node.getAttribute('data-station')), ['shell'])
    assert.match(active[0].querySelector('.dsi-sprite').getAttribute('class'), /is-running/)
    const idle = stations.filter((node) => node.getAttribute('data-idle') === 'true')
    assert.deepEqual(idle.map((node) => node.getAttribute('data-station')), ['think', 'write', 'search', 'web', 'agent', 'plan'])
    assert.equal(stations.find((node) => node.getAttribute('data-station') === 'read').getAttribute('data-active'), 'false')
    assert.ok(host.querySelector('.dsi-station-clock'), 'elapsed clock survives')
    assert.ok(host.querySelector('.native-running'), 'native text stays in the DOM, hidden by CSS')
    const body = host.querySelector('[data-dsi-running-body]')
    assert.equal(body.id, '', 'the mount point does not use a duplicated fixed id')
    assert.ok(body.classList.contains('dsi-running-main'), 'scene host class out-ranks third-party row styles')

    const thinkingOnly = {
      timeline: { turns: new Map([[7, { turn: 7, status: 'open', start: { time: startedAt } }]]) },
      nodes: { values: () => [] },
    }
    await act(async () => {
      root.render(React.createElement(Banner, { useChat: (selector) => selector(thinkingOnly), t }))
    })
    const think = host.querySelector('[data-station="think"]')
    assert.equal(think.getAttribute('data-active'), 'true', 'thinking is work too')
    assert.equal(think.getAttribute('data-idle'), 'false')
    assert.match(think.querySelector('.dsi-sprite').getAttribute('class'), /is-thinking/)

    await act(async () => { root.unmount() })
    assert.equal(host.getAttribute('data-dsi-running'), null)
    assert.equal(host.querySelector('.dsi-running-row'), null)
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previousObserver === undefined) delete globalThis.MutationObserver
    else Object.defineProperty(globalThis, 'MutationObserver', previousObserver)
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})


test('running row yields to eva’s indicator and takes it back when off', () => {
  const source = readFileSync(bundlePath, 'utf8')
  // EVA's「运行提示」marks the row with data-eva-running and hides every direct
  // child; we must let it own the row instead of fighting it back.
  assert.match(source, /\[data-chat-running\]\[data-eva-running\]>\.dsi-running-main\{display:none!important\}/)
  // With EVA's indicator off the marker disappears and the scene owns the row again.
  assert.match(source, /\[data-chat-running\]:not\(\[data-eva-running\]\)>\.dsi-running-main\{display:block!important\}/)
  assert.match(source, /\[data-chat-running\]\[data-dsi-running\]:not\(\[data-eva-running\]\)>\*:not\(\[data-dsi-running-body\]\)\{display:none!important\}/)
})

test('two composer docks with one running row mount only the owning scenario', async () => {
  const registrations = await loadBundle({ assets: true })
  const Banner = entry(registrations, (row) => row.options.id === 'dsh-inline-studio-running').component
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
    const doc = dom.window.document
    // Main conversation view (no running row while idle) still mounts a dock
    // and its own RunningBanner instance.
    const mainView = doc.createElement('div')
    mainView.setAttribute('data-conversation-content', '')
    const mainDock = doc.createElement('div')
    mainView.appendChild(mainDock)
    doc.body.appendChild(mainView)

    // The side conversation view owns the only running row on the page.
    const sideView = doc.createElement('div')
    sideView.setAttribute('data-conversation-content', '')
    sideView.setAttribute('data-conversation-variant', 'embedded')
    const sideHost = doc.createElement('div')
    sideHost.setAttribute('data-chat-running', '')
    sideView.appendChild(sideHost)
    const sideDock = doc.createElement('div')
    sideView.appendChild(sideDock)
    doc.body.appendChild(sideView)

    const startedAt = Date.now() - 6_000
    const idleSnapshot = {
      timeline: { turns: new Map([[1, { turn: 1, status: 'closed', start: { time: startedAt - 60_000 } }]]) },
      nodes: { values: () => [] },
    }
    const running = {
      kind: 'tool-call',
      location: { kind: 'turn', turn: { turn: 3 } },
      data: { root: { phase: 'start', callId: 'side-call', name: 'bash', argsRaw: '{"command":"ls"}', turn: 3, time: 1, subCalls: [] } },
    }
    const sideSnapshot = {
      timeline: { turns: new Map([[3, { turn: 3, status: 'open', start: { time: startedAt } }]]) },
      nodes: { values: () => [running] },
    }

    const mainRoot = createRoot(mainDock)
    const sideRoot = createRoot(sideDock)
    await act(async () => {
      mainRoot.render(React.createElement(Banner, { useChat: (selector) => selector(idleSnapshot), t }))
      sideRoot.render(React.createElement(Banner, { useChat: (selector) => selector(sideSnapshot), t }))
    })

    assert.equal(doc.querySelectorAll('#dsi-running-main').length, 0, 'no duplicated fixed mount id')
    assert.equal(doc.querySelectorAll('.dsi-running-main').length, 1, 'only one scene mounts for one running row')
    assert.equal(sideHost.querySelectorAll('.dsi-running-main').length, 1)
    assert.equal(sideHost.querySelectorAll('.dsi-scene').length, 1, 'the side conversation row shows exactly one scene')
    assert.equal(mainView.querySelector('.dsi-running-main'), null, 'the idle main view mounts nothing')
    const npcs = [...sideHost.querySelectorAll('.dsi-scene-npc')]
    assert.deepEqual(
      npcs.map((node, index) => node.getAttribute('data-active') === 'true' ? index : -1).filter((index) => index >= 0),
      [1],
      'the side conversation tools drive the shell NPC, not the idle think NPC',
    )

    await act(async () => { mainRoot.unmount(); sideRoot.unmount() })
    assert.equal(sideHost.getAttribute('data-dsi-running'), null)
    assert.equal(sideHost.querySelectorAll('.dsi-running-main').length, 0)
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previous.observer === undefined) delete globalThis.MutationObserver
    else Object.defineProperty(globalThis, 'MutationObserver', previous.observer)
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('side-by-side conversations own their rows and holding rows stay empty', async () => {
  const registrations = await loadBundle({ assets: true })
  const Banner = entry(registrations, (row) => row.options.id === 'dsh-inline-studio-running').component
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
    const doc = dom.window.document
    const view = (tag, hostAttributes = {}) => {
      const root = doc.createElement('div')
      root.setAttribute('data-conversation-content', '')
      root.setAttribute(tag, '')
      const host = doc.createElement('div')
      host.setAttribute('data-chat-running', '')
      for (const [name, value] of Object.entries(hostAttributes)) host.setAttribute(name, value)
      root.appendChild(host)
      const dock = doc.createElement('div')
      root.appendChild(dock)
      doc.body.appendChild(root)
      return { root, host, dock }
    }
    const main = view('data-chat-main')
    const side = view('data-sidechat')
    const startedAt = Date.now() - 4_000
    const snapshot = (turn, name) => ({
      timeline: { turns: new Map([[turn, { turn, status: 'open', start: { time: startedAt } }]]) },
      nodes: {
        values: () => [{
          kind: 'tool-call',
          location: { kind: 'turn', turn: { turn } },
          data: { root: { phase: 'start', callId: 'call-' + turn, name, argsRaw: '{}', turn, time: 1, subCalls: [] } },
        }],
      },
    })
    const mainRoot = createRoot(main.dock)
    const sideRoot = createRoot(side.dock)
    await act(async () => {
      mainRoot.render(React.createElement(Banner, { useChat: (selector) => selector(snapshot(1, 'read')), t }))
      sideRoot.render(React.createElement(Banner, { useChat: (selector) => selector(snapshot(2, 'bash')), t }))
    })
    assert.equal(main.host.querySelectorAll('.dsi-running-main').length, 1, 'main row gets its own scene')
    assert.equal(side.host.querySelectorAll('.dsi-running-main').length, 1, 'side row gets its own scene')
    assert.equal(doc.querySelectorAll('.dsi-scene').length, 2)
    const activeOf = (host) => [...host.querySelectorAll('.dsi-scene-npc')]
      .map((node, index) => node.getAttribute('data-active') === 'true' ? index : -1)
      .filter((index) => index >= 0)
    assert.deepEqual(activeOf(main.host), [2], 'main read call drives the read NPC')
    assert.deepEqual(activeOf(side.host), [1], 'side bash call drives the shell NPC')

    // A held running row (closed turn still open) must not show a banner.
    await act(async () => {
      main.host.setAttribute('data-holding', '')
    })
    assert.equal(main.host.querySelectorAll('.dsi-running-main').length, 0, 'holding row is not mounted')
    assert.equal(side.host.querySelectorAll('.dsi-running-main').length, 1, 'the other conversation is untouched')

    await act(async () => { mainRoot.unmount(); sideRoot.unmount() })
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previous.observer === undefined) delete globalThis.MutationObserver
    else Object.defineProperty(globalThis, 'MutationObserver', previous.observer)
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})


test('chips use the packaged circular head when asset resolution is available', async () => {
  const registrations = await loadBundle({ assets: true })
  const ToolStudio = entry(registrations, (row) => row.options.key === 'tool-call').component
  const html = renderToStaticMarkup(React.createElement(ToolStudio, props(fixture.bash)))
  assert.match(html, /class="dsi-avatar-img"/)
  assert.match(html, /src="\/plugins\/@fictionking\/dsh-running-theme\/assets\/themes\/cozy-town\/heads\/shell\.png"/)
})

test('mcp and unknown tools fall back to the command workstation instead of other', async () => {
  const registrations = await loadBundle({ assets: true })
  const ToolStudio = entry(registrations, (row) => row.options.key === 'tool-call').component
  const base = {
    kind: 'tool-result',
    content: [{ type: 'text', text: 'ok' }],
    isError: false,
    time: 2,
  }
  const mcp = {
    ...base,
    callId: 'call-mcp',
    name: 'mcp__onlyoffice__doc_find',
    call: { name: 'mcp__onlyoffice__doc_find', argsRaw: '{"text":"标题"}' },
  }
  const mcpHtml = renderToStaticMarkup(React.createElement(ToolStudio, props(mcp)))
  assert.match(mcpHtml, /heads\/shell\.png/, 'MCP calls use the command avatar')
  assert.doesNotMatch(mcpHtml, /heads\/other\./, 'there is no other workstation')

  const unknown = {
    ...base,
    callId: 'call-unknown',
    name: 'plugin_manager',
    call: { name: 'plugin_manager', argsRaw: '{}' },
  }
  const unknownHtml = renderToStaticMarkup(React.createElement(ToolStudio, props(unknown)))
  assert.match(unknownHtml, /heads\/shell\.png/, 'unmatched tools also use the command avatar')
})


test('running calls switch to the work avatar', async () => {
  const registrations = await loadBundle({ assets: true })
  const ToolStudio = entry(registrations, (row) => row.options.key === 'tool-call').component
  const running = {
    phase: 'start',
    callId: 'call-running',
    name: 'bash',
    argsRaw: '{"command":"ls"}',
    turn: 1,
    step: 1,
    time: 1,
    subCalls: [],
  }
  const html = renderToStaticMarkup(React.createElement(ToolStudio, props(running)))
  assert.match(html, /class="dsi-avatar is-running"/)
  assert.match(html, /heads\/shell\.png/)
})


test('live banner paints the town scene without labels', async () => {
  const registrations = await loadBundle({ assets: true })
  const Banner = entry(registrations, (row) => row.options.id === 'dsh-inline-studio-running').component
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
    const chat = dom.window.document.createElement('div')
    chat.setAttribute('data-conversation-content', '')
    chat.setAttribute('data-conversation-region', 'chat')
    const host = dom.window.document.createElement('div')
    host.setAttribute('data-chat-running', '')
    chat.appendChild(host)
    const startedAt = Date.now() - 12_000
    const running = {
      kind: 'tool-call',
      location: { kind: 'turn', turn: { turn: 2 } },
      data: { root: { phase: 'start', callId: 'c1', name: 'bash', argsRaw: '{"command":"ls"}', turn: 2, time: 1, subCalls: [] } },
    }
    const snapshot = {
      timeline: { turns: new Map([[2, { turn: 2, status: 'open', start: { time: startedAt } }]]) },
      nodes: { values: () => [running] },
    }
    const container = dom.window.document.createElement('div')
    chat.appendChild(container)
    dom.window.document.body.appendChild(chat)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Banner, { useChat: (selector) => selector(snapshot), t }))
    })
    assert.ok(host.querySelector('.dsi-scene'), 'scene replaces the pill row')
    const background = host.querySelector('.dsi-scene-bg')
    assert.ok(background)
    assert.ok(host.querySelector('.dsi-scene-npc .dsi-scene-img'), 'sprites render as plain images')
    assert.match(background.getAttribute('src'), /scene\.webp$/)
    assert.equal(host.querySelectorAll('.dsi-scene-npc').length, 8)
    assert.equal(host.querySelectorAll('.dsi-station').length, 0, 'no labels in the scene')
    assert.equal(host.querySelector('.dsi-station-clock'), null)
    await act(async () => { root.unmount() })
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
    if (previous.observer === undefined) delete globalThis.MutationObserver
    else Object.defineProperty(globalThis, 'MutationObserver', previous.observer)
  }
})


test('theme studio renders on the bundle config slot', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  assert.equal(entry(registrations, (row) => row.options.name === 'plugins.bundle.config').options.key, '@fictionking/dsh-running-theme')
  const page = renderToStaticMarkup(React.createElement(Studio, { view: 'page', t }))
  assert.match(page, /当前主题/)
  assert.match(page, /选择主题/)
  assert.match(page, /新建主题/)
  assert.match(page, /dsi-theme-demo-label|dsi-theme-preview/)
  assert.match(page, /dsi-theme-preview/)
  const summary = renderToStaticMarkup(React.createElement(Studio, { view: 'summary', t }))
  assert.match(summary, /当前主题/)
})

test('saving a new theme sends the picked scene and webp asset paths', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
    url: globalThis.URL,
    image: globalThis.Image,
    fileReader: globalThis.FileReader,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  // The editor previews the scene through an object URL; jsdom has no
  // createObjectURL, and the module resolves the global URL at call time.
  const previousCreate = dom.window.URL.createObjectURL
  const previousRevoke = dom.window.URL.revokeObjectURL
  dom.window.URL.createObjectURL = () => 'blob:preview'
  dom.window.URL.revokeObjectURL = () => {}
  globalThis.URL = dom.window.URL
  // setScene probes the picked file with `new Image()` to read the aspect ratio.
  globalThis.Image = dom.window.Image
  globalThis.FileReader = dom.window.FileReader

  let posted = null
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === 'POST') posted = JSON.parse(options.body)
    const registry = { rev: 2, active: 'cozy-town', themes: {} }
    return { ok: true, json: async () => (url === '/inline-studio/registry' ? { rev: 1, active: '', themes: {} } : registry) }
  }

  try {
    const container = dom.window.document.createElement('div')
    dom.window.document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Studio, { view: 'page', t }))
    })

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
      })
    }
    const button = (label) => [...container.querySelectorAll('button')].find((node) => node.textContent === label)

    await click(button('新建主题'))
    // The editor lives in a portal on document.body, not inside the page root.
    const doc = dom.window.document
    const name = doc.querySelector('.dsi-theme-editor input.dsi-input')
    assert.ok(name, 'editor opened')
    await act(async () => {
      Simulate.change(name, { target: { value: '测试主题' } })
    })
    await click([...doc.querySelectorAll('.dsi-theme-editor .dsi-pos-tabs button')]
      .find((node) => node.textContent === '空闲'))

    const sceneInput = doc.querySelector('.dsi-theme-editor input[type=file]')
    assert.ok(sceneInput, 'background picker exists')
    const file = new dom.window.File([new Uint8Array([1, 2, 3])], 'scene.webp', { type: 'image/webp' })
    await act(async () => {
      Simulate.change(sceneInput, { target: { files: [file] } })
    })

    const scaleInputs = doc.querySelectorAll('.dsi-theme-editor .dsi-scale')
    const flipButtons = doc.querySelectorAll('.dsi-theme-editor .dsi-flip')
    assert.equal(scaleInputs.length, 8, 'one scale field per station')
    assert.equal(flipButtons.length, 8, 'one flip toggle per station')
    assert.equal(scaleInputs[0].getAttribute('type'), 'number', 'native spin buttons')
    assert.equal(scaleInputs[0].getAttribute('step'), '0.01', 'spin buttons move by 1%')
    assert.equal(scaleInputs[0].getAttribute('min'), '0.3')
    await act(async () => {
      Simulate.change(scaleInputs[0], { target: { value: '1.2' } })
    })
    await act(async () => {
      flipButtons[0].dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    })
    assert.equal(flipButtons[0].getAttribute('aria-pressed'), 'true', 'flip toggles on')

    // The work row keeps its own scale and flip.
    const workTab = [...doc.querySelectorAll('.dsi-theme-editor .dsi-pos-tabs button')]
      .find((node) => node.textContent === '干活')
    assert.ok(workTab, 'work tab exists')
    await act(async () => {
      workTab.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    })
    const workScale = doc.querySelectorAll('.dsi-theme-editor .dsi-scale')[0]
    const workFlip = doc.querySelectorAll('.dsi-theme-editor .dsi-flip')[0]
    assert.equal(workScale.value, '1', 'work scale is independent from idle')
    assert.equal(workFlip.getAttribute('aria-pressed'), 'false', 'work flip is independent from idle')
    await act(async () => {
      Simulate.change(workScale, { target: { value: '0.8' } })
    })
    await act(async () => {
      workFlip.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    })

    const idleTab = [...doc.querySelectorAll('.dsi-theme-editor .dsi-pos-tabs button')]
      .find((node) => node.textContent === '空闲')
    await act(async () => {
      idleTab.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    })
    const idleScale = doc.querySelectorAll('.dsi-theme-editor .dsi-scale')[0]
    assert.equal(idleScale.value, '1.2', 'idle scale survives the work edits')

    const save = [...doc.querySelectorAll('button')].find((node) => node.textContent === 'themeSave')
    assert.ok(save, 'save button exists')
    await act(async () => {
      save.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    assert.equal(doc.querySelector('.dsi-theme-error'), null, 'no validation error')
    assert.ok(posted, 'theme was posted')
    assert.equal(posted.manifest.scene, 'scene.webp')
    assert.ok(posted.files.scene, 'the picked scene is uploaded')
    assert.equal(posted.manifest.assets.head, 'heads/{tone}.webp')
    assert.equal(posted.manifest.assets.idle, 'idle/{tone}.webp')
    assert.deepEqual(posted.manifest.npc, {
      think: { idle: { scale: 1.2, flip: true }, work: { scale: 0.8, flip: true } },
    }, 'transforms go to theme.json per phase')
    assert.equal(posted.files['think.idle'], undefined, 'images are not rewritten')

    await act(async () => { root.unmount() })
  } finally {
    dom.window.URL.createObjectURL = previousCreate
    dom.window.URL.revokeObjectURL = previousRevoke
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
    globalThis.URL = previous.url
    globalThis.Image = previous.image
    globalThis.FileReader = previous.fileReader
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('theme preview mirrors horizontally without flipping vertically', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  const manifest = {
    name: { zh: '镜像测试' },
    scene: 'scene.webp',
    aspect: 5.128,
    assets: {
      idle: 'idle/{tone}.webp',
      work: 'work/{tone}.webp',
      head: 'heads/{tone}.png',
      headWork: 'heads/{tone}.png',
    },
    npc: { think: { idle: { scale: 1.4, flip: true }, work: { scale: 1, flip: false } } },
  }
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      rev: 4,
      active: 'mirror',
      themes: { mirror: { kind: 'user', base: '/inline-studio/themes/mirror/', manifest } },
    }),
  })

  try {
    const doc = dom.window.document
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Studio, { view: 'page', t }))
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 30))
      })
    }
    const byText = (text) => [...doc.querySelectorAll('button')].find((node) => node.textContent === text)
    await click(byText('选择主题'))
    const mirrorRow = [...doc.querySelectorAll('.dsi-theme-list .dsi-theme-row')]
      .find((row) => row.textContent.includes('镜像测试'))
    assert.ok(mirrorRow, 'the mirror theme card is listed')
    const use = [...mirrorRow.querySelectorAll('button')].find((node) => node.textContent === '使用')
    assert.ok(use, 'the mirror theme can be activated')
    await click(use)

    const images = doc.querySelectorAll('.dsi-theme-preview-npc img')
    assert.ok(images.length >= 8, 'preview renders the stations')
    assert.equal(images[0].style.transform, 'scale(-1.4, 1.4)', 'mirror keeps the Y scale positive')
    assert.equal(images[1].style.transform, 'scale(1, 1)', 'other stations stay untouched')

    await act(async () => { root.unmount() })
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('uploads are never rewritten; the transform lives in theme.json', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
    url: globalThis.URL,
    image: globalThis.Image,
    fileReader: globalThis.FileReader,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  dom.window.URL.createObjectURL = () => 'blob:preview'
  dom.window.URL.revokeObjectURL = () => {}
  globalThis.URL = dom.window.URL
  globalThis.Image = dom.window.Image
  globalThis.FileReader = dom.window.FileReader

  let posted = null
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === 'POST') posted = JSON.parse(options.body)
    return { ok: true, json: async () => ({ rev: 5, active: 'cozy-town', themes: {} }) }
  }

  try {
    const doc = dom.window.document
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Studio, { view: 'page', t }))
    })

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
      })
    }
    const button = (label) => [...doc.querySelectorAll('button')].find((node) => node.textContent === label)
    await click(button('新建主题'))
    await click([...doc.querySelectorAll('.dsi-theme-editor .dsi-pos-tabs button')]
      .find((node) => node.textContent === '空闲'))

    const name = doc.querySelector('.dsi-theme-editor input.dsi-input')
    await act(async () => { Simulate.change(name, { target: { value: '动图主题' } }) })
    const sceneInput = doc.querySelector('.dsi-theme-editor input[type=file]')
    const scene = new dom.window.File([new Uint8Array([1, 2, 3])], 'scene.webp', { type: 'image/webp' })
    await act(async () => { Simulate.change(sceneInput, { target: { files: [scene] } }) })

    // An animated sprite: every frame must survive the save.
    const animatedBytes = new Uint8Array(64)
    animatedBytes.set([0x52, 0x49, 0x46, 0x46], 0)
    animatedBytes.set([0x41, 0x4e, 0x49, 0x4d], 20)
    const idleFile = new dom.window.File([animatedBytes], 'think.webp', { type: 'image/webp' })
    const idleInput = doc.querySelectorAll('.dsi-theme-editor .dsi-tone-row')[0].querySelectorAll('input[type=file]')[0]
    await act(async () => { Simulate.change(idleInput, { target: { files: [idleFile] } }) })

    // The design-time sprite must scale from its feet, exactly like the banner.
    const positionImage = doc.querySelector('.dsi-position-npc img')
    assert.ok(positionImage, 'position editor shows the sprite')
    assert.equal(positionImage.style.transformOrigin, '50% 100%')

    // One row of nudge buttons moves the selected character by screen pixels.
    // Stub a 2000x400 frame: 1 px = 0.05 % horizontally and 0.25 % vertically.
    const frame = doc.querySelector('.dsi-position')
    frame.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 2000, bottom: 400, width: 2000, height: 400, x: 0, y: 0,
    })
    const positionNpc = doc.querySelector('.dsi-position-npc')
    assert.equal(positionNpc.getAttribute('tabindex'), '0', 'characters are focusable')
    assert.equal(positionNpc.getAttribute('aria-pressed'), 'true', 'the first station starts selected')
    const nudgeButtons = [...doc.querySelectorAll('.dsi-nudge-btn')]
    assert.deepEqual(nudgeButtons.map((node) => node.textContent), ['←', '↑', '↓', '→'])
    const nudge = async (label, modifiers = {}) => {
      const button = [...doc.querySelectorAll('.dsi-nudge-btn')].find((node) => node.textContent === label)
      await act(async () => {
        button.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, ...modifiers }))
      })
    }
    await nudge('→')
    assert.equal(positionNpc.style.left, '7.05%', 'one click moves one screen pixel')
    await nudge('→', { shiftKey: true })
    assert.equal(positionNpc.style.left, '7.3%', 'Shift moves five screen pixels')
    await nudge('→')
    await nudge('→')
    assert.equal(positionNpc.style.left, '7.4%')
    await nudge('↑')
    await nudge('↑')
    assert.equal(positionNpc.style.bottom, '8.5%', 'vertical pixels use the frame height')

    // Selecting another station must not move it: pointerdown only selects,
    // movement starts from the grabbed slot once the pointer actually moves.
    const secondNpc = doc.querySelectorAll('.dsi-position-npc')[1]
    const secondLeft = secondNpc.style.left
    const secondBottom = secondNpc.style.bottom
    await act(async () => {
      secondNpc.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true, clientX: 60, clientY: 40 }))
      dom.window.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))
    })
    assert.equal(secondNpc.getAttribute('aria-pressed'), 'true', 'clicking a station selects it')
    assert.equal(secondNpc.style.left, secondLeft, 'selecting a station does not move it')
    assert.equal(secondNpc.style.bottom, secondBottom, 'selecting a station does not move it vertically')

    const scale = doc.querySelectorAll('.dsi-theme-editor .dsi-scale')[0]
    const flip = doc.querySelectorAll('.dsi-theme-editor .dsi-flip')[0]
    await act(async () => { Simulate.change(scale, { target: { value: '1.2' } }) })
    await click(flip)

    const save = [...doc.querySelectorAll('button')].find((node) => node.textContent === 'themeSave')
    await act(async () => {
      save.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    assert.ok(posted, 'theme was posted')
    assert.deepEqual(posted.manifest.npc, { think: { idle: { scale: 1.2, flip: true } } })
    assert.ok(posted.files['think.idle'], 'the sprite is uploaded as-is')
    const uploaded = Buffer.from(posted.files['think.idle'], 'base64')
    assert.equal(uploaded.length, 64, 'every frame is kept')
    assert.equal(uploaded[20], 0x41, 'the ANIM chunk is untouched')
    assert.deepEqual(posted.manifest.slots.idle.think, { left: 7.4, bottom: 8.5, height: 40 }, 'pixel nudges land in the slots')

    await act(async () => { root.unmount() })
  } finally {
    dom.window.URL.createObjectURL = undefined
    dom.window.URL.revokeObjectURL = undefined
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
    globalThis.URL = previous.url
    globalThis.Image = previous.image
    globalThis.FileReader = previous.fileReader
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('whole mode moves one NPC’s idle and work slots together', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
    url: globalThis.URL,
    image: globalThis.Image,
    fileReader: globalThis.FileReader,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  dom.window.URL.createObjectURL = () => 'blob:preview'
  dom.window.URL.revokeObjectURL = () => {}
  globalThis.URL = dom.window.URL
  globalThis.Image = dom.window.Image
  globalThis.FileReader = dom.window.FileReader

  let posted = null
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === 'POST') posted = JSON.parse(options.body)
    return { ok: true, json: async () => ({ rev: 7, active: 'cozy-town', themes: {} }) }
  }

  try {
    const doc = dom.window.document
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Studio, { view: 'page', t }))
    })

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
      })
    }
    const byText = (text) => [...doc.querySelectorAll('button')].find((node) => node.textContent === text)

    await click(byText('新建主题'))
    const tabs = () => [...doc.querySelectorAll('.dsi-theme-editor .dsi-pos-tabs button')]
    assert.ok(tabs()[0].classList.contains('is-active'), '整体 is the default tab')
    assert.equal(tabs()[1].classList.contains('is-active'), false)
    const name = doc.querySelector('.dsi-theme-editor input.dsi-input')
    await act(async () => { Simulate.change(name, { target: { value: '整体主题' } }) })
    const sceneInput = doc.querySelector('.dsi-theme-editor input[type=file]')
    const scene = new dom.window.File([new Uint8Array([1, 2, 3])], 'scene.webp', { type: 'image/webp' })
    await act(async () => { Simulate.change(sceneInput, { target: { files: [scene] } }) })

    // Give the first station both poses so the group view can show its ghost.
    const row = doc.querySelectorAll('.dsi-theme-editor .dsi-tone-row')[0]
    const poseInputs = row.querySelectorAll('input[type=file]')
    const idle = new dom.window.File([new Uint8Array([4, 5, 6])], 'think-idle.webp', { type: 'image/webp' })
    const work = new dom.window.File([new Uint8Array([7, 8, 9])], 'think-work.webp', { type: 'image/webp' })
    await act(async () => { Simulate.change(poseInputs[0], { target: { files: [idle] } }) })
    await act(async () => { Simulate.change(poseInputs[1], { target: { files: [work] } }) })

    assert.deepEqual(tabs().map((node) => node.textContent), ['整体', '空闲', '干活'], 'the whole-NPC tab comes first')

    const nudge = async (label) => {
      const button = [...doc.querySelectorAll('.dsi-nudge-btn')].find((node) => node.textContent === label)
      await click(button)
    }

    // The unmeasured fallback frame is 1000x200: 1 px = 0.1 % / 0.5 %.
    // First move only the working pose of the selected station, so the two
    // phases start offset from each other.
    await click(tabs().find((node) => node.textContent === '干活'))
    await nudge('→')
    await nudge('→')
    await nudge('→')

    await click(tabs().find((node) => node.textContent === '整体'))
    const ghost = doc.querySelector('.dsi-position-npc.is-ghost')
    assert.ok(ghost, 'the opposite phase is shown as a ghost')
    assert.equal(ghost.style.left, '7%', 'the idle ghost has not moved yet')
    const mainNpc = [...doc.querySelectorAll('.dsi-position-npc')].find((node) => !node.classList.contains('is-ghost'))
    assert.equal(mainNpc.style.left, '7.3%', 'the working pose stays the solid layer')

    await nudge('→')
    await nudge('↑')
    assert.equal(mainNpc.style.left, '7.4%', 'the working pose follows by one pixel')
    assert.equal(mainNpc.style.bottom, '8.5%')
    assert.equal(ghost.style.left, '7.1%', 'the idle pose follows by the same delta')
    assert.equal(ghost.style.bottom, '8.5%')

    const save = byText('themeSave')
    await act(async () => {
      save.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    assert.ok(posted, 'theme was posted')
    assert.deepEqual(posted.manifest.slots.idle.think, { left: 7.1, bottom: 8.5, height: 40 })
    assert.deepEqual(posted.manifest.slots.work.think, { left: 7.4, bottom: 8.5, height: 40 })
    assert.equal(posted.manifest.slots.idle.shell.left, 19, 'the other stations stay put')
    assert.equal(posted.manifest.slots.work.shell.left, 19, 'the other stations stay put in both phases')
    assert.equal(
      Math.round((posted.manifest.slots.work.think.left - posted.manifest.slots.idle.think.left) * 10000) / 10000,
      0.3,
      'the offset between idle and work is preserved',
    )

    await act(async () => { root.unmount() })
  } finally {
    dom.window.URL.createObjectURL = undefined
    dom.window.URL.revokeObjectURL = undefined
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
    globalThis.URL = previous.url
    globalThis.Image = previous.image
    globalThis.FileReader = previous.fileReader
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('whole mode clamps one NPC at the edge without squeezing its two poses', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ rev: 8, active: 'cozy-town', themes: {} }),
  })

  try {
    const doc = dom.window.document
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Studio, { view: 'page', t }))
    })
    const click = async (element, modifiers = {}) => {
      await act(async () => {
        element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, ...modifiers }))
      })
    }
    await click([...doc.querySelectorAll('button')].find((node) => node.textContent === '新建主题'))
    await click([...doc.querySelectorAll('.dsi-pos-tabs button')].find((node) => node.textContent === '整体'))

    // Select the rightmost station (starts at 91 %), then ask for +8 % with
    // sixteen 5-pixel presses. It can only advance 7 % before hitting 98 %;
    // nobody else moves.
    const nodes = [...doc.querySelectorAll('.dsi-position-npc')]
    await act(async () => {
      nodes[7].dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true, clientX: 0, clientY: 0 }))
    })
    const right = [...doc.querySelectorAll('.dsi-nudge-btn')].find((node) => node.textContent === '→')
    for (let index = 0; index < 16; index += 1) await click(right, { shiftKey: true })

    assert.equal(nodes[7].style.left, '98%', 'the selected station stops at the edge')
    assert.equal(nodes[7].style.bottom, '8%', 'vertical positions are untouched')
    assert.equal(nodes[0].style.left, '7%', 'the other stations stay put')
    const after = [...doc.querySelectorAll('.dsi-position-npc')]
    assert.equal(
      Number.parseFloat(after[7].style.left) - Number.parseFloat(after[0].style.left),
      91,
      'spacing to the other stations survives the clamp',
    )

    await act(async () => { root.unmount() })
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('the demo preview keeps the idle slot while showing an idle frame', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  const manifest = {
    name: { zh: '站位测试' },
    scene: 'scene.webp',
    aspect: 5.128,
    assets: {
      idle: 'idle/{tone}.webp',
      work: 'work/{tone}.webp',
      head: 'heads/{tone}.png',
      headWork: 'heads/{tone}.png',
    },
    slots: {
      idle: { think: { left: 7, bottom: 10, height: 40 } },
      work: { think: { left: 30, bottom: 12, height: 40 } },
    },
  }
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      rev: 6,
      active: 'slots',
      themes: { slots: { kind: 'user', base: '/inline-studio/themes/slots/', manifest } },
    }),
  })

  try {
    const doc = dom.window.document
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Studio, { view: 'page', t }))
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 30))
      })
    }
    const byText = (text) => [...doc.querySelectorAll('button')].find((node) => node.textContent === text)
    await click(byText('选择主题'))
    const row = [...doc.querySelectorAll('.dsi-theme-list .dsi-theme-row')]
      .find((node) => node.textContent.includes('站位测试'))
    assert.ok(row, 'the theme card is listed')
    await click([...row.querySelectorAll('button')].find((node) => node.textContent === '使用'))

    // Step 0 of the demo highlights `think` while playing its idle frame.
    const label = doc.querySelector('.dsi-theme-demo-label')
    assert.ok(label && label.textContent.includes('空闲'), 'idle phase is showing')
    const first = doc.querySelectorAll('.dsi-theme-preview-npc')[0]
    assert.equal(first.style.left, '7%', 'idle slot is used, not the work slot')
    assert.equal(first.style.bottom, '10%')

    await act(async () => { root.unmount() })
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})

test('a refused registry read says so instead of hiding every theme but the default', async () => {
  const registrations = await loadBundle({ assets: true })
  const Studio = entry(registrations, (row) => row.options.name === 'plugins.bundle.config').component
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  // DSH 0.3 answered this route 403 for every browser until 0.6.1; the picker then
  // listed the built-in default alone with no hint. It must now explain itself.
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return { ok: false, status: 403, json: async () => ({ error: 'refused' }) }
  }

  try {
    const doc = dom.window.document
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(Studio, { view: 'page', t }))
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 30))
      })
    }
    const byText = (text) => [...doc.querySelectorAll('button')].find((node) => node.textContent === text)
    await click(byText('选择主题'))

    const hint = doc.querySelector('.dsi-theme-error')
    assert.ok(hint, 'the picker explains the failed read')
    assert.match(hint.textContent, /主题列表没能从宿主读出来/)
    assert.match(hint.textContent, /HTTP 403/)

    const rows = [...doc.querySelectorAll('.dsi-theme-list .dsi-theme-row')]
    assert.equal(rows.length, 1, 'only the built-in default survives a failed read')
    assert.match(rows[0].textContent, /Cozy Town|小镇工坊/, 'the built-in default still lists')

    const before = calls
    await click([...hint.querySelectorAll('button')].find((node) => node.textContent === '重试'))
    assert.ok(calls > before, 'retry asks the host again')

    await act(async () => { root.unmount() })
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
    if (previous.navigator === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', previous.navigator)
  }
})
