window.__ModuleLoader__.load({
  id: '@fictionking/dsh-running-theme',
  factory(require) {
    const React = require('react')
    const ReactDom = require('react-dom')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState } = React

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
      working: '正在深度求索',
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
      themeGroup: '整体',
      themeGroupHint: '拖动某个角色，把它的空闲与干活一起平移、相对位置保持不变；另一套站位错开时以半透明显示。',
      themeDrag: '拖动人物调整站位；点选角色后用 ← ↑ ↓ → 微调（单击 1 像素、Shift 5 像素）',
      themeNudgeLeft: '左移',
      themeNudgeRight: '右移',
      themeNudgeUp: '上移',
      themeNudgeDown: '下移',
      themeScale: '缩放',
      themeFlip: '反转',
      themeBakeHint: '缩放和反转按「空闲 / 干活」分别保存到 theme.json，运行时应用，不改写图片、也不会裁掉角色。',
      themeStations: '角色图',
      themeNoScene: '还没上传背景图',
      themeLocal: '本地主题',
      themeUsing: '使用中',
      themeSaving: '保存中…',
      themeFailed: '保存失败',
      themeNeedName: '先填主题名称',
      themeNeedScene: '先上传背景图',
      themeEdit: '编辑',
      themeCopyEdit: '复制并编辑',
      themePreparing: '准备中…',
      themeDemo: '演示',
      themeStop: '停止',
      themeUse: '使用',
      themeClose: '关闭',
      themePick: '选择主题',
      themeDescEmpty: '暂无介绍',
      themeDelete: '删除',
      themeDeleteConfirm: '确认删除',
      themeDeleteFailed: '删除失败',
      themeListFailed: '主题列表没能从宿主读出来，现在只显示内置默认主题',
      themeRetry: '重试',
      'station.think': '思考',
      'station.shell': '命令',
      'station.read': '文件',
      'station.write': '写入',
      'station.search': '搜索',
      'station.web': '网络',
      'station.agent': '代理',
      'station.plan': '计划',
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
      working: 'Working',
      theme: 'Theme',
      themeCurrent: 'Current theme',
      themeChange: 'Change theme',
      themeNew: 'New theme',
      themeBack: 'Back',
      themeSave: 'Save & use',
      themeName: 'Name',
      themeDesc: 'Description',
      themeBackground: 'Background',
      themeIdle: 'Idle',
      themeWork: 'Working',
      themeHead: 'Avatar',
      themePositions: 'Positions',
      themeGroup: 'Both',
      themeGroupHint: 'Drag a character to move its idle and working poses together; relative spacing is kept. Offset opposite-phase slots show as translucent.',
      themeDrag: 'Drag a character to move it; select one and use ← ↑ ↓ → to nudge (1 px, Shift 5 px)',
      themeNudgeLeft: 'Move left',
      themeNudgeRight: 'Move right',
      themeNudgeUp: 'Move up',
      themeNudgeDown: 'Move down',
      themeScale: 'Scale',
      themeFlip: 'Flip',
      themeBakeHint: 'Scale and flip are saved per idle/work image in theme.json and applied at runtime — the images are not rewritten, and nobody gets cropped.',
      themeStations: 'Station art',
      themeNoScene: 'No background yet',
      themeLocal: 'Local',
      themeUsing: 'In use',
      themeSaving: 'Saving…',
      themeFailed: 'Save failed',
      themeNeedName: 'Name the theme first',
      themeNeedScene: 'Upload a background first',
      themeEdit: 'Edit',
      themeCopyEdit: 'Copy & edit',
      themePreparing: 'Preparing…',
      themeDemo: 'Demo',
      themeStop: 'Stop',
      themeUse: 'Use',
      themeClose: 'Close',
      themePick: 'Choose theme',
      themeDescEmpty: 'No description',
      themeDelete: 'Delete',
      themeDeleteConfirm: 'Confirm delete',
      themeDeleteFailed: 'Delete failed',
      themeListFailed: 'The host did not return the theme list, so only the built-in default is shown',
      themeRetry: 'Retry',
      'station.think': 'Thinking',
      'station.shell': 'Shell',
      'station.read': 'Files',
      'station.write': 'Write',
      'station.search': 'Search',
      'station.web': 'Web',
      'station.agent': 'Agents',
      'station.plan': 'Plan',
    }

    const CSS = `
.dsi-root{display:flex;flex-direction:column;gap:6px;min-width:0}
.dsi-row{display:flex;align-items:center;flex-wrap:wrap;gap:2px;min-height:26px;row-gap:4px}
.dsi-chip-wrap{display:inline-flex;flex:none;max-width:260px}
.dsi-chip{display:inline-flex;align-items:center;gap:5px;max-width:260px;padding:1px 8px 1px 2px;border:1px solid transparent;border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer;line-height:1;overflow:hidden}
.dsi-chip:hover{border-color:var(--dsw-alias-border-l2, rgba(128,128,128,.35))}
.dsi-chip[aria-expanded='true']{border-color:var(--dsw-alias-border-l2, rgba(128,128,128,.55))}
.dsi-chip-label{font-size:var(--dsh-content-font-size-secondary, 13px);line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsi-dot{flex:none;width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-state-idle-primary, rgba(128,128,128,.6))}
.dsi-dot[data-state='done']{background:var(--dsw-alias-state-success-primary, #2e9e5b)}
.dsi-dot[data-state='failed']{background:var(--dsw-alias-state-error-primary, #d34b4b)}
.dsi-dot[data-state='running'],.dsi-dot[data-state='preparing']{background:var(--dsw-alias-brand-primary, #4f7cff);animation:dsi-blink 1.2s ease-in-out infinite}
.dsi-branch{flex:none;font-size:11px;opacity:.45;margin-right:-2px}
.dsi-sprite{display:inline-flex;flex:none;align-items:flex-end;justify-content:center;transform-origin:50% 85%}
.dsi-npc{display:block;width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none;pointer-events:none}
.dsi-avatar{display:inline-flex;flex:none;align-items:center;justify-content:center;border-radius:50%;overflow:hidden;box-sizing:border-box}
.dsi-avatar-img{display:block;width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none;pointer-events:none}
.dsi-avatar.is-running{animation:dsi-bob 1.05s ease-in-out infinite}
.dsi-avatar.is-preparing,.dsi-avatar.is-thinking{animation:dsi-pulse 1.4s ease-in-out infinite}
.dsi-avatar.is-failed{animation:dsi-shake .42s ease-in-out 2}
.dsi-sprite.is-running{animation:dsi-bob 1.05s ease-in-out infinite}
.dsi-sprite.is-preparing,.dsi-sprite.is-thinking{animation:dsi-pulse 1.4s ease-in-out infinite}
.dsi-sprite.is-failed{animation:dsi-shake .42s ease-in-out 2}
@keyframes dsi-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes dsi-pulse{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes dsi-blink{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes dsi-shake{0%,100%{transform:translateX(0) rotate(0)}25%{transform:translateX(-2px) rotate(-5deg)}75%{transform:translateX(2px) rotate(5deg)}}
@media (prefers-reduced-motion: reduce){
  .dsi-sprite,.dsi-avatar,.dsi-dot{animation:none!important}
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
[data-chat-running][data-dsi-running]{display:block!important;min-height:0}
/* 运行行同一时间只归一个插件。dsh-theme-eva 的「运行提示」开启时会写
   data-eva-running，并用
   [data-chat-running][data-eva-running]>:not([data-eva-running-status]):not([role="status"])
   （0,4,0，!important）隐藏所有直接子节点；此时场景整体让位，也**不再**反过来藏
   EVA 的电源计时条。关掉「运行提示」后该属性消失，下面的规则重新生效，
   场景回到这一行。 */
[data-chat-running][data-dsi-running]:not([data-eva-running])>*:not([data-dsi-running-body]){display:none!important}
[data-chat-running]:not([data-eva-running])>.dsi-running-main{display:block!important}
[data-chat-running][data-eva-running]>.dsi-running-main{display:none!important}
.dsi-modal-backdrop{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.45)}
.dsi-modal{width:min(1080px, 96vw);max-height:88vh;overflow:auto;display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:14px;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.3));background:var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1, #202024));color:var(--dsw-alias-label-primary, inherit);box-shadow:0 18px 60px rgba(0,0,0,.35)}
.dsi-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.dsi-theme-list{display:flex;flex-direction:column;gap:18px}
.dsi-theme-row{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.25));border-radius:12px}
.dsi-theme-row[data-active='true']{border-color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-theme-row-bar{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.dsi-theme-row-title{display:flex;flex-direction:column;gap:2px}
.dsi-theme-row-desc{margin:0;font-size:12px;opacity:.65;line-height:1.5}
.dsi-theme-demo-label{position:absolute;top:6px;left:8px;font-size:11px;line-height:16px;padding:0 8px;border-radius:999px;background:rgba(0,0,0,.62);color:#fff;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.35)}
.dsi-theme-page{display:flex;flex-direction:column;gap:12px;font-size:var(--dsh-content-font-size-secondary, 13px);line-height:1.5}
.dsi-theme-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsi-theme-name{font-weight:600}
.dsi-theme-summary{font-size:12px;opacity:.75}
.dsi-theme-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsi-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.3));background:transparent;color:inherit;font:inherit;line-height:1.2;padding:5px 10px;border-radius:8px;cursor:pointer}
.dsi-btn:hover{border-color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-btn.is-danger{color:var(--dsw-alias-state-error-primary, #d34b4b);border-color:currentColor}
.dsi-btn.is-primary{border-color:var(--dsw-alias-brand-primary, #4f7cff);color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-btn.is-active{background:var(--dsw-alias-bg-layer-2, rgba(128,128,128,.12));border-color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-btn:disabled{opacity:.5;cursor:default}
.dsi-theme-preview{position:relative;width:100%;overflow:hidden;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.25));border-radius:10px;background:var(--dsw-alias-bg-layer-1, rgba(128,128,128,.05))}
.dsi-theme-preview.is-compact{pointer-events:none}
.dsi-theme-preview-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:fill}
.dsi-theme-preview-npc{position:absolute;transform:translateX(-50%);pointer-events:none;line-height:0}
.dsi-theme-preview-npc img{display:block;height:100%;width:auto;transform-origin:50% 100%}
.dsi-theme-preview-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.4}
.dsi-theme-grid{display:grid;grid-template-columns:repeat(auto-fill, minmax(220px, 1fr));gap:10px}
.dsi-theme-card{display:flex;flex-direction:column;gap:4px;padding:8px;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.25));border-radius:10px}
.dsi-theme-card-main{appearance:none;border:0;background:none;color:inherit;font:inherit;text-align:left;padding:0;cursor:pointer;display:flex;flex-direction:column;gap:6px;min-width:0}
.dsi-theme-edit{align-self:flex-start;margin-top:4px}
.dsi-theme-card[data-active='true']{border-color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-theme-card-name{font-weight:600;font-size:12px}
.dsi-theme-card-meta{font-size:11px;opacity:.6}
.dsi-theme-editor{display:flex;flex-direction:column;gap:10px}
.dsi-field{display:flex;flex-direction:column;gap:4px;font-size:12px}
.dsi-input{font:inherit;color:inherit;background:transparent;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.3));border-radius:8px;padding:6px 8px;outline:none}
.dsi-input:focus{border-color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-input:disabled{opacity:.5}
.dsi-hint{font-size:11px;opacity:.55}
.dsi-file-pick{display:flex;align-items:center;gap:6px;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.25));border-radius:8px;padding:3px 6px;cursor:pointer;font-size:11px;min-width:0}
.dsi-file-pick:hover{border-color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-file-input{display:none}
.dsi-file-thumb{width:26px;height:26px;object-fit:contain;flex:none;border-radius:6px}
.dsi-file-empty{width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;flex:none;opacity:.4;border:1px dashed var(--dsw-alias-border-l2, rgba(128,128,128,.3));border-radius:6px}
.dsi-file-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsi-tone-grid{display:flex;flex-direction:column;gap:6px}
.dsi-tone-row{display:grid;grid-template-columns:56px repeat(3, minmax(0, 1fr)) 66px 30px;gap:8px;align-items:center}
.dsi-scale{width:100%;min-width:0;padding:3px 4px;font-size:11px;text-align:center}
.dsi-flip{width:30px;padding:3px 0;font-size:12px;line-height:16px;text-align:center}
.dsi-tone-name{font-weight:600;font-size:12px}
.dsi-pos-tabs{display:flex;gap:6px}
.dsi-position{position:relative;width:100%;overflow:hidden;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.25));border-radius:10px;background:var(--dsw-alias-bg-layer-1, rgba(128,128,128,.05));touch-action:none}
.dsi-position-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}
.dsi-position-npc{position:absolute;transform:translateX(-50%);height:20%;cursor:grab;touch-action:none;border-radius:6px}
.dsi-position-npc:focus-visible{outline:2px solid var(--dsw-alias-brand-primary, #4f7cff);outline-offset:2px}
.dsi-position-npc.is-selected{outline:2px solid var(--dsw-alias-brand-primary, #4f7cff);outline-offset:2px}
.dsi-position-npc.is-ghost{opacity:.45;cursor:grab}
.dsi-nudge{display:flex;flex-direction:column;gap:6px}
.dsi-nudge-keys{display:flex;justify-content:center;gap:6px}
.dsi-nudge-btn{width:34px;padding:3px 0;text-align:center;font-size:13px;line-height:16px}
.dsi-position-npc img{height:100%;width:auto;display:block;pointer-events:none;transform-origin:50% 100%}
.dsi-position-fallback{display:inline-flex;align-items:center;justify-content:center;padding:2px 6px;border-radius:999px;border:1px dashed currentColor;font-size:10px;opacity:.7}
.dsi-theme-error{color:var(--dsw-alias-state-error-primary, #d34b4b);font-size:12px}
.dsi-scene{position:relative;width:100%;aspect-ratio:1600/312;overflow:hidden}
.dsi-scene-bg{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:fill;pointer-events:none;user-select:none;-webkit-user-drag:none}
.dsi-scene-npc{position:absolute;transform:translateX(-50%);aspect-ratio:1;display:flex;align-items:flex-end;justify-content:center}
.dsi-scene-npc::after{content:'';position:absolute;left:50%;bottom:1px;width:56%;height:7%;transform:translateX(-50%);border-radius:50%;background:rgba(20,16,24,.16);filter:blur(1px);pointer-events:none}
.dsi-scene-npc[data-active='true']{transform:translateX(-50%)}
.dsi-scene-img{height:100%;width:auto;display:block;pointer-events:none;user-select:none;-webkit-user-drag:none;transform-origin:50% 100%}
.dsi-think-avatar{width:16px;height:16px;border-radius:50%;display:block;flex:none}
.dsi-process-avatar{width:100%;height:100%;border-radius:50%;display:block;object-fit:contain}
[data-dsi-native-process]{display:none!important}
[data-dsi-native-think]{display:none!important}
.dsi-running-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:3px 0;min-height:58px;font-size:var(--dsh-content-font-size-secondary, 13px);line-height:20px}
.dsi-station{display:inline-flex;align-items:center;gap:5px;padding:3px 8px 3px 3px;border:1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.28));border-radius:12px;opacity:.55;transition:opacity .18s ease,border-color .18s ease,background .18s ease}
.dsi-station[data-idle='true']:not([data-active='true']){opacity:.45}
.dsi-station[data-active='true']{opacity:1;border-color:var(--dsw-alias-brand-primary, #4f7cff)}
.dsi-station-label{white-space:nowrap}
.dsi-station-count{flex:none;font-size:11px;line-height:14px;opacity:.55;font-variant-numeric:tabular-nums}
.dsi-station-clock{margin-left:auto;flex:none;font-size:11px;line-height:16px;color:var(--dsw-alias-label-caption, rgba(128,128,128,.8));font-variant-numeric:tabular-nums}
.dsi-visually-hidden{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
@media (prefers-reduced-motion: reduce){
  .dsi-station{transition:none}
}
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
      // Unknown tools (MCP calls included) run at the command workstation.
      return 'shell'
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

    const NPC_TONES = ['think', 'shell', 'read', 'write', 'search', 'web', 'agent', 'plan']

    function assetUrl(relative) {
      try {
        return typeof require.asset === 'function'
          ? require.asset('plugins/@fictionking/dsh-running-theme/assets/' + relative)
          : ''
      } catch {
        return ''
      }
    }

    // Inline mirror of assets/themes/cozy-town/theme.json. Used before the
    // registry arrives, and in tests/previews that cannot fetch.
    // The Host re-encodes every uploaded image to WebP, so themes created in
    // the UI must point their manifest at .webp files.
    const USER_THEME_ASSETS = {
      idle: 'idle/{tone}.webp',
      work: 'work/{tone}.webp',
      head: 'heads/{tone}.webp',
      headWork: 'heads/{tone}.webp',
    }

    const FALLBACK_MANIFEST = {
      name: { zh: '小镇工坊', en: 'Cozy Town' },
      description: { zh: '8 位小镇居民在商店街上班。', en: 'Eight townsfolk work along a cozy shop street.' },
      scene: 'scene.webp',
      aspect: 5.128,
      assets: {
        idle: 'idle/{tone}.webp',
        work: 'work/{tone}.webp',
        head: 'heads/{tone}.png',
        headWork: 'heads/{tone}.png',
      },
      slots: {
        idle: {
          think: { left: 7, bottom: 8, height: 40 },
          shell: { left: 19, bottom: 8, height: 40 },
          read: { left: 31, bottom: 8, height: 40 },
          write: { left: 43, bottom: 8, height: 40 },
          search: { left: 55, bottom: 8, height: 40 },
          web: { left: 67, bottom: 8, height: 40 },
          agent: { left: 79, bottom: 8, height: 40 },
          plan: { left: 91, bottom: 8, height: 40 },
        },
        work: {
          think: { left: 7, bottom: 8, height: 40 },
          shell: { left: 19, bottom: 8, height: 40 },
          read: { left: 31, bottom: 8, height: 40 },
          write: { left: 43, bottom: 8, height: 40 },
          search: { left: 55, bottom: 8, height: 40 },
          web: { left: 67, bottom: 8, height: 40 },
          agent: { left: 79, bottom: 8, height: 40 },
          plan: { left: 91, bottom: 8, height: 40 },
        },
      },
    }

    const DEFAULT_THEME = {
      id: 'cozy-town',
      kind: 'builtin',
      base: 'themes/cozy-town/',
      manifest: FALLBACK_MANIFEST,
    }

    const THEME_PREF_KEY = 'dsh-running-theme:theme'

    const themeListeners = new Set()
    let themeState = { themes: [DEFAULT_THEME], active: DEFAULT_THEME, ready: false, error: '' }
    // Repaint hooks registered by the DOM decorators below; declared here so the
    // bundle also runs as a module (strict mode) instead of relying on globals.
    let thinkPainter = null
    let processPainter = null

    function getThemeState() {
      return themeState
    }

    function getTheme() {
      return themeState.active
    }

    function themeLabel(theme) {
      const manifest = theme.manifest || {}
      let lang = 'en'
      try {
        lang = String(navigator.language || 'en').split('-')[0]
      } catch {
        /* keep English */
      }
      const pick = (map) => {
        if (!map || typeof map !== 'object') return ''
        return map[lang] || map.en || map.zh || Object.values(map).find((value) => typeof value === 'string') || ''
      }
      const name = pick(manifest.name)
      const description = pick(manifest.description)
      return description ? name + ' · ' + description : name
    }

    function emitTheme() {
      for (const listener of themeListeners) listener()
      if (thinkPainter !== null) thinkPainter()
      if (processPainter !== null) processPainter()
    }

    function setThemeState(next) {
      themeState = next
      if (next.active) preloadTheme(next.active)
      emitTheme()
    }

    function setActiveTheme(id) {
      const theme = themeState.themes.find((value) => value.id === id)
      if (!theme) return false
      try {
        localStorage.setItem(THEME_PREF_KEY, id)
      } catch {
        /* private mode */
      }
      setThemeState({ ...themeState, active: theme, ready: true })
      return true
    }

    function useTheme() {
      return React.useSyncExternalStore(
        (listener) => {
          themeListeners.add(listener)
          return () => themeListeners.delete(listener)
        },
        getTheme,
        getTheme,
      )
    }

    function useThemeState() {
      return React.useSyncExternalStore(
        (listener) => {
          themeListeners.add(listener)
          return () => themeListeners.delete(listener)
        },
        getThemeState,
        getThemeState,
      )
    }

    let preloadedTheme = ''
    function preloadTheme(theme) {
      if (typeof Image !== 'function' || theme.id === preloadedTheme) return
      preloadedTheme = theme.id
      const urls = [themeScene(theme)]
      for (const tone of NPC_TONES) {
        urls.push(
          themeImage(theme, 'idle', tone),
          themeImage(theme, 'work', tone),
          themeImage(theme, 'head', tone),
          themeImage(theme, 'headWork', tone),
        )
      }
      for (const url of urls) {
        if (!url) continue
        try {
          const image = new Image()
          image.decoding = 'async'
          image.src = url
        } catch {
          /* preload is best effort */
        }
      }
    }

    function themePath(theme, relative) {
      if (!relative) return ''
      const suffix = theme.rev ? '?v=' + encodeURIComponent(theme.rev) : ''
      if (theme.kind === 'user') return theme.base + relative + suffix
      return assetUrl(theme.base + relative + suffix)
    }

    function themeImage(theme, kind, tone) {
      const manifest = theme.manifest || {}
      const assets = manifest.assets || FALLBACK_MANIFEST.assets
      const pattern = assets[kind] || FALLBACK_MANIFEST.assets[kind]
      return pattern ? themePath(theme, pattern.replaceAll('{tone}', tone)) : ''
    }

    function themeScene(theme) {
      return themePath(theme, (theme.manifest && theme.manifest.scene) || 'scene.webp')
    }

    function themeUrls(theme) {
      const urls = { scene: themeScene(theme) }
      for (const tone of NPC_TONES) {
        urls[tone + '.idle'] = themeImage(theme, 'idle', tone)
        urls[tone + '.work'] = themeImage(theme, 'work', tone)
        urls[tone + '.head'] = themeImage(theme, 'head', tone)
        urls[tone + '.headWork'] = themeImage(theme, 'headWork', tone)
      }
      return urls
    }

    function themeSlot(theme, tone, active) {
      const slots = (theme.manifest && theme.manifest.slots) || FALLBACK_MANIFEST.slots
      return (active ? slots.work : slots.idle)?.[tone]
        || slots.idle?.[tone]
        || FALLBACK_MANIFEST.slots.idle[tone]
    }

    /** Per-station, per-phase appearance overrides stored in theme.json (`npc`). */
    function themeNpc(theme, tone, phase) {
      const row = ((theme.manifest && theme.manifest.npc) || {})[tone] || {}
      const config = row[phase === 'work' ? 'work' : 'idle'] || row
      const scale = Number(config.scale)
      return {
        scale: Number.isFinite(scale) && scale > 0 ? Math.min(3, Math.max(0.3, scale)) : 1,
        flip: config.flip === true,
      }
    }

    /** Mirroring is a negative X scale; Y keeps the zoom so the sprite does not flip. */
    function npcTransform(npc, centered) {
      const x = npc.flip ? -npc.scale : npc.scale
      return (centered ? 'translateX(-50%) ' : '') + 'scale(' + x + ', ' + npc.scale + ')'
    }

    // Slots are percentages in theme.json. Six decimals keep a one-pixel move
    // exact in the editor and still sub-0.0001 px when the scene is scaled up
    // for the running banner (an 8K-wide scene is only ~1498 px tall).
    function roundSlot(value) {
      return Math.round(value * 1000000) / 1000000
    }

    // Percentages resolve against the padding box of the positioning canvas,
    // not its border box; measuring the border box would make a 1 px step
    // slightly short (the canvas has a 1 px border on each side).
    function positionBox(frame) {
      const rect = frame.getBoundingClientRect()
      if (!rect || !rect.width || !rect.height) return null
      let left = rect.left
      let top = rect.top
      let width = rect.width
      let height = rect.height
      try {
        const view = typeof window !== 'undefined' ? window : null
        const style = view && typeof view.getComputedStyle === 'function'
          ? view.getComputedStyle(frame)
          : null
        if (style) {
          const borderLeft = parseFloat(style.borderLeftWidth) || 0
          const borderRight = parseFloat(style.borderRightWidth) || 0
          const borderTop = parseFloat(style.borderTopWidth) || 0
          const borderBottom = parseFloat(style.borderBottomWidth) || 0
          left += borderLeft
          top += borderTop
          width -= borderLeft + borderRight
          height -= borderTop + borderBottom
        }
      } catch {
        /* no computed style available: use the raw rect */
      }
      if (width <= 0 || height <= 0) return null
      return { left, top, width, height, right: left + width, bottom: top + height }
    }

    function swapImageExtension(url) {
      if (!url) return ''
      if (/\.webp$/i.test(url)) return url.replace(/\.webp$/i, '.png')
      if (/\.png$/i.test(url)) return url.replace(/\.png$/i, '.webp')
      return ''
    }

    function blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const text = String(reader.result)
          const comma = text.indexOf(',')
          resolve(comma < 0 ? '' : text.slice(comma + 1))
        }
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
      })
    }

    async function webpBlob(blob) {
      if (!blob || blob.type === 'image/webp') return blob
      if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return blob
      try {
        const bitmap = await createImageBitmap(blob)
        const canvas = document.createElement('canvas')
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const context = canvas.getContext('2d')
        if (context === null) return blob
        context.drawImage(bitmap, 0, 0)
        const converted = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92))
        return converted || blob
      } catch {
        return blob
      }
    }

    async function fetchThemeCatalog() {
      if (typeof fetch !== 'function') return { list: [], active: '', error: 'no fetch' }
      try {
        const response = await fetch('/inline-studio/registry', { cache: 'no-store' })
        if (!response.ok) return { list: [], active: '', error: 'HTTP ' + response.status }
        const registry = await response.json()
        const rev = String(registry.rev || '')
        const list = Object.entries(registry.themes || {}).map(([id, entry]) => ({
          id,
          kind: entry.kind === 'user' ? 'user' : 'builtin',
          base: entry.base,
          rev,
          manifest: entry.manifest,
        }))
        return { list, active: registry.active || '', error: '' }
      } catch (error) {
        return { list: [], active: '', error: error instanceof Error ? error.message : String(error) }
      }
    }

    function themesFromRegistry(registry) {
      if (!registry || !registry.themes) return []
      const rev = String(registry.rev || '')
      return Object.entries(registry.themes).map(([id, entry]) => ({
        id,
        kind: entry.kind === 'user' ? 'user' : 'builtin',
        base: entry.base,
        rev,
        manifest: entry.manifest,
      }))
    }

    async function saveThemeToHost(id, manifest, files) {
      const encoded = {}
      for (const [key, blob] of Object.entries(files)) {
        if (!blob) continue
        encoded[key] = await blobToBase64(await webpBlob(blob))
      }
      const response = await fetch('/inline-studio/themes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id, manifest, files: encoded }),
      })
      if (!response.ok) throw new Error('theme save failed')
      return response.json()
    }

    let catalogRequested = false
    function loadThemes() {
      if (catalogRequested) return
      catalogRequested = true
      fetchThemeCatalog()
        .then((catalog) => {
          const themes = []
          for (const theme of catalog.list) themes.push(theme)
          if (!themes.some((theme) => theme.id === DEFAULT_THEME.id)) themes.unshift(DEFAULT_THEME)
          let preference = ''
          try {
            preference = localStorage.getItem(THEME_PREF_KEY) || ''
          } catch {
            /* private mode */
          }
          const active = themes.find((theme) => theme.id === preference)
            || themes.find((theme) => theme.id === catalog.active)
            || DEFAULT_THEME
          setThemeState({ themes, active, ready: true, error: catalog.error || '' })
        })
        .catch(() => {})
    }

    async function refreshThemes() {
      const catalog = await fetchThemeCatalog()
      if (!catalog.list.length) {
        setThemeState({ ...themeState, ready: true, error: catalog.error || 'empty' })
        return
      }
      const themes = []
      for (const theme of catalog.list) themes.push(theme)
      if (!themes.some((theme) => theme.id === DEFAULT_THEME.id)) themes.unshift(DEFAULT_THEME)
      const current = themeState.active
      const active = themes.find((theme) => theme.id === current.id)
        || themes.find((theme) => theme.id === catalog.active)
        || DEFAULT_THEME
      setThemeState({ themes, active, ready: true, error: '' })
    }

    function SpriteFallback({ tone, size }) {
      const color = TONE_COLORS[tone] || TONE_COLORS.shell
      return h('svg', {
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
      )
    }

    function Sprite({ tone, state, size }) {
      const theme = useTheme()
      const className = 'dsi-sprite' + (state ? ' is-' + state : '')
      const active = state === 'running' || state === 'preparing' || state === 'thinking'
      const work = themeImage(theme, 'work', tone)
      const primary = active && work ? work : themeImage(theme, 'idle', tone)
      const [fallback, setFallback] = useState('')
      const [failed, setFailed] = useState(false)
      useEffect(() => {
        setFallback('')
        setFailed(false)
      }, [primary])
      const url = fallback || primary
      if (url && !failed) {
        return h('span', { className, style: { width: size, height: size } },
          h('img', {
            className: 'dsi-npc',
            src: url,
            width: size,
            height: size,
            alt: '',
            draggable: false,
            decoding: 'async',
            onError: () => {
              const alternate = swapImageExtension(primary)
              if (!fallback && alternate) setFallback(alternate)
              else setFailed(true)
            },
          }),
        )
      }
      return h('span', { className, style: { width: size, height: size } },
        h(SpriteFallback, { tone, size }),
      )
    }

    function Avatar({ tone, size, state }) {
      const [failed, setFailed] = useState(false)
      const theme = useTheme()
      const className = 'dsi-avatar' + (state ? ' is-' + state : '')
      const style = { width: size, height: size }
      const active = state === 'running' || state === 'preparing' || state === 'thinking'
      const work = themeImage(theme, 'headWork', tone)
      const primary = active && work ? work : themeImage(theme, 'head', tone)
      const [fallback, setFallback] = useState('')
      useEffect(() => {
        setFallback('')
        setFailed(false)
      }, [primary])
      const url = fallback || primary
      if (url && !failed) {
        return h('span', { className, style },
          h('img', {
            className: 'dsi-avatar-img',
            src: url,
            alt: '',
            draggable: false,
            decoding: 'async',
            onError: () => {
              const alternate = swapImageExtension(primary)
              if (!fallback && alternate) setFallback(alternate)
              else setFailed(true)
            },
          }),
        )
      }
      return h('span', {
        className,
        style: { ...style, background: (TONE_COLORS[tone] || TONE_COLORS.shell) + '26' },
      }, h(SpriteFallback, { tone, size: Math.round(size * 0.78) }))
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
          h(Avatar, { tone: toneOf(name), state: status.state, size: 16 }),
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
          h(Avatar, { tone: toneOf(name), state: status.state, size: 44 }),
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
          h(Avatar, { tone: 'think', state: running ? 'thinking' : '', size: 36 }),
          h('span', { className: 'dsi-reason-title' }, tr('thinking')),
          h('span', { className: 'dsi-caption', style: { marginLeft: '8px' } }, String(content.length) + ' ' + tr('chars')),
        ),
        h('pre', { className: 'dsi-raw' }, content),
      )
    }

    // Always-on workstations, in a stable left-to-right order.
    const STATION_ORDER = ['think', 'shell', 'read', 'write', 'search', 'web', 'agent', 'plan']

    function openTurnOf(snapshot) {
      const turns = snapshot && snapshot.timeline ? snapshot.timeline.turns : undefined
      if (!turns || typeof turns.values !== 'function') return undefined
      let open
      for (const turn of turns.values()) {
        if (turn && turn.status === 'open') open = turn
      }
      return open
    }

    function collectStations(snapshot, turnNumber) {
      const stations = new Map()
      const nodes = snapshot && snapshot.nodes && typeof snapshot.nodes.values === 'function'
        ? snapshot.nodes.values()
        : []
      for (const node of nodes) {
        if (!node || node.kind !== 'tool-call') continue
        const root = node.data && node.data.root
        if (!root) continue
        const locationTurn = node.location && node.location.turn && typeof node.location.turn.turn === 'number'
          ? node.location.turn.turn
          : undefined
        const blockTurn = typeof root.turn === 'number' ? root.turn : undefined
        const nodeTurn = locationTurn !== undefined ? locationTurn : blockTurn
        if (turnNumber !== undefined && nodeTurn !== turnNumber) continue
        const name = nameOf(root)
        const tone = toneOf(name)
        const running = !('kind' in root)
        const time = typeof root.time === 'number' ? root.time : 0
        const current = stations.get(tone)
        if (current) {
          current.count += 1
          current.running = current.running || running
          if (running || time >= current.time) {
            current.name = name
            current.time = time
          }
        } else {
          stations.set(tone, { tone, name, running, time, count: 1 })
        }
      }
      const list = STATION_ORDER.map((tone) => {
        const found = stations.get(tone)
        return {
          tone,
          name: found ? found.name : '',
          count: found ? found.count : 0,
          running: found ? found.running : false,
        }
      })
      // With no tool in flight the model itself is the workstation at work.
      if (!list.some((station) => station.running)) {
        list.find((station) => station.tone === 'think').running = true
      }
      return list
    }

    function formatClock(startTime, now) {
      const total = Math.max(0, Math.floor((now - startTime) / 1000))
      const minutes = Math.floor(total / 60)
      const seconds = total % 60
      return minutes > 0 ? minutes + ':' + String(seconds).padStart(2, '0') : total + 's'
    }

    /**
     * Mount a body inside this Chat view's running row so the banner replaces
     * its text. The anchor lives in this view's composer dock; looking up the
     * row inside its own Conversation root keeps side-by-side Chat views
     * (e.g. the side conversation tab) from fighting over the first row.
     */
    function useRunningHost(anchorRef) {
      const [mount, setMount] = useState(null)
      useEffect(() => {
        if (typeof document === 'undefined') return undefined
        let current = null
        const attach = (host) => {
          if (current !== null) {
            current.host.removeAttribute('data-dsi-running')
            if (current.body.parentNode === current.host) current.host.removeChild(current.body)
            current = null
          }
          if (!host || host.hasAttribute('data-holding')) {
            setMount(null)
            return
          }
          const body = document.createElement('div')
          body.className = 'dsi-running-main'
          body.setAttribute('data-dsi-running-body', '')
          host.setAttribute('data-dsi-running', '')
          host.appendChild(body)
          current = { host, body }
          setMount(body)
        }
        const findHost = () => {
          const anchor = anchorRef.current
          if (!anchor || !anchor.isConnected) return null
          const scope = anchor.closest('[data-conversation-content]')
          if (!scope) return null
          return scope.querySelector('[data-chat-running]:not([data-holding])')
        }
        const check = () => {
          const host = findHost()
          if (current !== null && host === current.host && current.body.isConnected) return
          attach(host)
        }
        check()
        const Observer = typeof MutationObserver === 'function' ? MutationObserver : undefined
        const observer = Observer === undefined ? undefined : new Observer(check)
        if (observer !== undefined) {
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-holding'],
          })
        }
        return () => {
          if (observer !== undefined) observer.disconnect()
          attach(null)
        }
      }, [anchorRef])
      return mount
    }

    function SceneNpc({ tone, state }) {
      const [failed, setFailed] = useState(false)
      const theme = useTheme()
      const active = state === 'running' || state === 'thinking'
      const phase = active ? 'work' : 'idle'
      const work = themeImage(theme, 'work', tone)
      const url = active && work ? work : themeImage(theme, 'idle', tone)
      if (url && !failed) {
        return h('img', {
          className: 'dsi-scene-img',
          src: url,
          alt: '',
          draggable: false,
          decoding: 'async',
          style: { transform: npcTransform(themeNpc(theme, tone, phase), false), transformOrigin: '50% 100%' },
          onError: () => setFailed(true),
        })
      }
      return h(SpriteFallback, { tone, size: 44 })
    }

    const PROCESS_TONES = {
      thinking: 'think',
      read: 'read',
      readImage: 'read',
      write: 'write',
      edit: 'write',
      search: 'search',
      commands: 'shell',
      code: 'shell',
      webSearch: 'web',
      webFetch: 'web',
      subagents: 'agent',
      plan: 'plan',
      questions: 'plan',
      tools: 'shell',
    }

    /** Replace the collapsed process-group activity icon with the matching avatar. */
    function decorateProcessIcons() {
      if (typeof document === 'undefined' || !themeImage(getTheme(), 'head', 'think')) return undefined
      let frame = 0
      const paint = () => {
        frame = 0
        for (const header of document.querySelectorAll('[data-process-activity]')) {
          const icon = header.querySelector('[data-step-process-icon]')
          if (icon === null) continue
          const tone = PROCESS_TONES[header.getAttribute('data-process-activity') || 'thinking'] || 'think'
          const url = themeImage(getTheme(), 'head', tone)
          if (!url) continue
          const svg = icon.querySelector('svg')
          if (svg !== null && !svg.hasAttribute('data-dsi-native-process')) {
            svg.setAttribute('data-dsi-native-process', '')
          }
          let avatar = icon.querySelector('.dsi-process-avatar')
          if (avatar === null) {
            avatar = document.createElement('img')
            avatar.className = 'dsi-process-avatar'
            avatar.alt = ''
            avatar.draggable = false
            icon.insertBefore(avatar, icon.firstChild)
          }
          if (avatar.getAttribute('src') !== url) avatar.setAttribute('src', url)
        }
      }
      const schedule = () => {
        if (frame !== 0) return
        frame = typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame(paint)
          : setTimeout(paint, 16)
      }
      paint()
      processPainter = paint
      const observer = new MutationObserver(schedule)
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-process-activity'],
      })
      return () => {
        if (processPainter === paint) processPainter = null
        observer.disconnect()
        if (frame === 0) return
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
        else clearTimeout(frame)
      }
    }

    /** Decorate the shipped reasoning rows (assistant-step) with the think avatar. */
    function decorateThinkRows() {
      if (typeof document === 'undefined' || !themeImage(getTheme(), 'head', 'think')) return undefined
      let frame = 0
      const paint = () => {
        frame = 0
        const head = themeImage(getTheme(), 'head', 'think')
        if (!head) return
        for (const row of document.querySelectorAll('[data-variant="think"]')) {
          const disclosure = row.querySelector('[data-disclosure-row]')
          const first = disclosure === null ? null : disclosure.firstElementChild
          if (first === null) continue
          const icon = first.querySelector('svg')
          if (icon !== null && !icon.hasAttribute('data-dsi-native-think')) {
            icon.setAttribute('data-dsi-native-think', '')
          }
          first.style.width = '16px'
          first.style.height = '16px'
          first.style.minWidth = '16px'
          first.style.overflow = 'visible'
          first.style.display = 'inline-flex'
          first.style.alignItems = 'center'
          first.style.justifyContent = 'center'
          let avatar = first.querySelector('.dsi-think-avatar')
          if (avatar === null) {
            avatar = document.createElement('img')
            avatar.alt = ''
            avatar.className = 'dsi-think-avatar'
            avatar.draggable = false
            first.insertBefore(avatar, first.firstChild)
          }
          if (avatar.getAttribute('src') !== head) avatar.setAttribute('src', head)
        }
      }
      const schedule = () => {
        if (frame !== 0) return
        frame = typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame(paint)
          : setTimeout(paint, 16)
      }
      paint()
      thinkPainter = paint
      const observer = new MutationObserver(schedule)
      observer.observe(document.body, { childList: true, subtree: true })
      return () => {
        if (thinkPainter === paint) thinkPainter = null
        observer.disconnect()
        if (frame === 0) return
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
        else clearTimeout(frame)
      }
    }

    function SceneBackdrop({ theme }) {
      const primary = themeScene(theme)
      const [fallback, setFallback] = useState('')
      useEffect(() => { setFallback('') }, [primary])
      const src = fallback || primary
      if (!src) return null
      return h('img', {
        className: 'dsi-scene-bg',
        src,
        alt: '',
        draggable: false,
        decoding: 'async',
        onError: () => {
          const alternate = swapImageExtension(primary)
          if (!fallback && alternate) setFallback(alternate)
        },
      })
    }

    function RunningScene({ stations, tr }) {
      const theme = useTheme()
      const aspect = theme.manifest && theme.manifest.aspect ? String(theme.manifest.aspect) : '5.128'
      return h('div', {
        className: 'dsi-scene',
        'data-theme': theme.id,
        title: themeLabel(theme),
        style: { aspectRatio: aspect },
      },
        h(StyleTag, { key: 'style' }),
        h(SceneBackdrop, { theme }),
        h('span', { className: 'dsi-visually-hidden', role: 'status', 'aria-live': 'polite' }, tr('working')),
        NPC_TONES.map((tone) => {
          const station = stations.find((value) => value.tone === tone)
          const active = station !== undefined && station.running
          const slot = themeSlot(theme, tone, active)
          return h('span', {
            key: tone,
            className: 'dsi-scene-npc',
            'data-active': active ? 'true' : 'false',
            style: { left: slot.left + '%', bottom: slot.bottom + '%', height: slot.height + '%' },
          }, h(SceneNpc, {
            tone,
            state: active ? (tone === 'think' ? 'thinking' : 'running') : '',
          }))
        }),
      )
    }

    function RunningBannerView({ useChat, t }) {
      const tr = typeof t === 'function' ? t : (key) => key
      const theme = useTheme()
      const scene = themeScene(theme)
      const anchorRef = useRef(null)
      const snapshot = useChat((value) => value)
      const open = openTurnOf(snapshot)
      const startTime = open && open.start ? open.start.time : undefined
      const [now, setNow] = useState(() => Date.now())
      useEffect(() => {
        if (typeof startTime !== 'number') return undefined
        setNow(Date.now())
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
      }, [typeof startTime === 'number' ? startTime : -1])
      const stations = useMemo(
        () => collectStations(snapshot, open ? open.turn : undefined),
        [snapshot, open],
      )
      const mount = useRunningHost(anchorRef)
      const anchor = h('span', {
        ref: anchorRef,
        'data-dsi-running-anchor': '',
        'aria-hidden': 'true',
        hidden: true,
        style: { display: 'none' },
      })
      if (mount === null) return anchor
      const clock = typeof startTime === 'number' ? formatClock(startTime, now) : ''
      if (scene) {
        return h(React.Fragment, null,
          anchor,
          ReactDom.createPortal(h(RunningScene, { stations, tr }), mount),
        )
      }
      return h(React.Fragment, null,
        anchor,
        ReactDom.createPortal(
          h('div', { className: 'dsi-running-row', 'data-dsi-running-row': '' },
            h(StyleTag, { key: 'style' }),
            h('span', { className: 'dsi-visually-hidden', role: 'status', 'aria-live': 'polite' }, tr('working')),
            stations.map((station) => h('span', {
              key: station.tone,
              className: 'dsi-station',
              'data-active': station.running ? 'true' : 'false',
              'data-idle': station.count === 0 && !station.running ? 'true' : 'false',
              'data-station': station.tone,
              title: tr('station.' + station.tone) + (station.count > 1 ? ' ×' + station.count : ''),
            },
              h(Sprite, {
                tone: station.tone,
                state: station.running ? (station.tone === 'think' ? 'thinking' : 'running') : '',
                size: 48,
              }),
              h('span', { className: 'dsi-station-label' }, tr('station.' + station.tone)),
              station.count > 1 ? h('span', { className: 'dsi-station-count' }, '×' + station.count) : null,
            )),
            clock ? h('span', { className: 'dsi-station-clock' }, clock) : null,
          ),
          mount,
        ),
      )
    }

    function RunningBanner(props) {
      if (typeof props.useChat !== 'function') return null
      return h(RunningBannerView, props)
    }

    function themeDisplayName(theme) {
      const manifest = theme.manifest || {}
      let lang = 'en'
      try {
        lang = String(navigator.language || 'en').split('-')[0]
      } catch {
        /* keep English */
      }
      const pick = (map) => (map && (map[lang] || map.en || map.zh)) || ''
      return pick(manifest.name) || theme.id
    }

    // Each idle/work WebP is a 2 s loop; the preview lets one action run for
    // two full loops before moving to the next station.
    const DEMO_ACTION_MS = 4000

    function useThemeDemo(enabled) {
      const [step, setStep] = useState(0)
      useEffect(() => {
        if (!enabled) {
          setStep(0)
          return undefined
        }
        const timer = setInterval(() => setStep((value) => value + 1), DEMO_ACTION_MS)
        return () => clearInterval(timer)
      }, [enabled])
      if (!enabled) return null
      const index = Math.floor(step / 2) % NPC_TONES.length
      return { tone: NPC_TONES[index], phase: step % 2 === 0 ? 'idle' : 'work' }
    }

    function ThemePreview({ theme, compact, demo, tr }) {
      const scene = themeScene(theme)
      const aspect = theme.manifest && theme.manifest.aspect ? String(theme.manifest.aspect) : '5.128'
      const step = useThemeDemo(demo === true)
      return h('div', {
        className: 'dsi-theme-preview' + (compact ? ' is-compact' : ''),
        style: { aspectRatio: aspect },
      },
        scene
          ? h('img', { className: 'dsi-theme-preview-bg', src: scene, alt: '', draggable: false })
          : h('span', { className: 'dsi-theme-preview-empty' }, '—'),
        NPC_TONES.map((tone) => {
          const active = step !== null && step.tone === tone
          const phase = active && step.phase === 'work' ? 'work' : 'idle'
          const url = phase === 'work'
            ? themeImage(theme, 'work', tone) || themeImage(theme, 'idle', tone)
            : themeImage(theme, 'idle', tone)
          if (!url) return null
          // Follow the phase actually shown: an idle frame keeps the idle slot
          // even when this station is the one the demo is highlighting.
          const slot = themeSlot(theme, tone, phase === 'work')
          return h('span', {
            key: tone,
            className: 'dsi-theme-preview-npc',
            style: { left: slot.left + '%', bottom: slot.bottom + '%', height: slot.height + '%' },
          }, h('img', {
            src: url,
            alt: '',
            draggable: false,
            style: { transform: npcTransform(themeNpc(theme, tone, phase), false) },
          }))
        }),
        step === null ? null : h('span', { className: 'dsi-theme-demo-label' },
          (typeof tr === 'function' ? tr('station.' + step.tone) : step.tone) + ' · ' + (typeof tr === 'function' ? tr(step.phase === 'work' ? 'themeWork' : 'themeIdle') : step.phase)),
      )
    }

    function DraftPreview({ urls, slots, aspect, demo, tr, npc }) {
      const step = useThemeDemo(demo)
      return h('div', { className: 'dsi-theme-preview', style: { aspectRatio: String(aspect || '5.128') } },
        urls.scene
          ? h('img', { className: 'dsi-theme-preview-bg', src: urls.scene, alt: '', draggable: false })
          : h('span', { className: 'dsi-theme-preview-empty' }, '—'),
        NPC_TONES.map((tone) => {
          const active = step !== null && step.tone === tone
          const phase = active && step.phase === 'work' ? 'work' : 'idle'
          const url = phase === 'work'
            ? (urls[tone + '.work'] || urls[tone + '.idle'])
            : urls[tone + '.idle']
          if (!url) return null
          const slot = (slots[phase] && slots[phase][tone]) || slots.idle[tone]
          return h('span', {
            key: tone,
            className: 'dsi-theme-preview-npc',
            style: { left: slot.left + '%', bottom: slot.bottom + '%', height: slot.height + '%' },
          }, h('img', {
            src: url,
            alt: '',
            draggable: false,
            style: { transform: npcTransform((npc && npc[tone] && npc[tone][phase]) || { scale: 1, flip: false }, false) },
          }))
        }),
        step === null ? null : h('span', { className: 'dsi-theme-demo-label' },
          (typeof tr === 'function' ? tr('station.' + step.tone) : step.tone) + ' · '
          + (typeof tr === 'function' ? tr(step.phase === 'work' ? 'themeWork' : 'themeIdle') : step.phase)),
      )
    }

    function ThemeWindow({ title, tr, onClose, children }) {
      if (typeof document === 'undefined') return null
      return ReactDom.createPortal(
        h('div', {
          className: 'dsi-modal-backdrop',
          onClick: (event) => {
            if (event.target === event.currentTarget) onClose()
          },
        },
          h('div', { className: 'dsi-modal', role: 'dialog', 'aria-label': title },
            h('div', { className: 'dsi-modal-head' },
              h('strong', null, title),
              h('button', { type: 'button', className: 'dsi-btn', onClick: onClose }, '× ' + tr('themeClose')),
            ),
            children,
          ),
        ),
        document.body,
      )
    }

    function FilePick({ label, accept, url, onPick }) {
      return h('label', { className: 'dsi-file-pick', title: label },
        url
          ? h('img', { className: 'dsi-file-thumb', src: url, alt: '' })
          : h('span', { className: 'dsi-file-empty' }, '—'),
        h('span', { className: 'dsi-file-label' }, label),
        h('input', {
          type: 'file',
          accept,
          className: 'dsi-file-input',
          onChange: (event) => {
            const file = event.target.files && event.target.files[0]
            if (file) onPick(file)
            event.target.value = ''
          },
        }),
      )
    }

    function PositionEditor({ frameRef, scene, idleImages, workImages, slots, mode, group, aspect, tr, onChange, onWholeChange, npc, selected, onSelect, onNudgeKey }) {
      const drag = (event, tone) => {
        if (!frameRef.current) return
        const box = positionBox(frameRef.current)
        if (!box) return
        event.preventDefault()
        if (group) {
          // The whole-NPC move translates this station's idle/work slots by
          // one delta. Capture the starting layout so the two poses keep their
          // relative spacing; the parent clamps the delta as a whole.
          const startX = event.clientX
          const startY = event.clientY
          const startSlots = JSON.parse(JSON.stringify(slots))
          const move = (pointer) => {
            if (typeof onWholeChange !== 'function') return
            onWholeChange(
              ((pointer.clientX - startX) / box.width) * 100,
              ((startY - pointer.clientY) / box.height) * 100,
              tone,
              startSlots,
            )
          }
          const up = () => {
            window.removeEventListener('pointermove', move)
            window.removeEventListener('pointerup', up)
            window.removeEventListener('pointercancel', up)
          }
          window.addEventListener('pointermove', move)
          window.addEventListener('pointerup', up)
          window.addEventListener('pointercancel', up)
          return
        }
        // A click only selects: movement is relative to the grabbed slot, so
        // the sprite never jumps under the pointer on pointerdown.
        const startX = event.clientX
        const startY = event.clientY
        const start = (slots[mode] && slots[mode][tone])
          || (slots.idle && slots.idle[tone])
          || FALLBACK_MANIFEST.slots.idle[tone]
        const move = (pointer) => {
          const left = Math.max(2, Math.min(98, start.left + ((pointer.clientX - startX) / box.width) * 100))
          const bottom = Math.max(0, Math.min(70, start.bottom + ((startY - pointer.clientY) / box.height) * 100))
          onChange(tone, { left: roundSlot(left), bottom: roundSlot(bottom) })
        }
        const up = () => {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
      }
      const slotOf = (tone, phase) => (slots[phase] && slots[phase][tone])
        || (slots.idle && slots.idle[tone])
        || FALLBACK_MANIFEST.slots.idle[tone]
      const renderNpc = (tone, phase, url, ghost) => {
        const slot = slotOf(tone, phase)
        const selectedNow = !ghost && !group && selected === tone
        return h('span', {
          key: tone + ':' + phase,
          className: 'dsi-position-npc' + (selectedNow ? ' is-selected' : '') + (ghost ? ' is-ghost' : ''),
          tabIndex: ghost ? -1 : 0,
          role: ghost ? undefined : 'button',
          'aria-hidden': ghost ? 'true' : undefined,
          'aria-pressed': ghost ? undefined : selectedNow ? 'true' : 'false',
          'aria-label': ghost ? undefined : tr('station.' + tone) + ' · ' + tr(group ? 'themeGroup' : 'themeDrag'),
          style: { left: slot.left + '%', bottom: slot.bottom + '%', height: slot.height + '%' },
          onPointerDown: (event) => {
            if (typeof onSelect === 'function') onSelect(tone)
            drag(event, tone)
          },
          onFocus: ghost ? undefined : () => {
            if (typeof onSelect === 'function') onSelect(tone)
          },
          onKeyDown: ghost ? undefined : (event) => {
            if (typeof onNudgeKey === 'function') onNudgeKey(tone, event)
          },
          title: ghost ? undefined : tr('station.' + tone),
        }, url
          ? h('img', {
            src: url,
            alt: '',
            draggable: false,
            style: {
              transform: npcTransform((npc && npc[tone] && npc[tone][phase]) || { scale: 1, flip: false }, false),
              transformOrigin: '50% 100%',
            },
          })
          : h('span', { className: 'dsi-position-fallback' }, tr('station.' + tone)))
      }
      // Actual file for a phase, without the runtime idle fallback. The group
      // view keeps the phase the editor was on as the solid layer and draws the
      // opposite phase behind it, so the offset between both poses is visible.
      const actualUrl = (phase, tone) => (phase === 'work'
        ? ((workImages && workImages[tone]) || '')
        : ((idleImages && idleImages[tone]) || ''))
      const phaseUrl = (phase, tone) => actualUrl(phase, tone) || actualUrl('idle', tone)
      const sprites = []
      if (group) {
        const mainPhase = mode === 'work' ? 'work' : 'idle'
        const otherPhase = mainPhase === 'work' ? 'idle' : 'work'
        for (const tone of NPC_TONES) {
          const other = actualUrl(otherPhase, tone)
          if (other && actualUrl(mainPhase, tone)) sprites.push(renderNpc(tone, otherPhase, other, true))
        }
        for (const tone of NPC_TONES) {
          const main = actualUrl(mainPhase, tone)
          const other = actualUrl(otherPhase, tone)
          if (main) sprites.push(renderNpc(tone, mainPhase, main, false))
          else if (other) sprites.push(renderNpc(tone, otherPhase, other, false))
          else sprites.push(renderNpc(tone, mainPhase, '', false))
        }
      } else {
        for (const tone of NPC_TONES) sprites.push(renderNpc(tone, mode, phaseUrl(mode, tone), false))
      }
      return h('div', {
        ref: frameRef,
        className: 'dsi-position',
        style: { aspectRatio: String(aspect || '5.128') },
        title: tr(group ? 'themeGroupHint' : 'themeDrag'),
      },
        scene ? h('img', { className: 'dsi-position-bg', src: scene, alt: '' }) : null,
        sprites,
      )
    }

    function ThemeEditor({ tr, initial, editId, onCancel, onDone }) {
      const [draft, setDraft] = useState(() => ({
        name: (initial && initial.name) || '',
        description: (initial && initial.description) || '',
        scene: (initial && initial.files && initial.files.scene) || null,
        files: {},
        slots: initial && initial.slots
          ? JSON.parse(JSON.stringify(initial.slots))
          : JSON.parse(JSON.stringify(FALLBACK_MANIFEST.slots)),
        npc: Object.fromEntries(NPC_TONES.map((tone) => {
          const row = (initial && initial.npc && initial.npc[tone]) || {}
          return [tone, {
            idle: { scale: 1, flip: false, ...(row.idle || {}) },
            work: { scale: 1, flip: false, ...(row.work || {}) },
          }]
        })),
        aspect: (initial && initial.aspect) || FALLBACK_MANIFEST.aspect,
      }))
      const [urls, setUrls] = useState(() => ({ ...((initial && initial.urls) || {}) }))
      const [mode, setMode] = useState('idle')
      // Overall mode is the default: most position edits move one NPC's idle
      // and working poses together.
      const [group, setGroup] = useState(true)
      const positionRef = useRef(null)
      const [selected, setSelected] = useState(NPC_TONES[0])
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [demo, setDemo] = useState(false)

      const setFile = (key, file) => {
        setDraft((current) => ({ ...current, files: { ...current.files, [key]: file } }))
        setUrls((current) => {
          const next = { ...current }
          if (next[key]) URL.revokeObjectURL(next[key])
          next[key] = URL.createObjectURL(file)
          return next
        })
      }

      const setScene = (file) => {
        setDraft((current) => ({ ...current, scene: file }))
        setUrls((current) => {
          const next = { ...current }
          if (next.scene) URL.revokeObjectURL(next.scene)
          next.scene = URL.createObjectURL(file)
          return next
        })
        const probe = new Image()
        probe.onload = () => {
          if (probe.naturalWidth && probe.naturalHeight) {
            setDraft((current) => ({ ...current, aspect: Math.round((probe.naturalWidth / probe.naturalHeight) * 1000) / 1000 }))
          }
        }
        probe.src = URL.createObjectURL(file)
      }

      const move = (tone, slot) => {
        setDraft((current) => {
          const slots = {
            idle: { ...current.slots.idle },
            work: { ...current.slots.work },
          }
          slots[mode][tone] = { ...slots[mode][tone], ...slot }
          return { ...current, slots }
        })
      }

      // Whole-NPC move: translate this station's idle and work slots by the
      // same delta. The delta is clamped once for the pair, so one pose hitting
      // an edge does not squeeze the relative offset between the two.
      const moveNpcBoth = (dx, dy, tone, startSlots) => {
        setDraft((current) => {
          const base = startSlots || current.slots
          const round = roundSlot
          const slotAt = (phase) => (base[phase] && base[phase][tone])
            || (base.idle && base.idle[tone])
            || FALLBACK_MANIFEST.slots.idle[tone]
          const idle = slotAt('idle')
          const work = slotAt('work')
          const minX = Math.max(2 - idle.left, 2 - work.left)
          const maxX = Math.min(98 - idle.left, 98 - work.left)
          const minY = Math.max(0 - idle.bottom, 0 - work.bottom)
          const maxY = Math.min(70 - idle.bottom, 70 - work.bottom)
          const shiftX = Math.min(maxX, Math.max(minX, round(dx)))
          const shiftY = Math.min(maxY, Math.max(minY, round(dy)))
          const slots = {
            idle: { ...current.slots.idle },
            work: { ...current.slots.work },
          }
          for (const phase of ['idle', 'work']) {
            const slot = slotAt(phase)
            slots[phase][tone] = {
              ...slot,
              left: round(slot.left + shiftX),
              bottom: round(slot.bottom + shiftY),
            }
          }
          return { ...current, slots }
        })
      }

      // Buttons move in design-time screen pixels; theme.json still stores
      // percentages, so convert through the canvas' real layout size.
      const nudgeDelta = (dx, dy, event) => {
        const pixels = event && event.shiftKey ? 5 : 1
        const box = positionRef.current ? positionBox(positionRef.current) : null
        // The nominal 1000x200 fallback only applies when layout cannot be
        // measured (SSR/tests); the live editor always has a real box.
        const width = box ? box.width : 1000
        const height = box ? box.height : 200
        return { x: (dx * pixels * 100) / width, y: (dy * pixels * 100) / height }
      }
      const nudgeBy = (dx, dy, event) => {
        const delta = nudgeDelta(dx, dy, event)
        if (group) {
          moveNpcBoth(delta.x, delta.y, selected)
          return
        }
        const slot = draft.slots[mode][selected] || draft.slots.idle[selected]
        move(selected, {
          left: roundSlot(Math.max(2, Math.min(98, slot.left + delta.x))),
          bottom: roundSlot(Math.max(0, Math.min(70, slot.bottom + delta.y))),
        })
      }
      const nudgeKey = (tone, event) => {
        const direction = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, 1],
          ArrowDown: [0, -1],
        }[event.key]
        if (!direction) return
        event.preventDefault()
        setSelected(tone)
        const delta = nudgeDelta(direction[0], direction[1], event)
        if (group) {
          moveNpcBoth(delta.x, delta.y, tone)
          return
        }
        const slot = draft.slots[mode][tone] || draft.slots.idle[tone]
        move(tone, {
          left: roundSlot(Math.max(2, Math.min(98, slot.left + delta.x))),
          bottom: roundSlot(Math.max(0, Math.min(70, slot.bottom + delta.y))),
        })
      }

      const setNpc = (tone, phase, patch) => {
        setDraft((current) => ({
          ...current,
          npc: {
            ...current.npc,
            [tone]: {
              ...current.npc[tone],
              [phase]: { ...(current.npc[tone] && current.npc[tone][phase]), ...patch },
            },
          },
        }))
      }

      const save = async () => {
        if (busy) return
        if (!draft.name.trim()) {
          setError(tr('themeNeedName'))
          return
        }
        const files = { ...draft.files }
        // The scene is kept on `draft.scene`, not in `draft.files`; without
        // this the save guard reported "upload a background first" even
        // though the preview already showed it.
        if (draft.scene) files.scene = draft.scene
        const hasScene = files.scene !== undefined
          || (initial && initial.urls && initial.urls.scene)
        if (!hasScene) {
          setError(tr('themeNeedScene'))
          return
        }
        setBusy(true)
        setError('')
        try {
          // Scale and mirror are baked into the bitmaps instead of becoming
          // manifest fields: the saved theme is just scenes, sprites and heads.
          // Images the user did not re-pick are fetched back so the transform
          // also applies when only the slider moved.
          // Scale and mirror never touch the bitmaps: redrawing inside the same
          // canvas would crop whatever grows past the edge. The renderer applies
          // them per phase, so enlarging keeps the whole character.
          const npc = {}
          for (const tone of NPC_TONES) {
            for (const phase of ['idle', 'work']) {
              const config = (draft.npc[tone] && draft.npc[tone][phase]) || { scale: 1, flip: false }
              const scale = Math.min(3, Math.max(0.3, Number(config.scale) || 1))
              if (scale === 1 && config.flip !== true) continue
              npc[tone] = { ...(npc[tone] || {}), [phase]: { scale, flip: config.flip === true } }
            }
          }
          const id = editId || 'user-' + Date.now()
          const manifest = {
            name: { zh: draft.name.trim() },
            description: draft.description.trim() ? { zh: draft.description.trim() } : {},
            default: false,
            scene: 'scene.webp',
            aspect: draft.aspect,
            assets: USER_THEME_ASSETS,
            slots: draft.slots,
            ...(Object.keys(npc).length ? { npc } : {}),
          }
          const registry = await saveThemeToHost(id, manifest, files)
          const themes = themesFromRegistry(registry)
          if (!themes.some((theme) => theme.id === DEFAULT_THEME.id)) themes.push(DEFAULT_THEME)
          const active = themes.find((theme) => theme.id === id)
            || themes.find((theme) => theme.id === registry.active)
            || DEFAULT_THEME
          try {
            localStorage.setItem(THEME_PREF_KEY, active.id)
          } catch {
            /* private mode */
          }
          setThemeState({ themes, active, ready: true })
          for (const url of Object.values((initial && initial.urls) || {})) {
            if (typeof url === 'string' && url.startsWith('blob:')) URL.revokeObjectURL(url)
          }
          onDone()
        } catch {
          setError(tr('themeFailed'))
        } finally {
          setBusy(false)
        }
      }

      // In overall-move mode the canvas keeps the current phase solid and draws
      // the opposite phase as a translucent ghost, so both slot sets stay
      // visible while they move together.
      const phase = mode
      const locked = group
      const idleImages = {}
      const workImages = {}
      for (const tone of NPC_TONES) {
        idleImages[tone] = urls[tone + '.idle'] || ''
        workImages[tone] = urls[tone + '.work'] || ''
      }
      const moveLabel = tr(group ? 'themeGroup' : 'station.' + selected)

      return h('div', { className: 'dsi-theme-editor' },
        h('div', { className: 'dsi-theme-head' },
          h('button', { type: 'button', className: 'dsi-btn', onClick: onCancel }, '← ' + tr('themeBack')),
          h('strong', null, editId ? tr('themeEdit') : tr('themeNew')),
        ),
        h('label', { className: 'dsi-field' },
          h('span', null, tr('themeName')),
          h('input', {
            className: 'dsi-input',
            value: draft.name,
            placeholder: tr('themeName'),
            onChange: (event) => setDraft((current) => ({ ...current, name: event.target.value })),
          }),
        ),
        h('label', { className: 'dsi-field' },
          h('span', null, tr('themeDesc')),
          h('input', {
            className: 'dsi-input',
            value: draft.description,
            placeholder: tr('themeDesc'),
            onChange: (event) => setDraft((current) => ({ ...current, description: event.target.value })),
          }),
        ),
        h('div', { className: 'dsi-field' },
          h('span', null, tr('themeBackground')),
          h(FilePick, {
            label: tr('themeBackground'),
            accept: 'image/*',
            url: urls.scene || '',
            onPick: setScene,
          }),
        ),
        h('div', { className: 'dsi-field' },
          h('div', { className: 'dsi-theme-actions' },
            h('button', {
              type: 'button',
              className: 'dsi-btn',
              onClick: () => setDemo((value) => !value),
            }, demo ? tr('themeStop') : tr('themeDemo')),
          ),
          demo ? h(DraftPreview, {
            urls,
            slots: draft.slots,
            aspect: draft.aspect,
            demo,
            tr,
            npc: draft.npc,
          }) : null,
        ),
        h('div', { className: 'dsi-field' },
          h('span', null, tr('themePositions')),
          h('div', { className: 'dsi-pos-tabs' },
            h('button', {
              type: 'button',
              className: 'dsi-btn' + (group ? ' is-active' : ''),
              onClick: () => setGroup(true),
            }, tr('themeGroup')),
            h('button', {
              type: 'button',
              className: 'dsi-btn' + (!group && mode === 'idle' ? ' is-active' : ''),
              onClick: () => {
                setGroup(false)
                setMode('idle')
              },
            }, tr('themeIdle')),
            h('button', {
              type: 'button',
              className: 'dsi-btn' + (!group && mode === 'work' ? ' is-active' : ''),
              onClick: () => {
                setGroup(false)
                setMode('work')
              },
            }, tr('themeWork')),
          ),
          h(PositionEditor, {
            frameRef: positionRef,
            scene: urls.scene || '',
            idleImages,
            workImages,
            slots: draft.slots,
            mode,
            group,
            aspect: draft.aspect,
            tr,
            onChange: move,
            onWholeChange: moveNpcBoth,
            npc: draft.npc,
            selected,
            onSelect: setSelected,
            onNudgeKey: nudgeKey,
          }),
          h('div', { className: 'dsi-nudge' },
            h('span', { className: 'dsi-hint' }, tr(group ? 'themeGroupHint' : 'themeDrag')),
            h('span', { className: 'dsi-nudge-keys' },
              h('button', {
                type: 'button',
                className: 'dsi-btn dsi-nudge-btn',
                title: tr('themeNudgeLeft'),
                'aria-label': moveLabel + ' · ' + tr('themeNudgeLeft'),
                onClick: (event) => nudgeBy(-1, 0, event),
              }, '←'),
              h('button', {
                type: 'button',
                className: 'dsi-btn dsi-nudge-btn',
                title: tr('themeNudgeUp'),
                'aria-label': moveLabel + ' · ' + tr('themeNudgeUp'),
                onClick: (event) => nudgeBy(0, 1, event),
              }, '↑'),
              h('button', {
                type: 'button',
                className: 'dsi-btn dsi-nudge-btn',
                title: tr('themeNudgeDown'),
                'aria-label': moveLabel + ' · ' + tr('themeNudgeDown'),
                onClick: (event) => nudgeBy(0, -1, event),
              }, '↓'),
              h('button', {
                type: 'button',
                className: 'dsi-btn dsi-nudge-btn',
                title: tr('themeNudgeRight'),
                'aria-label': moveLabel + ' · ' + tr('themeNudgeRight'),
                onClick: (event) => nudgeBy(1, 0, event),
              }, '→'),
            ),
          ),
        ),
        h('span', { className: 'dsi-hint' }, tr('themeStations') + ' · '
          + tr(group ? 'themeGroup' : mode === 'work' ? 'themeWork' : 'themeIdle')),
        h('div', { className: 'dsi-tone-grid' },
          NPC_TONES.map((tone) => h('div', { key: tone, className: 'dsi-tone-row' },
            h('span', { className: 'dsi-tone-name' }, tr('station.' + tone)),
            h(FilePick, {
              label: tr('themeIdle'),
              accept: 'image/*',
              url: urls[tone + '.idle'] || '',
              onPick: (file) => setFile(tone + '.idle', file),
            }),
            h(FilePick, {
              label: tr('themeWork'),
              accept: 'image/*',
              url: urls[tone + '.work'] || '',
              onPick: (file) => setFile(tone + '.work', file),
            }),
            h(FilePick, {
              label: tr('themeHead'),
              accept: 'image/*',
              url: urls[tone + '.head'] || '',
              onPick: (file) => setFile(tone + '.head', file),
            }),
            h('input', {
              type: 'number',
              className: 'dsi-input dsi-scale',
              min: 0.3,
              max: 3,
              step: 0.01,
              value: (draft.npc[tone] && draft.npc[tone][phase] && draft.npc[tone][phase].scale) || 1,
              title: tr('themeScale') + ' · 1%',
              disabled: locked,
              'aria-label': tr('station.' + tone) + ' · ' + tr(phase === 'idle' ? 'themeIdle' : 'themeWork') + ' · ' + tr('themeScale'),
              onChange: (event) => {
                const value = Number(event.target.value)
                if (Number.isFinite(value) && value > 0) setNpc(tone, phase, { scale: Math.round(value * 100) / 100 })
              },
            }),
            h('button', {
              type: 'button',
              className: 'dsi-btn dsi-flip' + (draft.npc[tone] && draft.npc[tone][phase] && draft.npc[tone][phase].flip ? ' is-active' : ''),
              title: tr('themeFlip'),
              disabled: locked,
              'aria-label': tr('station.' + tone) + ' · ' + tr(phase === 'idle' ? 'themeIdle' : 'themeWork') + ' · ' + tr('themeFlip'),
              'aria-pressed': draft.npc[tone] && draft.npc[tone][phase] && draft.npc[tone][phase].flip ? 'true' : 'false',
              onClick: () => setNpc(tone, phase, { flip: !(draft.npc[tone] && draft.npc[tone][phase] && draft.npc[tone][phase].flip) }),
            }, '⇋'),
          )),
        ),
        h('span', { className: 'dsi-hint' }, tr('themeBakeHint')),
        error ? h('div', { className: 'dsi-theme-error' }, error) : null,
        h('div', { className: 'dsi-theme-actions' },
          h('button', { type: 'button', className: 'dsi-btn', onClick: onCancel }, tr('themeBack')),
          h('button', {
            type: 'button',
            className: 'dsi-btn is-primary',
            disabled: busy,
            onClick: save,
          }, busy ? tr('themeSaving') : tr('themeSave')),
        ),
      )
    }

    function manifestText(manifest, key) {
      const map = manifest && manifest[key]
      if (!map || typeof map !== 'object') return ''
      return map.zh || map.en || Object.values(map).find((value) => typeof value === 'string') || ''
    }

    function ThemeStudio({ view, t }) {
      const tr = typeof t === 'function' ? t : (key) => key
      const state = useThemeState()
      const [mode, setMode] = useState('home')
      useEffect(() => {
        refreshThemes().catch(() => {})
      }, [])
      const [editing, setEditing] = useState(null)
      const [preparing, setPreparing] = useState(false)
      const [pendingDelete, setPendingDelete] = useState('')
      const [deleteError, setDeleteError] = useState('')

      const close = () => {
        setMode('home')
        setEditing(null)
        setPreparing(false)
        setPendingDelete('')
        setDeleteError('')
      }
      const beginEdit = async (theme) => {
        setPreparing(true)
        setEditing(null)
        setMode('create')
        try {
          let target = theme
          if (theme.kind !== 'user') {
            const response = await fetch('/inline-studio/copy', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ source: theme.id }),
            })
            if (!response.ok) throw new Error('copy failed')
            const data = await response.json()
            const themes = themesFromRegistry(data.registry)
            if (!themes.some((item) => item.id === DEFAULT_THEME.id)) themes.push(DEFAULT_THEME)
            target = themes.find((item) => item.id === data.id)
            if (!target) throw new Error('copy missing')
            setThemeState({ ...themeState, themes, ready: true })
          }
          const initial = {
            name: manifestText(target.manifest, 'name'),
            description: manifestText(target.manifest, 'description'),
            slots: target.manifest.slots,
            aspect: target.manifest.aspect,
            files: {},
            npc: target.manifest.npc,
            urls: themeUrls(target),
            createdAt: Date.now(),
          }
          setEditing({ initial, editId: target.id })
        } catch {
          close()
        } finally {
          setPreparing(false)
        }
      }

      const deleteTheme = async (id) => {
        try {
          const response = await fetch('/inline-studio/delete', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id }),
          })
          if (!response.ok) throw new Error('delete failed')
          const data = await response.json()
          const themes = themesFromRegistry(data.registry)
          if (!themes.some((theme) => theme.id === DEFAULT_THEME.id)) themes.push(DEFAULT_THEME)
          const active = themes.find((theme) => theme.id === themeState.active.id)
            || themes.find((theme) => theme.id === data.registry.active)
            || DEFAULT_THEME
          try {
            localStorage.setItem(THEME_PREF_KEY, active.id)
          } catch {
            /* private mode */
          }
          setThemeState({ themes, active, ready: true })
          setPendingDelete('')
          setDeleteError('')
        } catch {
          setDeleteError(tr('themeDeleteFailed'))
        }
      }

      if (view === 'summary') {
        return h('span', { className: 'dsi-theme-summary' }, tr('themeCurrent') + ': ' + themeDisplayName(state.active))
      }

      const home = h('div', { className: 'dsi-theme-page' },
        h(StyleTag, { key: 'style' }),
        h('div', { className: 'dsi-theme-head' },
          h('strong', null, tr('themeCurrent')),
          h('span', { className: 'dsi-theme-name' }, themeDisplayName(state.active)),
        ),
        h(ThemePreview, { theme: state.active, demo: true, tr }),
        h('div', { className: 'dsi-theme-actions' },
          h('button', {
            type: 'button',
            className: 'dsi-btn is-primary',
            onClick: () => {
              refreshThemes().catch(() => {})
              setMode('pick')
            },
          }, tr('themePick')),
          h('button', {
            type: 'button',
            className: 'dsi-btn',
            onClick: () => beginEdit(state.active),
          }, state.active.kind === 'user' ? tr('themeEdit') : tr('themeCopyEdit')),
          h('button', {
            type: 'button',
            className: 'dsi-btn',
            onClick: () => { setPreparing(false); setEditing(null); setMode('create') },
          }, tr('themeNew')),
        ),
      )

      const picker = mode === 'pick'
        ? h(ThemeWindow, { title: tr('themePick'), tr, onClose: close },
          deleteError ? h('div', { className: 'dsi-theme-error' }, deleteError) : null,
          // A refused or failed registry read used to show one lone theme with no
          // explanation; say so, and offer a retry without reopening the window.
          state.error
            ? h('div', { className: 'dsi-theme-error' },
              tr('themeListFailed') + ' · ' + state.error + ' ',
              h('button', {
                type: 'button',
                className: 'dsi-btn',
                onClick: () => { refreshThemes().catch(() => {}) },
              }, tr('themeRetry')))
            : null,
          h('div', { className: 'dsi-theme-list' },
            state.themes.map((theme) => h('div', {
              key: theme.id,
              className: 'dsi-theme-row',
              'data-active': theme.id === state.active.id ? 'true' : 'false',
            },
              h(ThemePreview, { theme, demo: true, tr }),
              h('div', { className: 'dsi-theme-row-bar' },
                h('div', { className: 'dsi-theme-row-title' },
                  h('strong', null, themeDisplayName(theme)),
                  h('span', { className: 'dsi-theme-card-meta' },
                    theme.kind === 'user' ? tr('themeLocal') : theme.id,
                    theme.id === state.active.id ? ' · ' + tr('themeUsing') : '',
                  ),
                ),
                h('div', { className: 'dsi-theme-actions' },
                  h('button', {
                    type: 'button',
                    className: 'dsi-btn is-primary',
                    onClick: () => { setActiveTheme(theme.id); close() },
                  }, tr('themeUse')),
                  h('button', {
                    type: 'button',
                    className: 'dsi-btn',
                    onClick: () => beginEdit(theme),
                  }, theme.kind === 'user' ? tr('themeEdit') : tr('themeCopyEdit')),
                  theme.kind === 'user'
                    ? h('button', {
                      type: 'button',
                      className: 'dsi-btn is-danger',
                      onClick: () => {
                        if (pendingDelete === theme.id) deleteTheme(theme.id)
                        else {
                          setPendingDelete(theme.id)
                          setDeleteError('')
                        }
                      },
                    }, pendingDelete === theme.id ? tr('themeDeleteConfirm') : tr('themeDelete'))
                    : null,
                ),
              ),
              h('p', { className: 'dsi-theme-row-desc' },
                manifestText(theme.manifest, 'description') || tr('themeDescEmpty')),
            )),
          ),
        )
        : null

      const creator = mode === 'create'
        ? h(ThemeWindow, {
          title: editing && editing.editId ? tr('themeEdit') : tr('themeNew'),
          tr,
          onClose: close,
        },
          preparing
            ? h('span', { className: 'dsi-hint' }, tr('themePreparing'))
            : h(ThemeEditor, {
              tr,
              initial: editing && editing.initial,
              editId: editing && editing.editId,
              onCancel: close,
              onDone: close,
            }),
        )
        : null

      return h(React.Fragment, null, home, picker, creator)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        preloadTheme(getTheme())
        loadThemes()
        ctx.effect(() => decorateThinkRows(), 'dsh-running-theme: think avatars')
        ctx.effect(() => decorateProcessIcons(), 'dsh-running-theme: process avatars')
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-running-theme: dictionaries')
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
        // The live "深度求索中" row is rendered by ChatView, not a slot of its own;
        // a silent session-scoped entry is mounted in the composer dock and portals
        // the workstation banner into `[data-chat-running]`.
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: '@fictionking/dsh-running-theme',
          locale: NS,
        }, ThemeStudio))
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'dsh-inline-studio-running',
          order: 90,
          locale: NS,
        }, RunningBanner))
      },
    }
  },
})




