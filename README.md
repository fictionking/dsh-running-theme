# dsh-inline-studio

把 DSH 对话记录里的**过程行**（工具调用 / 思考）就地换成**一排小动画**的纯客户端插件。
不写宿主持久化快照，不产生 `.dsh-studio/` 目录。

## 目标

- “正在深度求索”行 → 一条小镇街景 banner，8 个 NPC 直接站在街上（无标签/计数/计时），干活的那位切工作动画
- 8 个工位各有一个 Q 版 NPC（动森风）：banner 用 48px 全身透明 WebP，空闲/干活两套循环动画
- 工具调用行 → 36px 圆形头像（按工位配色、带状态点），空闲/干活两套；执行中的调用切到干活头像
- 思考正文 → 思考中的小人 + 原始思维链
- 数据全部来自 Chat Node Store（客户端），宿主半侧为空

## 落点（DSH 0.2.2-rc.5）

| 插槽 | 用途 |
|---|---|
| `conversation.chat.node` key `tool-call`（priority -10） | 影子替换整个工具调用树渲染器 |
| `conversation.chat.reasoning.body`（priority 50） | 替换思考正文（官方 100，CoT 翻译 0） |
| `conversation.composer.dock`（静默宿主） | 把工位 banner portal 进 ChatView 的 `[data-chat-running]` 行 |
| `assets/npc/scene.png` | 裁掉上下空白的街景背景（透明底） |
| `assets/npc/*-idle.webp` | 8 个工位的空闲动画（128px 源，8fps、2.5s、透明、循环） |
| `assets/npc/*-head.png` | 8 个工位的圆形头像源（128px、正圆已烘焙） |
| `assets/npc/*-work.webp` / `*-head-work.webp` | 干活时的全身/头像循环动画 |

## 状态（2026-12-03）

- 已安装为 `@local/dsh-inline-studio@0.1.0`，Host 侧 `application: applied`
- 运行中的 GUI **已确认**加载本模块：线上 `tool-call` 占用为 -10，且改源码后 HMR 热替换生效
- `tool.call.toolview` **不能**再由影子条目声明（ui-tool 已声明，重复声明会激活失败），所以展开卡是插件自绘，不是原生工具卡
- 折叠的过程组只显示 Chat 原生摘要；展开后才看到 chip（`standard` 转录视图的预期行为）
- “正在深度求索”行由 ChatView 直接渲染、没有自己的槽位，因此用静默 dock 条目 + DOM portal 接管；DSH 改 `data-chat-running` 契约时需同步调整
- 思考正文被 `dsh-experimental-cot-translation-bundle` 的 0 号占位遮住，属有意让位；停用该 bundle 后本插件正文生效

## 开发

```bash
npm test        # 10 个 DOM/SSR 断言
npm run preview # 生成 assets/preview.html（可再用 headless Chrome 截图）
python3 scripts/build-npc-idle.py <闲置九宫格.mp4>  # 重新生成 8 个空闲 WebP
python3 scripts/build-npc-heads.py                  # 重新切 8 个圆形头像
python3 scripts/build-npc-head-video.py <干活九宫格.mp4> work  # 干活头像动画
```

完整交接、验证步骤、限制与回滚见 [HANDOFF.md](HANDOFF.md)。
