# 开发与实现

面向 agent 的实现说明：改代码前先读对应小节。**发版、部署、提交的规则在 [`../AGENTS.md`](../AGENTS.md)，不在这里。**

## 结构与数据流

- 对话数据全部来自客户端 Chat Node Store（`useChat`）；宿主半侧（`index.js`）只做主题注册表和主题文件读写，**不落对话快照**。
- 运行环境：DSH Desktop `0.3.0-rc.1`，profile `desktop`。没有构建步骤，`client.js` 直接由 DSH 当模块加载。

| 路径 | 作用 |
|---|---|
| `package.json` | bundle manifest：`dsh.bundle.patch`、`dsh.client`、`exports`、`files`、`scripts` |
| `cordis.patch.yml` | 往 profile 插入 `dsh-running-theme` 这一行 |
| `index.js` | Host 半边：apply 时重建注册表，注册 `/inline-studio` 前缀路由（registry / 保存 / 复制 / 删除 / 素材） |
| `theme-registry.js` | 扫描「包内 `assets/themes/*`」+「`~/.dsh/inline-studio/themes/*`」生成注册表，Host 与脚本共用 |
| `client.js` | 全部 UI、插槽注册与 DOM 装饰（约 2000 行，单文件） |
| `locale/{zh,en}.json` | 插件管理页的标题与描述 |
| `icon.svg` / `assets/icon-180.png` | 插件图标 / 市场卡片位图 |
| `test/render.test.mjs` | 18 条 DOM/SSR 断言 |
| `test/fixtures/tool-blocks.json` | 从真实会话 JSONL 里摘出的 tool-result 块 |
| `scripts/deploy.mjs` | `npm pack` → 装到 `~/.dsh/plugins/...` → 重指 profile |
| `scripts/preview.mjs` | 生成 `out/preview*.html`（可用无头 Chrome 截图） |
| `scripts/build-preview-webp.py` | 合成 README 的演示动画（`--theme` 选主题；按素材实际帧率、宽高比与 `npc` 缩放/镜像绘制） |
| `scripts/build-npc-*.py` | 从九宫格视频/静图切 NPC 素材（idle、work、头像） |

## 插槽注册

`client.js` 末尾的 `apply()` 读 `ctx.slots`：

```js
// 影子替换整个工具调用树：同 key、更低 priority，数字小的赢（ui-tool 默认 0）
ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
  name: 'conversation.chat.node', key: 'tool-call', priority: -10, locale: NS,
}, ToolStudio))

// 思考正文：官方 100、CoT 翻译插件 0，这里 50 只压官方，不压翻译
ctx.slots.inject('conversation.chat.reasoning.body', () => ctx.slots.register({
  name: 'conversation.chat.reasoning.body', priority: 50, locale: NS,
}, ReasoningStudio))

// 插件详情页：view=page 完整界面，view=summary 只显示主题名
ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
  name: 'plugins.bundle.config', key: '@fictionking/dsh-running-theme', locale: NS,
}, ThemeStudio))

// 静默宿主：只借它把运行行 banner portal 进 ChatView
ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
  name: 'conversation.composer.dock', id: 'dsh-inline-studio-running', locale: NS,
}, RunningBanner))
```

`priority` 是 shadowing rank，lower wins；依据是 DSH 的 `docs/subsystems/slots.md`。

## 运行行 banner

