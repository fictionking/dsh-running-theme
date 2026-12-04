# Changelog

版本号以本文件与 `package.json` 的 `version` 为准；发版时打 `vX.Y.Z` tag。

## 0.2.2 — 2026-12-04

- README 增加安装方式：npm 包名与地址、GitHub 仓库与 Release 离线包。
- 每个版本把 npm 打包产物（`.tgz`）同步上传到 GitHub Release。

## 0.2.1 — 2026-12-04

- 新增 `npm run deploy`：`npm pack` 后装到 `~/.dsh/plugins/@fictionking/dsh-running-theme` 并把 profile 指过去，插件不再依赖仓库路径。
- 新增 `AGENTS.md`：版本号规则与发布顺序（改版本 → 提交 → 打 tag → deploy → npm publish → push）。

## 0.2.0 — 2026-12-04

- 插件改名为 `@fictionking/dsh-running-theme`（仓库目录同步改名），并更新主题注册表与测试夹具。
- 过程组标题、思考行前面的图标改用当前工位的圆形头像，跟随活动实时变化。
- 头像改用手工扣好的静态图，替代逐帧动画，更清晰也更省内存。
- 支持删除界面里新建的本地主题；打开主题选择器时自动刷新目录。
- Host 侧负责复制用户主题素材，不再让浏览器去抓远端图片。
- 调整「小镇工坊」主题：整体上移 2%，干活素材按脚底锚点放大 10%，人物统一裁切框。
- 去掉主题演示里的高亮/缩放，每个动作完整播放两轮动画。
- README 改成只讲功能，并加入主题演示动画 `assets/preview-theme.webp`（透明背景，1024×200，64 帧 / 12.8s）。
- 新增 `scripts/build-preview-webp.py`：用真实主题素材与 `slots` 合成该动画。

## 0.1.0 — 2026-12-03

- 首个版本：「正在深度求索」运行行换成小镇街景 + 8 个工位 NPC，空闲/干活两套循环动画。
- 工具调用行换工位头像（带状态点），思考正文换思考中的小人，保留原始思维链。
- 主题体系：`assets/themes/<id>/` 目录 + `theme.json`；插件详情页可预览、切换、新建、编辑、复制主题。
