window.__ModuleLoader__.load({
  id: '@local/dsh-inline-studio',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const useState = React.useState

    const NS = 'dshInlineStudio'

    const zh = {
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
      truncated: '已截断',
    }

    const en = {
      tool: 'Tool call',
      preparing: 'Preparing',
      running: 'Running',
      done: 'Done',
      failed: 'Failed',
      params: 'Arguments',
      result: 'Result',
      inspect: 'Inspect call',
      openFile: 'Open file',
      noOutput: 'No output',
      thinking: 'Reasoning',
      chars: 'chars',
      truncated: 'truncated',
    }

    const CSS = `
.dsi-root{display:flex;flex-direction:column;gap:6px;min-width:0}
.dsi-row{display:flex;align-items:center;flex-wrap:wrap;gap:2px;min-height:26px;row-gap:4px}
.dsi-chip-wrap{display:inline-flex;flex:none;max-width:260px}
.dsi-chip{display:inline-flex;align-items:center;gap:5px;max-width:260px;padding:1px 8px 1px 3px;border:1px solid transparent;border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer;line-height:1;overflow:hidden}
.dsi-chip:hover{border-color:var(--dsw-alias-border-l2, rgba(128,128,128,.35))}
.dsi-chip[aria-expanded='true']{border-color:var(--dsw-alias-border-l2, rgba(128,128,128,.55))}
.dsi-chip-label{font-size:var(--dsh-content-font-size-secondary, 13px);line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsi-dot{flex:none;width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-state-idle-primary, rgba(128,128,128,.6))}
.dsi-dot[data-state='done']{background:var(--dsw-alias-state-success-primary, #2e9e5b)}
.dsi-dot[data-state='failed']{background:var(--dsw-alias-state-error-primary, #d34b4b)}
.dsi-dot[data-state='running'],.dsi-dot[data-state='preparing']{background:var(--dsw-alias-brand-primary, #4f7cff);animation:dsi-blink 1.2s ease-in-out infinite}
.dsi-branch{flex:none;font-size:11px;opacity:.45;margin-right:-2px}
.dsi-sprite{display:inline-flex;flex:none;transform-origin:50% 60%}
.dsi-sprite.is-running{animation:dsi-bob 1.05s ease-in-out infinite}
.dsi-sprite.is-preparing,.dsi-sprite.is-thinking{animation:dsi-pulse 1.4s ease-in-out infinite}
.dsi-sprite.is-failed{animation:dsi-shake .42s ease-in-out 2}
@keyframes dsi-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes dsi-pulse{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes dsi-blink{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes dsi-shake{0%,100%{transform:translateX(0) rotate(0)}25%{transform:translateX(-2px) rotate(-5deg)}75%{transform:translateX(2px) rotate(5deg)}}
@media (prefers-reduced-motion: reduce){
  .dsi-sprite,.dsi-dot{animation:none!important}
}
.dsi-detail{display:flex;flex-direction:column;gap:7px;padding:8px 10px 9px;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.3));border-radius:var(--dsw-radius-md, 10px)}
.dsi-detail-head{display:flex;align-items:center;gap:7px;min-width:0}
.dsi-title{font-size:var(--dsh-content-font-size-secondary, 13px);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsi-status{flex:none;font-size:11px;line-height:16px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.3));border-radius:999px;opacity:.85}
.dsi-status[data-state='done']{color:var(--dsw-alias-state-success-primary, #2e9e5b);border-color:currentColor}
.dsi-status[data-state='failed']{color:var(--dsw-alias-state-error-primary, #d34b4b);border-color:currentColor}
.dsi-caption{flex:none;margin-left:auto;font-size:11px;line-height:16px;color:var(--dsw-alias-label-caption, rgba(128,128,128,.8))}
.dsi-section{display:flex;flex-direction:column;gap:3px;min-width:0}
.dsi-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-caption, rgba(128,128,128,.8))}
.dsi-pre{margin:0;padding:0;max-height:200px;overflow:auto;white-space:pre-wrap;word-break:break-word;font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;font-size:12px;line-height:1.55;color:inherit}
.dsi-muted{font-size:12px;line-height:1.55;opacity:.65}
.dsi-error{font-size:12px;line-height:1.55;color:var(--dsw-alias-state-error-primary, #d34b4b);white-space:pre-wrap;word-break:break-word}
.dsi-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.dsi-action{padding:0;border:none;background:none;color:inherit;font:inherit;font-size:12px;line-height:18px;opacity:.75;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.dsi-action:hover{opacity:1}
.dsi-reason{display:flex;flex-direction:column;gap:5px;min-width:0}
.dsi-reason-title{font-size:var(--dsh-content-font-size-secondary, 13px);line-height:20px;font-weight:500}
.dsi-raw{margin:0;max-height:340px;overflow:auto;white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:var(--dsh-content-font-size-secondary, 13px);line-height:1.6;opacity:.82}
`

    const TONE_COLORS = {
      shell: '#d99428',
      read: '#4f9fdc',
      write: '#7a6ff0',
      search: '#2fa79a',
      web: '#a56bd8',
      agent: '#dd6d9d',
      plan: '#43a45d',
      think: '#7d8798',
      other: '#8a929f',
    }

    function toneOf(name) {
      const value = String(name || '').toLowerCase()
      if (/^(bash|pwsh|terminal|shell|run_code|job|exec)/.test(value)) return 'shell'
      if (/^(read|read_image|view|open)/.test(value)) return 'read'
      if (/^(write|edit|apply_patch|str_replace|multiedit|notebook_edit)/.test(value)) return 'write'
      if (/^(grep|glob|search|fs_search|find|ls)/.test(value)) return 'search'
      if (/^(web|http|fetch|browser)/.test(value)) return 'web'
      if (/^(subagent|agent|team|send_message|wait_agent|list_agent)/.test(value)) return 'agent'
      if (/^(todo|goal|plan|task)/.test(value)) return 'plan'
      return 'other'
    }

    function statusOf(block) {
      if (!block) return { key: 'done', state: 'done' }
      if (block.kind === 'tool-result') {
        return block.isError
          ? { key: 'failed', state: 'failed' }
          : { key: 'done', state: 'done' }
      }
      if (block.phase === 'preparing') return { key: 'preparing', state: 'preparing' }
      return { key: 'running', state: 'running' }
    }

    function nameOf(block) {
      if (!block) return ''
      if (block.kind === 'tool-result') {
        if (block.call && block.call.name) return block.call.name
        return block.name || ''
      }
      return block.name || ''
    }

    function callIdOf(block) {
      return block && block.callId ? block.callId : ''
    }

    function argsRawOf(block) {
      if (!block) return ''
      if (block.kind === 'tool-result') return (block.call && block.call.argsRaw) || ''
      return block.phase === 'start' ? block.argsRaw || '' : ''
    }

    function parsedArgs(block) {
      const raw = argsRawOf(block)
      if (!raw) return null
      try {
        return JSON.parse(raw)
      } catch {
        return null
      }
    }

    function prettyArgs(block) {
      const raw = argsRawOf(block)
      if (!raw) return ''
      const value = parsedArgs(block)
      if (value === null) return raw
      try {
        return JSON.stringify(value, null, 2)
      } catch {
        return raw
      }
    }

    function contentText(content) {
      if (!Array.isArray(content)) return ''
      const parts = []
      for (const block of content) {
        if (!block || typeof block !== 'object') continue
        const type = block.type || block.kind
        if (type === 'text') {
          if (typeof block.text === 'string' && block.text) parts.push(block.text)
          continue
        }
        if (type === 'image') {
          parts.push('[image]')
          continue
        }
        try {
          parts.push(JSON.stringify(block))
        } catch {
          /* skip unserializable block */
        }
      }
      return parts.join('\n')
    }

    function resultTextOf(block) {
      if (!block || block.kind !== 'tool-result') return ''
      return contentText(block.content)
    }

    function errorTextOf(block) {
      if (!block || block.kind !== 'tool-result' || !block.isError) return ''
      const error = block.error
      if (!error || typeof error !== 'object') return ''
      const name = typeof error.name === 'string' ? error.name : ''
      const code = typeof error.code === 'string' ? error.code : ''
      const reason = typeof error.reason === 'string' ? error.reason : ''
      if (reason) return name ? name + ' · ' + reason : reason
      if (name && code) return name + ' · ' + code
      return name || code
    }

    function durationOf(block) {
      if (!block || block.kind !== 'tool-result') return ''
      if (typeof block.callTime !== 'number' || !block.callTime) return ''
      if (typeof block.time !== 'number' || !block.time) return ''
      const ms = block.time - block.callTime
      if (ms < 0) return ''
      if (ms < 1000) return String(Math.round(ms)) + 'ms'
      return (ms / 1000).toFixed(1) + 's'
    }

    function fileTargetOf(block) {
      const value = parsedArgs(block)
      if (!value || typeof value !== 'object') return ''
      for (const key of ['file_path', 'filePath', 'notebook_path', 'path']) {
        const candidate = value[key]
        if (typeof candidate === 'string' && candidate.trim() && !/^https?:/i.test(candidate)) return candidate
      }
      return ''
    }

    function trimText(text, limit) {
      if (typeof text !== 'string') return ''
      if (text.length <= limit) return text
      return text.slice(0, limit) + '\n…'
    }

    function basenameOf(path) {
      const value = String(path)
      const index = Math.max(value.lastIndexOf('/'), value.lastIndexOf('\\'))
      return index >= 0 ? value.slice(index + 1) : value
    }

    function firstLine(text) {
      const value = String(text).replace(/\s+/g, ' ').trim()
      return value
    }

    function pickString(args, keys) {
      for (const key of keys) {
        const value = args[key]
        if (typeof value === 'string' && value.trim()) return value
        if (Array.isArray(value)) {
          const parts = value.filter((item) => typeof item === 'string' && item.trim())
          if (parts.length) return parts.join(' ')
        }
      }
      return ''
    }

    /** One-line hint shown after the tool name, mirroring the native row's summary. */
    function summaryOf(block) {
      const args = parsedArgs(block)
      if (!args || typeof args !== 'object') return ''
      let value = pickString(args, ['command', 'cmd'])
      if (!value) {
        const path = pickString(args, ['file_path', 'filePath', 'notebook_path', 'path'])
        if (path) {
          const base = basenameOf(path)
          value = base && !/^https?:/i.test(path) ? base : path
        }
      }
      if (!value) value = pickString(args, ['pattern'])
      if (!value) value = pickString(args, ['queries', 'query'])
      if (!value) value = pickString(args, ['url', 'uri'])
      if (!value) value = pickString(args, ['skill', 'description', 'task', 'objective', 'prompt', 'message', 'status'])
      const line = firstLine(value)
      if (!line) return ''
      return line.length > 48 ? line.slice(0, 47) + '…' : line
    }

    function flattenTool(root) {
      const rows = []
      const walk = (block, depth) => {
        if (!block || rows.length >= 40) return
        rows.push({ block, depth })
        const subCalls = Array.isArray(block.subCalls) ? block.subCalls : []
        for (const child of subCalls) {
          if (rows.length >= 40) break
          walk(child, depth + 1)
        }
      }
      walk(root, 0)
      return rows
    }

    function StyleTag() {
      return h('style', null, CSS)
    }

    function Sprite({ tone, state, size }) {
      const color = TONE_COLORS[tone] || TONE_COLORS.other
      const className = 'dsi-sprite' + (state ? ' is-' + state : '')
      return h('span', { className, style: { width: size, height: size } },
        h('svg', {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('path', { d: 'M12 4.4v2.2', stroke: color, strokeWidth: 1.6, strokeLinecap: 'round' }),
          h('circle', { cx: 12, cy: 3.3, r: 1.15, fill: color }),
          h('rect', { x: 3.6, y: 6.4, width: 16.8, height: 14.4, rx: 5.6, fill: color }),
          h('circle', { cx: 9.2, cy: 12.2, r: 1.75, fill: '#ffffff' }),
          h('circle', { cx: 14.8, cy: 12.2, r: 1.75, fill: '#ffffff' }),
          h('circle', { cx: 9.5, cy: 12.6, r: 0.85, fill: '#1d2230' }),
          h('circle', { cx: 15.1, cy: 12.6, r: 0.85, fill: '#1d2230' }),
          h('path', {
            d: 'M9.6 16.5c1.5 1 3.3 1 4.8 0',
            stroke: '#1d2230',
            strokeWidth: 1.1,
            strokeLinecap: 'round',
            fill: 'none',
          }),
        ),
      )
    }

    function CallChip({ entry, active, onSelect, t }) {
      const block = entry.block
      const status = statusOf(block)
      const name = nameOf(block) || t('tool')
      const callId = callIdOf(block)
      const summary = summaryOf(block)
      const label = summary ? name + ' · ' + summary : name
      return h('span', {
        className: 'dsi-chip-wrap',
        'data-chat-anchor-key': 'call:' + callId,
        'data-chat-call-id': callId,
      },
        h('button', {
          type: 'button',
          className: 'dsi-chip',
          'aria-expanded': active ? 'true' : 'false',
          'aria-label': name + ' · ' + t(status.key),
          title: label + ' · ' + t(status.key),
          onClick: () => onSelect(callId),
        },
          h(Sprite, { tone: toneOf(name), state: status.state, size: entry.depth > 0 ? 18 : 22 }),
          entry.depth > 0 ? h('span', { className: 'dsi-branch' }, '↳') : null,
          h('span', { className: 'dsi-chip-label' }, label),
          h('span', { className: 'dsi-dot', 'data-state': status.state, 'aria-hidden': 'true' }),
        ),
      )
    }

    function CallDetail({ call, t, openFile, inspectCall }) {
      const status = statusOf(call)
      const name = nameOf(call) || t('tool')
      const args = trimText(prettyArgs(call), 4000)
      const result = trimText(resultTextOf(call), 6000)
      const error = errorTextOf(call)
      const duration = durationOf(call)
      const fileTarget = fileTargetOf(call)
      const callId = callIdOf(call)
      const actions = []
      if (typeof inspectCall === 'function' && callId) {
        actions.push(h('button', {
          key: 'inspect',
          type: 'button',
          className: 'dsi-action',
          onClick: () => inspectCall(callId),
        }, t('inspect')))
      }
      if (fileTarget && typeof openFile === 'function') {
        actions.push(h('button', {
          key: 'open',
          type: 'button',
          className: 'dsi-action',
          onClick: () => openFile(fileTarget),
        }, t('openFile')))
      }
      const running = status.state === 'running' || status.state === 'preparing'
      return h('div', {
        className: 'dsi-detail',
        'data-chat-call-id': callId,
      },
        h('div', { className: 'dsi-detail-head' },
          h(Sprite, { tone: toneOf(name), state: status.state, size: 30 }),
          h('span', { className: 'dsi-title' }, name),
          h('span', { className: 'dsi-status', 'data-state': status.state }, t(status.key)),
          duration ? h('span', { className: 'dsi-caption' }, duration) : null,
        ),
        error ? h('div', { className: 'dsi-error' }, error) : null,
        args ? h('div', { className: 'dsi-section' },
          h('div', { className: 'dsi-label' }, t('params')),
          h('pre', { className: 'dsi-pre' }, args),
        ) : null,
        h('div', { className: 'dsi-section' },
          h('div', { className: 'dsi-label' }, t('result')),
          running
            ? h('div', { className: 'dsi-muted' }, t('running') + '…')
            : result
              ? h('pre', { className: 'dsi-pre' }, result)
              : h('div', { className: 'dsi-muted' }, t('noOutput')),
        ),
        actions.length ? h('div', { className: 'dsi-actions' }, actions) : null,
      )
    }

    function ToolStudio({ node, openFile, inspectCall, t }) {
      const tr = typeof t === 'function' ? t : (key) => key
      const [openId, setOpenId] = useState(null)
      const root = node && node.data && node.data.root
      if (!root) return null
      const entries = flattenTool(root)
      if (!entries.length) return null
      const active = entries.find((entry) => callIdOf(entry.block) === openId)
      return h('div', { className: 'dsi-root' },
        h(StyleTag, { key: 'style' }),
        h('div', { className: 'dsi-row' },
          entries.map((entry, index) => h(CallChip, {
            key: callIdOf(entry.block) || String(index),
            entry,
            active: callIdOf(entry.block) === openId,
            t: tr,
            onSelect: (callId) => setOpenId((current) => (current === callId ? null : callId)),
          })),
        ),
        active ? h(CallDetail, {
          key: 'detail',
          call: active.block,
          t: tr,
          openFile,
          inspectCall,
        }) : null,
      )
    }

    function ReasoningStudio({ rawText, text, running, t }) {
      const tr = typeof t === 'function' ? t : (key) => key
      const content = typeof rawText === 'string' && rawText.length
        ? rawText
        : typeof text === 'string' ? text : ''
      return h('div', { className: 'dsi-reason' },
        h(StyleTag, { key: 'style' }),
        h('div', { className: 'dsi-row' },
          h(Sprite, { tone: 'think', state: running ? 'thinking' : '', size: 24 }),
          h('span', { className: 'dsi-reason-title' }, tr('thinking')),
          h('span', { className: 'dsi-caption', style: { marginLeft: '8px' } }, String(content.length) + ' ' + tr('chars')),
        ),
        h('pre', { className: 'dsi-raw' }, content),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-inline-studio: dictionaries')
        // Shadow the whole tool-call subtree: ui-tool registers this key at 0 and
        // SlotCore lets the lower priority win.
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node',
          key: 'tool-call',
          priority: -10,
          locale: NS,
        }, ToolStudio))
        // Priority 50 beats the shipped body (100) but intentionally loses to
        // CoT translation (registered at 0 by the experimental bundle), so the
        // translation toggle survives when that bundle is composed. Disable the
        // bundle if you prefer the sprite body in this profile.
        ctx.slots.inject('conversation.chat.reasoning.body', () => ctx.slots.register({
          name: 'conversation.chat.reasoning.body',
          priority: 50,
          locale: NS,
        }, ReasoningStudio))
      },
    }
  },
})