- 目标行是 ChatView 底部的 `RunningStatus`（`[data-chat-running]`，文案“正在深度求索中，用时 …”），**没有槽位**。
- 做法：`conversation.composer.dock` 的静默条目先渲染一个隐藏锚点（`[data-dsi-running-anchor]`），再读当前 turn 的 tool-call 节点，`createPortal` 到**本 Chat 视图** `[data-conversation-content]` 内的 `[data-chat-running]:not([data-holding])`；宿主加 `data-dsi-running`，原生子节点用 CSS 隐藏；turn 结束、行进入 holding 或节点消失时 portal 自动卸载。挂载容器用类名 `.dsi-running-main`，不再用固定 id。
- 这是 **DOM 契约**（`data-conversation-content` + `data-chat-running` + `data-holding`），不是 slot 契约。每次挂载都通过锚点 `closest('[data-conversation-content]')` 限定在所属 Chat 视图里，不用全局 `document.querySelector`；因此主对话与侧边对话（实验插件 `dsh-client-ui-sidechat`）各自拥有自己的运行行，互不抢挂、不叠场景。DSH 改这段 DOM 要回来改 `useRunningHost()`。
- 运行行同一时间只归一个插件。dsh-theme-eva 的「运行提示」开启时会在 `[data-chat-running]` 写 `data-eva-running`，并用 `[data-chat-running][data-eva-running]>:not([data-eva-running-status]):not([role="status"])`（0,4,0，`!important`）藏掉所有直接子节点；本插件检测到该属性就整体让位（场景 `.dsi-running-main` 不显示，也不反向藏 EVA 的电源计时条）。关掉「运行提示」后属性消失，`:not([data-eva-running])` 的规则重新生效，场景回到这一行。两套都挂在同一块 DOM 上，只能二选一，不能同屏。
- 8 个工位常驻，按节点映射：`message.stepProcess.thinking` → think；`bash/pwsh/terminal/run_code` → shell；`read/read_image` → read；`write/edit` → write；`grep/glob/inspect` → search；`web_search/web_fetch` → web；`subagent/*` → agent；`todo/goal/plan` → plan；**没有 other 分类**，其余（包括 MCP 工具与插件工具）统一归入 shell（命令）。没有工具在跑时 think 值班。
- 场景存在时用 `RunningScene`（背景 `<img>` + 8 个 NPC）；没有场景才回退到旧的工位胶囊行（带标签/计数/计时）。

## 过程行

### 工具调用行

- 影子替换整棵树，所以展开卡是**自绘**：工具名、状态、参数 JSON、结果文本、耗时、`查看调用详情`、`打开文件`。
- 为什么不用原生卡：`tool.call.toolview` 已由 ui-tool 的 `tool-call` 条目通过 `children` 声明；SlotCore 对已被 live declaration 占用的子槽会抛 `slot "..." is already declared`，影子条目又不会被释放，所以声明不了。要还原原生卡只有两条路：给每个 wire tool name 各注册一次 `tool.call.toolview`（风格不统一），或等 ui-tool 让出声明权。
- 数据只读 `node.data.root`；参数用 `argsRaw`，不碰 `args` 的 lazy reader。`tool-result` 的 `call` 可能为 `null`，`name`/`argsRaw` 已做空值兜底。
- `tool-result.content` 的块用的是 `type: 'text' | 'image'`（不是 `kind`）；按 `type` 取文本，图片显示 `[image]`。
- 锚点：每个调用保留 `data-chat-anchor-key="call:<id>"` / `data-chat-call-id`；详情卡**不重复** anchor，避免同一锚点出现两次。
- 行内最多渲染 40 个调用；参数/结果各截断 4000/6000 字符；详情高度上限 200/340px。
- 行首头像 16px，详情头 44px；chip 文案 `工具名 · 摘要`，末尾 5px 状态点（完成绿、失败红、进行中闪烁），失败时额外显示 `error.name · error.code`。

### 思考行与过程组图标

- 列表里的“思考”行不是 tool-call 节点，而是 shipped `assistant-step` 里的 `ReasoningRow`（`data-variant="think"`），没有槽位可替换。
- `decorateThinkRows()` 用 MutationObserver 把 leading 里的原生 sparkle 隐藏，插入 16×16 的工位头像；原生 leading 也是 16×16，不改变行高。
- 折叠/展开的过程组标题（`[data-process-activity]`）由 `decorateProcessIcons()` 换成当前工位的 16px 圆形头像，按活动实时更新（监听 childList 与属性）；`tools` 活动同样落到 shell。
- 两者都只做视觉，点击展开、正文插槽、交互全部保持原生。

