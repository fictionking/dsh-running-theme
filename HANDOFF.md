# 交接说明 · @fictionking/dsh-running-theme（仓库目录 dsh-inline-studio）

> 写给下一个会话（尤其是创造模式）接手用。当前会话没有失败，只是把“已验证 / 未验证 / 为什么这样实现”固定下来，避免从头摸索。

- 仓库：`/Users/wjn/code/dsh-running-theme`
- 运行环境：DSH Desktop `0.2.2-rc.5`，profile `desktop`
- 插件包：`@fictionking/dsh-running-theme@0.2.0`
- 插件状态：已安装，`plugin_manager` 返回 `application: applied`，`warnings: []`

## 一句话

把对话里的工具调用节点换成“一排小精灵”，点开看参数/结果/耗时；思考正文换成小精灵 + 原始思维链。全部在 Client 侧从 Chat Node Store 读取，宿主不落盘。

![折叠态：一排小精灵](assets/preview-collapsed.png)

![展开态：参数与结果](assets/preview-expanded.png)

> 两张图由 `npm run preview` + headless Chrome 用**真实组件代码**和**真实会话数据**渲染，不是 GUI 实拍；GUI 内的最终排版仍需展开过程组后确认。

## 已验证（2026-12-03 14:26）

1. **运行中的 GUI 确实加载了新的 Client 模块。** 不是靠猜：
   - 用 `cordis_inspect_query`（client / Slots）看 `conversation.chat.node`，`key=tool-call` 有一条 `priority: -10, active: true` 的占用——全仓库只有本插件注册 -10；
   - 把源码里的 `-10` 临时改成 `-11`，不改页面、不重启，几秒后再查，线上占用变成 `-11`——证明 dsh-client-hmr 会热替换本 bundle；
   - 已改回 `-10`。
2. **之前“看起来还是原生行”的原因不是加载失败。** 当前 profile 的 `ui-chat.transcriptView` 是 `standard`，`stepGrouping: collapsed`：一个 Turn 的过程被折叠成一条摘要（截图里的“准备运行命令 · …”“深度求索中，用时 …”就是组摘要），单个 tool-call 节点只有在**展开过程组后**才会经过 `conversation.chat.node`。所以折叠态看到原生摘要行是预期行为。
3. **思考正文的优先级冲突已定位。** `conversation.chat.reasoning.body` 线上占位：
   - `priority 0`（active）= `@deepseek-ai/dsh-experimental-cot-translation-bundle` 的翻译正文（源码里 `register({name, locale, inject})`，未写 priority，默认 0）；
   - `priority 50`（inactive）= 本插件；
   - `priority 100`（inactive）= 官方正文。
   结论：本插件的思考正文在当前 profile 下**不会渲染**（被翻译正文遮住）。这是有意保留的取舍，见下。
4. **顺手修掉一个会让详情卡变丑的真 bug。** tool-result 的 `content` 块用的是 `type: 'text' | 'image'`，不是 `kind`；旧代码按 `kind` 判断，结果把整个块 `JSON.stringify` 成转义字符串显示。现在按 `type` 取文本，图片显示 `[image]`。

## 工位 banner（2026-12-03 追加）

- 目标行是 ChatView 底部的 `RunningStatus`（`[data-chat-running]`，文案“正在深度求索中，用时 …”），它**没有槽位**。
- 做法：在 `conversation.composer.dock` 注册一个静默条目（`id: dsh-inline-studio-running`），用 `useChat` 读当前 turn 的 tool-call 节点，`createPortal` 到 `[data-chat-running]` 里；宿主加 `data-dsi-running`，原生子节点用 CSS 隐藏。turn 结束节点消失时 portal 自动卸载。
- **所有工位常驻**：思考 / 命令 / 文件 / 写入 / 搜索 / 网络 / 代理 / 计划（`工具` 仅在有 other 调用时出现）。没活的工位 `data-idle` 变淡，有活的 `data-active` 亮起并播放动画；没有工具在跑时“思考”亮起。
- 文案映射：“正在分析请求”（`message.stepProcess.thinking`）属于**思考**工位；`bash/pwsh/terminal/run_code` → 命令；`read/read_image` → 文件；`write/edit` → 写入；`grep/glob/inspect` → 搜索；`web_search/web_fetch` → 网络；`subagent/*` → 代理；`todo/goal/plan` → 计划。
- 风险：这是 DOM 契约（`data-chat-running` + 宿主内 portal），不是 slot 契约；DSH 改这段渲染时要回来改 `useRunningHost`。

## NPC 空闲动画（2026-12-03 追加）

