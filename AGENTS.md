# AGENTS.md

在这个仓库里干活（人或 AI）的约定。**发布相关的规则是硬要求**，每次发版都必须按顺序执行。

## 先读什么

- 要改代码：先读 [`docs/development.md`](docs/development.md)——插槽、运行行 portal、主题系统、素材管线、已知限制都在那里。
- 要发版：先读 [`docs/release-ci.md`](docs/release-ci.md)——CI 自动发布（OIDC trusted publishing）的配置、逐段说明与排障记录。
- README 面向普通用户，只写功能，不要往里塞实现细节。

一句话架构：纯客户端从 Chat Node Store 读对话；`client.js` 承担全部 UI 与插槽；`index.js`（Host）只提供主题注册表和主题文件路由，不落对话快照。

## 版本号规则

- **唯一来源是 `package.json` 的 `version`**；`CHANGELOG.md` 最新一节的标题、git tag 都必须与它一致。
- 采用语义化版本，当前处于 `0.x`：
  - 修 bug、只改内部实现、文档 → **patch**（`0.2.0` → `0.2.1`）
  - 新增功能、换主题素材、改交互外观 → **minor**（`0.2.x` → `0.3.0`）
  - 插件契约变更（槽位、配置项、主题 `theme.json` 格式不兼容）→ 1.0 之前仍走 **minor**，但必须在 CHANGELOG 里写明 breaking；1.0 之后走 major。
- **已发布的版本号不可复用**：内容有变化就发新版本，不要改已 push 的 tag，也不要覆盖 npm 上已有的版本。
- tag 统一 `vX.Y.Z`，用 **annotated tag**（`git tag -a`，轻量 tag 不会被 `git push --follow-tags` 推上去），且必须指向产生该版本的提交。
- 只改文档、不想发版时，可以只 push；下次发版时再把版本号与 CHANGELOG 一起补上。

## 发布流程（按顺序，不许跳步）

```bash
npm test                                   # 1. 必须全绿
# 2. 在 CHANGELOG.md 顶部加新版本一节，写清新增/修改/修复
npm version patch --no-git-tag-version     # 3. 或 minor，同步 package.json
git commit -am "chore(release): X.Y.Z"     # 4. 提交版本号 + CHANGELOG
git tag -a vX.Y.Z -m "X.Y.Z"              # 5. 打 annotated tag（轻量 tag 不会被 --follow-tags 推上去）
npm run deploy                             # 6. 装进本机 DSH（宿主侧 HMR 重载，浏览器刷新客户端）
# 7. push tag 触发 .github/workflows/release.yml（trusted publishing，无需 OTP）
#    没配好 trusted publishing 时，手动兜底：npm publish --access public --otp=XXXXXX
git push --follow-tags                     # 8. 推代码和 tag（同时触发 CI 发布）

# 9. GitHub Release 也由 CI 自动创建（下载 registry tarball + 从 CHANGELOG 生成 notes）
npm view @fictionking/dsh-running-theme version   # 10. 确认线上版本
```

- 第 9 步的 tgz 由 CI 直接从 registry 拉取，保证 Release 附件和 npm 上是**同一份文件**；notes 用 `scripts/release-notes.mjs` 从 `CHANGELOG.md` 对应小节生成。手动兜底时也可以本地跑同样的两步。
- **发布走 CI**：`.github/workflows/release.yml` 在 tag 推送时用 OIDC trusted publishing 发布，不存任何 npm token；前提是在 npm 包设置里配好 Trusted publisher（GitHub Actions · fictionking/dsh-running-theme · release.yml）。MVP 也可以先 `npm publish --otp=…` 手动发。
- 配置细节、踩坑记录和验收清单都在 [`docs/release-ci.md`](docs/release-ci.md)。
- 条目已经收录进 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)（`data/plugins/fictionking__dsh-running-theme.yml`）；改描述/分类时去那边提 PR，只改自己这一条。

## 部署方式

- `npm run deploy`：`npm pack` 出版本化 tarball → 解压覆盖到 `~/.dsh/plugins/@fictionking/dsh-running-theme` → 把 profile（默认 `desktop`，可用 `--profile` 指定）的依赖、`node_modules` 软链、`pnpm-lock.yaml` 指到这个目录。
- 运行中的 DSH 不依赖仓库路径，**仓库改名/移动不影响插件**；以后改代码要跑一次 `npm run deploy`，不再靠 link 开发目录热更新。
- 宿主半侧（`index.js`、主题注册表）由 HMR 自动重载；客户端（`client.js`）刷新页面后生效。

## 提交约定

- Conventional Commits：`feat:` / `fix:` / `docs:` / `chore:` / `style:` / `refactor:`。
- 一次提交只做一件事；生成物 `assets/themes/registry.svg` 跟着相关改动一起提交。
- 改了实现行为，同步更新 `docs/development.md` 和 `CHANGELOG.md`。

## 开发命令

| 命令 | 作用 |
|---|---|
| `npm test` | DOM/SSR 断言（25 项） |
| `npm run preview` | 渲染 `out/preview*.html`，可用无头 Chrome 截图 |
| `npm run themes` | 重建 `assets/themes/registry.svg` |
| `python3 scripts/build-preview-webp.py` | 重建 README 里的主题演示动画 |
| `npm run shots` | 重建插件市场的封面截图（`assets/screenshots/`） |
| `npm run deploy` | 打包并部署到本机 DSH profile |