## 主题系统

- 目录：`assets/themes/<id>/` = `theme.json` + `scene.webp` + `idle/` `work/` `heads/` `heads-work/`。素材 PNG / WebP 都行，动画可选；`.webp` 缺失时 `<img>` onError 自动回退 `.png`，反之亦然。
- `theme.json`：多语言 `name`/`description`、`default`、`scene`、`aspect`、`assets`（`{tone}` 模板）、`slots.idle` / `slots.work`（8 个工位的 `left` 中心 / `bottom` 脚底 / `height`，都是百分比）。
- Host 路由（`/inline-studio` 前缀）由宿主的 WebServer 先按 `auth: 'required'`（0.3 的默认）放行一次，被 admitted 的 Peer 会作为 `handler` 的第三个参数送进来；**有 Peer 就不再跑插件自己的门禁**。
- 只有拿不到 Peer 的宿主（0.2.2 之前没有路由准入）才落到 `gate.js`：用宿主的 `connection.requestRejection`（0.2.2）或 `connection.admit`（0.2.3+）做 Host/Origin 与浏览器登录校验，被拒回 401/403/503；宿主没有 `connection` 时只允许回环地址（`fallbackGate`），不再裸奔。
- **陷阱（0.6.1 修）**：Cordis 按「读服务的那个 Context」解析属性，`admit` 内部要读 `connection.authentication`；如果从只声明了 `webServer` 的插件 Context 里调用，它会抛 `cannot get property "connection.authentication" without inject`，而门禁把任何异常都折成 403 —— 于是 0.3 上每个浏览器请求都被自己的门禁拒掉，客户端只剩内置默认主题。所以 `apply()` 里用 `ctx.inject(['connection', 'connection.authentication'], …)` 单独开一个作用域存到 `gateContext`，门禁只从那个作用域读 `connection`（读不到就退回 `hostContext`，兼容没有 `admit` 的老宿主）。
- 具体路由：
  - `GET /registry` 合并包内主题与用户主题，返回 `{ rev, active, themes }`
  - `POST /themes` 保存界面里新建/编辑的主题（Origin 校验 + 64MB 上限 + 临时目录原子替换）
  - `POST /copy` 复制内置主题成可编辑副本；`POST /delete` 删除用户主题
  - `GET /themes/<id>/<path>` 提供用户主题素材
- 内置主题素材走 `require.asset('plugins/@fictionking/dsh-running-theme/assets/...')`；用户主题走上面的 GET 路由。
- 客户端 `useTheme()` 读主题：`themeImage()` 拼素材、`themeScene()` 拼背景、`themeSlot()` 决定 idle/work 位置、`themeLabel()` 按 `navigator.language` 取名。
- 切换主题 = 写 `localStorage['dsh-running-theme:theme']` + `setThemeState`，聊天区立即重绘；切主题后 `preloadTheme()` 预载 32 个素材 URL 防闪白。
- `assets/themes/registry.svg` 只是离线/调试兜底，由 `npm run themes` 或 Host apply 时重写；**不要手改**，运行时客户端读 Host 路由。读失败时（403/网络错误）选择主题窗口会显示原因 + 「重试」，不再只摆一个默认主题假装正常。

## 主题界面