- 形象来自一张 3×3 小镇卡通风九宫格（`assets/themes/cozy-town/source-sheet.jpg`，含周边道具），第 9 格留空。
- 空闲视频是 720×720 / 24fps / 10s 的整张九宫格动画；脚本 `scripts/build-npc-idle.py` 负责：
  切 9 格 → 每帧四角 flood fill 去米白底（阈值 70，顺带去阴影）→ 取窗口内所有帧的并集 bbox（固定裁切、不抖）→ 预乘 alpha 缩到 64px → 8fps / 2.5s / 质量 80 的透明动画 WebP。
- 循环：脚本在每个角色里搜索“首尾最接近”的 60 帧窗口（seam diff 1.6–4.1），直接循环没有明显跳帧。
- 产物：`assets/themes/<id>/idle/<tone>.webp` 等，按主题分目录；页面里用 `require.asset(...assets/themes/<id>/...)` 取 URL。
- 尺寸：banner 48px 全身；列表 chip 36px 圆形头像（子调用 30px）；详情头 44px；思考行 36px。WebP 源 128px，头像是 128px PNG。
- 头像：`build-npc-head-video.py` 从 idle/work 视频切头，逐帧去底并**把「工位色 15% 圆底 + 头像」烘焙进每帧正圆**，输出 128px 动图 WebP；`build-npc-heads.py` 改为输出静态 WebP，保留作回退/快速切图工具。
- 回退：`require.asset` 不存在（测试/预览）或图片 404 时，`Sprite`/`Avatar` 自动退回原来的 SVG 小精灵。
- 注意：加 `"./assets/*": "./assets/*"` 到 package.json 的 exports 后，**没有重启也能生效**（已在运行中的 App 里验证）；若哪天 404，先看这个导出。
- 空闲/干活对齐版：`scripts/build-npc-selected-both.py` 同时读 `out/idle` 与 `out/work` 的 `sel`，把**所有人物、两种状态**的选中帧并集出一个**全局共享的方形裁切框**（本次 232×232，等于整个 cell），所以 8 个角色之间的相对大小和站位与原始九宫格一致；idle/work 各生成 10 帧 5fps 的 128px WebP。
- 场景 `slots` 统一 `bottom: 8, height: 40`，只保留不同 `left`；`slots.work` 与 `slots.idle` 完全相同，切换只换动画不跳位置。客户端 fallback 同步。
- 头像改用手工扣好的 `out/头像.png`：按 3×3 取 8 个头像的 alpha 边界，最大边（209px）作为统一正方形边长，居中保存为 `heads/<tone>.png`；`head` / `headWork` 都指向这张静图，不再用逐帧动图。
- 干活帧最终版（2026-12-03 再修正）：工作视频里人物略小，按用户要求**只改图片**把 work WebP 整体放大约 10%（以脚底为锚点），`build-npc-selected-both.py` 本身保持通用、不带缩放参数；以后再生成需要手动做同样的图片放大。
- 干活帧最终版：用户在 `out/work/<tone>.json` 同样选了 10 帧，`build-npc-idle-selected.py <视频> out/work assets/themes/cozy-town work` 与 `build-npc-head-selected.py ... heads-work` 生成 10 帧 5fps 的 work / heads-work；idle 和 work 都是 2 秒循环。
- 切换规则：状态是 running/preparing/thinking 时用 work 套图，done/failed/空闲用 idle；`apply()` 里 `preloadNpcAssets()` 预载 32 个 URL，切图不闪白。
- 干活视频 10s，取 2s 窗口（16 帧 @8fps），seam diff 1.2–1.9；循环同样无跳帧。

## 街景 banner（2026-12-03 追加）

- 背景图 2048×1152，四周大块黑底。脚本裁掉黑边（内容 bbox 72,378–1976,727 + 14px 留白）、四角 flood fill 去黑、缩到 1600×312（比例 1600/312），存 `assets/themes/<id>/scene.webp`。
- **背景必须用 `<img>` 画，不能用 CSS `background-image`**：同一相对 URL 在 Electron 页面里作为 `background-image` 不渲染，作为 `<img src>` 正常；踩过一次，别再改回 CSS 背景。
- 8 个 NPC 按 `SCENE_SLOTS` 的百分比 left/bottom 站在街面上，高度 38%–42%（相对场景高），全部不透明；只有“干活”那位换成 work WebP 并上移 2px。
- 去掉了工位文字、计数和计时；无障碍只保留一个 visually-hidden 的“正在深度求索”。
- 场景宽高比固定，banner 高度随聊天宽度自适应；测试覆盖“场景替代胶囊、无标签、背景 img 存在”。

## 思考行头像（2026-12-03 追加）