- 首页：当前主题预览 + 更换 / 新建；更换列表里点卡片即启用；打开页面时 `refreshThemes()` 重拉一次 registry。
- 新建/编辑在浮层里：站位可以用鼠标拖；点选角色（canvas 里点一下，或 Tab 聚焦）后用提示行上的 `← ↑ ↓ →` 按钮微调，单击移动 1 屏幕像素、按住 Shift 移动 5 像素；按钮和方向键会按设计画布 padding box 的实际宽高（扣掉 1 px 边框）把像素换算成百分比（保留 6 位小数）写回 `slots`，拖拽也保留同等精度；站位是百分比，运行行里背景整体缩放时仍按比例生效；「整体」分页排在「空闲 / 干活」之前且是默认分页，选中某个角色后拖动或按微调键会把这个角色的空闲与干活站位**一起平移**，一次算出的位移对该角色的两组坐标统一生效，相对间距不变（当前相位保持实心、另一相位以半透明参照显示；该分页下缩放/反转不可编辑，仍按空闲/干活分别设置）。选择主题是单列大预览；演示 `useThemeDemo` 每 4000ms 切一个工位（idle → work，正好播完 2 轮 2 秒动画），编辑器里点「演示」才播草稿。
- 每个 NPC 行末有缩放（数字输入，原生上下箭头，1% 一步）和左右反转（⇋）两个控件，作用于**当前「空闲 / 干活」分页**——两张图各有独立的值。编辑器、预览和横幅共用同一套 CSS transform（以脚底为原点、不裁切）。**保存时只把值写进 `theme.json` 的 `npc`，不改写图片**：在画布里重绘会在放大时裁掉超出画布的部分，所以一律渲染时应用——动图和静态图表现一致，放大也不会缺胳膊少腿。头像不做变换（它是列表里的圆形小像，跟随的是同一张图）。
- 保存：客户端把图片统一转 WebP（动图原样保留）后 base64 上传，Host 写到 `~/.dsh/inline-studio/themes/user-<timestamp>/`。

## 素材与动画

- NPC 来自一张 3×3 小镇九宫格（`assets/themes/cozy-town/source-sheet.jpg`，第 9 格空）。流水线：切 9 格 → 逐帧四角 flood fill 去米白底 → 取窗口内所有帧的并集 bbox（固定裁切不抖）→ 预乘 alpha 缩放 → 透明动画 WebP。
- 8 个角色的 idle 与 work 共用一个**全局方形裁切框**，保证彼此相对大小和站位一致；输出 10 帧 / 5fps / 128px（idle、work 都是 2 秒循环）。
- work 素材在工作视频里偏小，成品是**在图片层整体放大 10%（脚底为锚点）**，脚本本身不带缩放参数。
- 头像用 `out/头像.png` 手工扣好的 8 个正圆，按 3×3 取 alpha 边界、统一正方形边长，存 `heads/<tone>.png`；`head` / `headWork` 都指向这张静图。
- 场景图 2048×1152，裁黑边 + 四角去黑后存 1600×312（`aspect: 5.128`）。
- **场景背景必须用 `<img>`**，不能用 CSS `background-image`：同一相对 URL 在 Electron 页面里作为背景不渲染，作为 `<img src>` 正常。
- 场景里 NPC 高度为场景高的 40%（`slots.height`），banner 高度随聊天宽度自适应。
- `require.asset` 不存在（测试/预览）或图片 404 时，`Sprite` / `Avatar` 回退成原来的 SVG 小精灵。

## 商店截图

`assets/screenshots/*.png` 是插件市场的封面与详情图，仓库根目录的 `screenshots.json` 声明它们。市场构建脚本从插件自己仓库的 `HEAD` 读这个文件，路径相对仓库根，最多 8 张。

- 主题类条目的封面只用第一张，而且是 16:10 的一块大图；超过 3.2:1 的图会被市场丢掉（README 里 1024×200 的演示条因此不能当封面）。
- 目前三张：小镇工坊运行行（封面）、办公室运行行、工具行展开态。脚本用假的主题注册表把 `client.js` 各启一份，分别渲染两套内置主题。
- `npm run shots` 用真实组件（运行行、工具行、展开态）渲染 `out/market-*.html`，再调无头 Chrome 截成 1600×1000 PNG。文案是演示用的，图里不出现本机绝对路径。
- 市场每天 02:23 UTC 重建，作者自己的 `screenshots.json` 优先于市场仓库里的 `data/screenshots.json`；发布出来的图片地址会带 ETag 版本号，换图保持文件名不变也会刷新。

## 视觉与无障碍

- 样式是行内 `<style>` + class；`prefers-reduced-motion` 下停掉动画和状态点。
- 文本颜色继承 `--dsw-alias-*` / `--dsh-content-font-size-*`；只有小精灵本体用固定配色（属于 artwork）。`--ds-font-family-code` 不存在，用系统等宽栈。
- 运行行只有一个 visually-hidden 的“正在深度求索”给读屏，视觉上无标签、无计数、无计时。

## 已知限制

- 折叠的过程组只显示 Chat 原生摘要，**展开后**才看到插件渲染的 chip；要在折叠态也换，得替换 `turn-process` / `assistant-step`，代价很大。
- 思考正文在当前 profile 被 `@deepseek-ai/dsh-experimental-cot-translation-bundle` 的 0 号占位遮住（有意让位）；停用那个 bundle 后本插件正文才生效。折叠时的预览行始终是原生文本。
- Slots inspector 里所有 client 包的 registrant 都显示为 `WC`，不能靠它区分插件，要看优先级和实际渲染。
- 详情卡是自绘，不是 ui-tool 原生卡（原因见上）。
- 与 dsh-theme-eva 的「运行提示」互斥：EVA 开启时运行行显示内部电源计时、本插件场景隐藏；关掉「运行提示」即回到本插件。

## 验证

```bash
npm test        # 30 条断言：优先级、点击展开、失败/准备中、子调用、思考正文、banner 与 portal 清理、多 Chat 视图隔离、主题页、整体、宿主请求门
npm run preview # 生成 out/preview*.html，可再用无头 Chrome 截图
npm run shots   # 重建 assets/screenshots/*.png（插件市场封面）
```

手动回归（GUI 里）：

1. 展开一轮对话的过程组 → 应看到一排头像 chip，而不是原生 `>` 行；点 chip 看参数/结果。
2. “查看调用详情”打开轨迹；文件类调用“打开文件”打开右侧面板。
3. 运行中 → 底部是一条街景，干活的那位切动画；没有工具在跑时 think 值班。
4. 插件页切换主题 → 聊天区立即重绘；新建主题保存后立即可用。
5. 若还是原生行：看控制台有没有 `slot entry crashed`，再用 slot inspector 确认 `conversation.chat.node` 的 `key=tool-call` 优先级是否为 -10。

## 回滚

```bash
# 界面：插件 → 已安装 → 卸载；或
plugin_manager remove_bundle target=@fictionking/dsh-running-theme
```

卸载会清掉 profile 的 bundle 行与软链，仓库文件不受影响。

## 关键路径

- 本机安装（deploy 产物）：`~/.dsh/plugins/@fictionking/dsh-running-theme`
- profile：`~/.dsh/profiles/desktop`（`package.json` / `node_modules` / `pnpm-lock.yaml`）
- 用户主题：`~/.dsh/inline-studio/themes/<id>/`
- 会话转写：`~/.dsh/sessions/<workspace-slug>/<session>/session.v4.jsonl.zstd`（`zstd -dc` 解压）

## 待办

1. 折叠态也显示角色：研究替换 `turn-process` 组头（有 `useChatGroup` 钩子），要复刻展开/收起、动效与 `data-chat-*` 契约，风险高。
2. 思考正文的归属：保持让位 CoT 翻译，还是用 Config 暴露 priority 开关。
3. 插件 Config：动画开关、chip 密度、是否投射 sub-call。
4. 工位 banner 目前固定 8 个；按 profile 配工位要跟 Config 一起做。
5. 测试补 `openFile` / `inspectCall` 回调、长输出滚动，以及“锚点唯一”的正向断言。