- 列表里的“思考”行不是 tool-call 节点，而是 shipped `assistant-step` 里的 `ReasoningRow`（`data-variant="think"`），没有插槽可替换；直接换会牵动整条 assistant 渲染。
- 做法：`decorateThinkRows()` 用 MutationObserver 扫 `[data-variant="think"]`，把 leading 里的原生 sparkle SVG 标记隐藏，插入 16×16 的 `think-head.png` 正圆头像，和工具行头像统一；原生 leading 就是 16×16，不再改行高。Observer 会在 React 重渲染后补回。
- 只影响视觉，点击展开、正文插槽、交互都保持原生。

## 过程组图标（2026-12-04 追加）

- 折叠/展开的过程组标题（`[data-process-activity]`）里，原生 activity 图标被 `decorateProcessIcons()` 替换成当前工位的静态头像：按 `data-process-activity` 映射到 think/read/write/search/shell/web/agent/plan，16px 圆形，随活动变化实时更新。
- 和“思考行”一样是 DOM 装饰（该标题没有插槽），MutationObserver 监听 childList 与 `data-process-activity` 属性。

## 主题化（2026-12-03 追加）

- 目录：`assets/themes/<id>/` 下放 `theme.json`、`scene.webp`、`idle/`、`work/`、`heads/`、`heads-work/`（PNG / WebP 均可，动画可选；`.webp` 缺失会在 `<img>` onError 时自动试 `.png`，反之亦然）。`theme.json` 描述多语言名称/介绍、`default`、背景文件与宽高比、素材路径模板 `{tone}`、以及 `slots.idle` / `slots.work` 里 8 个工位的 `left/bottom/height` 百分比。
- Host 半边现在注册 `/inline-studio` 前缀路由：`GET /inline-studio/registry` 合并「包内 `assets/themes/*`」和「`~/.dsh/inline-studio/themes/*`」返回主题目录；`POST /inline-studio/themes` 保存 UI 创建/编辑的主题（Origin 校验 + 64MB 限制 + 临时目录原子替换）；`GET /inline-studio/themes/<id>/<path>` 提供用户主题素材。
- 旧的 `assets/themes/registry.svg` 仍由 `npm run themes` / Host 启动时生成，仅作离线/调试兜底；运行时客户端读 Host 路由。
- 组件全部通过 `useTheme()` 读主题：`themeImage()` 拼素材 URL，`themeScene()` 拼背景，`themeSlot()` 决定 idle/work 位置，`themeLabel()` 用 `navigator.language` 取名称/介绍（挂在场景的 title 上）。
- 加主题：新建目录 + 写 `theme.json` + 放素材，跑 `npm run themes` 或重启（Host 会重建 registry）。不要手改 `registry.svg`。已用“把 scene 换成 source-sheet.jpg”实测过切换链路（整张九宫格被拉伸显示），随后已还原。

## 主题管理界面（2026-12-03 追加）

- 注册在 `plugins.bundle.config`（key `@fictionking/dsh-running-theme`，即 bundle 包名），`view:'page'` 渲染完整界面，`view:'summary'` 只显示当前主题名。
- 首页：当前主题预览（背景 + 8 个 idle 图）、更换主题 / 新建主题。
- 更换：列出 `themeState.themes`（内置 registry + 本地），点卡片即 `setActiveTheme`，写 `localStorage['dsh-inline-studio:theme']`，聊天区通过 `useTheme()` 立即重绘。
- 新建/编辑都在独立浮层窗口里：选择主题是单列大预览、自动轮播演示（`useThemeDemo` 每 900ms 切换一个工位：idle → work）；编辑器里点「演示」才播放草稿效果。
- 保存走 `POST /inline-studio/themes`：客户端把 PNG/JPEG 等统一转成 WebP（动图 WebP 原样保留），base64 上传；Host 写到 `~/.dsh/inline-studio/themes/<id>/` 并原子替换，返回新 registry；主题 id 形如 `user-<timestamp>`。
- 打开插件页时 `refreshThemes()` 重新拉一次 registry，外部新增目录不用重启页面；聊天区通过 `setThemeState` 立即重绘。
- 主题切换后 `thinkPainter()` 会同步更新“思考”行头像；`preloadTheme` 对本地主题跳过（object URL 已在内存）。
- 界面预览截图：`assets/preview-theme.png`（`npm run preview` 生成，含首页/选择/新建三段）。

## 当前实现

| 路径 | 作用 |
|---|---|
| `package.json` | bundle manifest：`dsh.bundle.patch`、`dsh.client`、`exports`、`files`、`scripts` |
| `cordis.patch.yml` | 插入 `dsh-inline-studio` 这一行 |
| `index.js` | Host 半边，空 `apply()`，不写任何持久化 |
| `client.js` | 全部 UI 与槽位注册逻辑（约 470 行） |
| `locale/zh.json` / `locale/en.json` | 插件管理页的标题与描述 |
| `icon.svg` | 原创图标（小精灵 + 加号徽标） |
| `test/render.test.mjs` | 11 个 DOM/SSR 断言（注册优先级、点击展开、失败/准备中、子调用、思考正文、工位 banner 与 portal 清理） |
| `test/fixtures/tool-blocks.json` | 从真实会话 JSONL 里摘出的 tool-result 块 |
| `scripts/preview.mjs` | 生成 `assets/preview.html`（可再截图） |
| `scripts/build-preview-webp.py` | 用真实主题素材合成 `assets/preview-theme.webp`（README 演示动画） |
| `scripts/build-npc-idle.py` | 从九宫格 MP4 生成 8 个透明全身 WebP（idle/work） |
| `scripts/build-npc-heads.py` | 从九宫格静图切 8 个正圆头像 PNG |
| `scripts/build-npc-head-video.py` | 从九宫格 MP4 生成 8 个正圆头像 WebP |
| `assets/preview-*.png` | 组件静态渲染预览 |
| `assets/preview-theme.webp` | 8 个工位轮流 idle→work 的动画（1024×200，64 帧 / 12.8s，透明背景循环） |

### 槽位

```js
// 影子替换工具调用树：同 key、更低 priority，数字小的赢
ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
  name: 'conversation.chat.node',
  key: 'tool-call',
  priority: -10,
  locale: NS,
}, ToolStudio))

// 思考正文：官方 100、翻译插件 0，这里 50 只压官方，不压翻译
ctx.slots.inject('conversation.chat.reasoning.body', () => ctx.slots.register({
  name: 'conversation.chat.reasoning.body',
  priority: 50,
  locale: NS,
}, ReasoningStudio))
```

依据：`docs/subsystems/slots.md` 明确 `priority` 是 single/list/keyed/hoc 的 shadowing rank，“lower values run or render first”；ui-tool 的 `tool-call` 使用默认 0。

### 为什么展开卡是自绘，而不是原生工具卡

原计划是“影子替换树 + 展开时通过 `tool.call.toolview` 渲染原生原子卡”。**这条路在当前版本走不通**：

- `tool.call.toolview` 已由 ui-tool 的 `tool-call` 条目通过 `children` 声明；
- SlotCore 的 `register()` 在声明子槽时，若该槽已有 live declaration 会直接抛：
  `slot "..." is already declared (by an entry in "conversation.chat.node" ...)`
- 影子条目本身不被释放，所以我们的条目无法再声明同一个 child slot。

因此当前 `CallDetail` 自行渲染：工具名、状态、参数 JSON、结果文本、耗时、Inspect、打开文件。功能可用，但**不是** ui-tool 的原生卡片。若必须还原原生卡，只有两条路：

1. 不替换树，改为给每个 wire tool name 注册 `tool.call.toolview`（工作量大、且未注册的工具仍是原生卡，风格不统一）；
2. 等 ui-tool 提供可复用导出或把声明所有权让出来。

这一点建议写进后续 issue，不要重复踩。

### 其他

- 工具数据只读 `node.data.root`；参数用 `argsRaw`，不去碰 `args` 的 lazy reader。
- tool-result 的 `call` 可能是 `null`（找不到 start 事件时），`name`/`argsRaw` 都做了空值兜底。
- 每个调用保留 `data-chat-anchor-key="call:<id>"` / `data-chat-call-id`；**详情卡不再重复** `data-chat-anchor-key`，避免同一锚点出现两次。
- 行内最多渲染 40 个调用，防止超大 PTC 树撑爆。
- 小精灵按工具岗位着色（shell 橙、read 蓝、write 紫、search 青、web 紫、agent 粉、plan 绿），chip 末尾有 5px 状态点：完成绿、失败红、进行中品牌色闪烁。
- chip 文案为 `工具名 · 摘要`（命令 / 文件名 / pattern / query / url / description），超长省略。
- 文本颜色全部继承或使用 `--dsw-alias-*` / `--dsh-content-font-size-*`；只有小精灵本体用固定颜色（属于 artwork）。`--ds-font-family-code` 不存在，已换成系统等宽栈。
- 动画使用行内 `<style>` + class，`prefers-reduced-motion` 下连同状态点一起关闭。

## 怎么继续验证

1. GUI 里把本轮“深度求索中 / 已完成 · N 步”的过程组**展开**，应看到一排 chip（而非原生 `>` 行）；点 chip 展开参数/结果。
2. 点“查看调用详情”应打开轨迹；文件类调用的“打开文件”应打开右侧面板。
3. 思考正文：当前 profile 里被 CoT 翻译插件遮住，属于预期。要看小精灵正文，先在插件里停用 `@deepseek-ai/dsh-experimental-cot-translation-bundle`。
4. 若仍是原生行：
   - 看浏览器控制台是否有 `slot entry crashed`；
   - `cordis_inspect_query` 查 `conversation.chat.node` 是否还有 `priority < 0` 的 `tool-call`；
   - 确认 profile 的 `cordis.patch.yml` 与 bundle 列表仍包含它。

## 已知限制 / 风险

- 折叠的过程组里看不到 chip（Chat 原生摘要行为，不是插件问题）；要“折叠态也显示小精灵”必须替换 `turn-process` 或 `assistant-step`，代价很大。
- 思考行只有“正文”被替换，折叠时的预览行仍是 Chat 原生文本。
- 展开详情高度上限 200/340px，超长输出会滚动；参数与结果各截断 4000/6000 字符。
- 失败时显示 `error.name · error.code` 徽标，正文仍是 content 里的 `Error: …` 文本。
- Slots inspector 里所有 `dsh.client` 包的 registrant 都显示为 `WC`（Client 模块运行时的共享 fiber 名），**不能**靠 registrant 区分插件；要看优先级/组件行为。
- 文件权限当前是 `600`（write 工具创建），如需分享可 `chmod 644`。

## 部署（tarball → 稳定目录）

- `npm run deploy`：`npm pack` 出版本化 tarball → 解压覆盖到 `~/.dsh/plugins/@fictionking/dsh-running-theme` → profile（默认 `desktop`，`--profile` 可换）的 `package.json` 依赖、`node_modules` 软链、`pnpm-lock.yaml` 三处指到这个目录。
- 运行时不读仓库路径：仓库改名、移动、删掉都不影响插件；以后改代码跑一次 deploy 即可。宿主半侧由 HMR 自动重载（已实测：改文件后 `/inline-studio/registry` 的 `rev` 变化），客户端刷新浏览器。
- 历史：2026-12-04 之前 profile 是 `link:` 到开发目录，仓库改名后插件“半死”——Host 的 `ROOT` 还是旧路径，`/inline-studio/registry` 返回空、素材 404、插件列表里 bundle 变 `availability: missing`。现已迁移到上面的稳定目录。
- 版本号与发版顺序见 `AGENTS.md`：`package.json` 是唯一来源，`CHANGELOG.md` 与 tag 同步，npm 发布后 push。

## 回滚

```bash
# 通过 plugin_manager
plugin_manager remove_bundle target=@fictionking/dsh-running-theme
# 或界面：插件 → 已安装 → 卸载
```

卸载后 profile 的 bundle 列表与软链会一并清理；仓库文件不受影响。

## 关键位置

- 安装日志：`~/.dsh/profiles/desktop/.plugin-manager/logs/operation-CC1P2E/pnpm.log`
- profile 软链：`~/.dsh/profiles/desktop/node_modules/@fictionking/dsh-running-theme` → `~/.dsh/plugins/@fictionking/dsh-running-theme`（deploy 产物，不是仓库）
- 会话转写：`~/.dsh/sessions/--Users-wjn-code-dsh-inline-studio--/<session>/session.v4.jsonl.zstd`（`zstd -dc` 解压）
- 测试：`npm test`；预览：`npm run preview` → `assets/preview.html`

## 下一步建议（按优先级）

1. 由用户实拍确认展开组后的 chip 尺寸/间距，再微调 `CSS` 里的 `padding`、`max-width`、字号。
2. 决定思考正文的归属：保持“让位 CoT 翻译”，还是用插件 Config 暴露开关（`priority` 二选一），或改成和翻译插件协作。
3. 若要在折叠态也看到小精灵：研究替换 `turn-process` 组头（有 `useChatGroup` 钩子），但要复刻展开/收起、动效与 `data-chat-*` 契约，风险高。
4. 插件 Config：动画开关、chip 密度、是否投射 sub-call；先用 `Config` + `configForms` 做，再考虑 settings 行。
5. 工位 banner 目前固定 8 个工位；若要“按 profile 配工位”，与下面的 Config 一起做。
6. 把 `test/render.test.mjs` 扩到 `openFile`/`inspectCall` 回调与长输出滚动；补一条“锚点唯一”的断言（已有 `detail 不重复 anchor` 的反向断言）。
