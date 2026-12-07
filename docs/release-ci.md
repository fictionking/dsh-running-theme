# CI 自动发布（trusted publishing）实现说明

这篇记录「发版从本机 `npm publish` 迁到 GitHub Actions」的完整过程：为什么改、怎么配、踩了哪些坑、以后怎么发。

## 为什么要改

npm 正在退役「绕过 2FA 的 granular access token（GAT）」：

- 敏感账户/包管理操作（建删 token、改 maintainer、配 trusted publishing）已不允许这类 token 执行；
- 直接 `npm publish` 也逐步被收回，官方要求迁移到 **trusted publishing（OIDC）** 或 **staged publishing（人工 2FA 批准）**。

本机实际遇到的报错：

```
npm error 403 Granular access tokens that bypass two-factor authentication may not perform this action.
npm error code EOTP  This operation requires a one-time password.
```

所以目标是：**仓库里不存任何 npm token，tag 一推，CI 用 OIDC 发布，并顺手建好 GitHub Release。**

## 现在的组成

| 文件 | 作用 |
|---|---|
| `.github/workflows/release.yml` | tag 推送或手动触发时：跑测试 → OIDC 发布 npm → 建/刷新 GitHub Release |
| `scripts/release-notes.mjs` | 从 `CHANGELOG.md` 抽出当前版本小节，生成 Release notes |
| npm 包设置里的 Trusted Publisher | 一次性人工配置，把 npm 包和这个仓库的 `release.yml` 绑定 |

不需要 `NPM_TOKEN` secret，也不需要 `.npmrc`。

## 一次性配置（人工，需 2FA）

### 1. npm 侧：加 Trusted Publisher

包页面 → **Settings** → **Trusted publishing** → Add：

| 字段 | 值 |
|---|---|
| Provider | GitHub Actions |
| Organization or user | `fictionking` |
| Repository | `dsh-running-theme` |
| Workflow filename | `release.yml`（**只写文件名**，不要 `.github/workflows/`） |
| Environment | 留空（工作流没用 environment） |

### 2. Allowed actions

- ✅ **Allow `npm publish`**：让 CI 直接发布。不勾就只能 `npm stage publish`，每次发布要人工用 2FA 批准。
- ✅ **Allow `npm dist-tag`**：`npm publish` 会顺带把 `latest` 指到新版本，属于 dist-tag 管理。

想更严格就只留 stage：把工作流最后一步换成 `npm stage publish`，然后每次在 npm 网页/CLI 批准。

### 3. 收尾（可选但推荐）

- 去 <https://www.npmjs.com/settings/fictionking/tokens> 吊销不再需要的 token；
- 视情况给包开启 **Disallow tokens**，让 CI 成为唯一发布通道。

## 工作流逐段说明

`release.yml` 的每个 step 都有存在理由，尤其是几个「看起来多余、去掉就报错」的：

| Step | 作用 / 为什么要有 |
|---|---|
| `actions/checkout` | 拉代码；后面的 `git ls-remote` 也依赖它配好的 origin |
| `actions/setup-node`（node 24） | **不要传 `registry-url`**。传了它会往 `.npmrc` 写 `_authToken=${NODE_AUTH_TOKEN}` 并塞占位值 `XXXXX-XXXXX-XXXXX-XXXXX`，npm 就会走 token 认证而不是 OIDC，registry 返回 404 |
| `read the package version` | 从 `package.json` 取版本写进 `GITHUB_OUTPUT`，后面给 release 用 |
| `tag matches package.json` | 只在 tag 触发时跑；tag 和版本号不一致直接失败，避免发错版本 |
| `diagnostics` | 打印 node/npm 版本和 OIDC 环境变量是否存在，排障用；不打印任何密钥 |
| `use the public registry without a token` | 显式设置 registry，并删掉任何残留的 `_authToken` 配置，确保 npm 走 OIDC |
| `npm ci` / `npm test` | 依赖安装与 18 条断言；测试不过不发布 |
| `npm publish --access public` | 关键一步：`id-token: write` 让 npm 拿到 GitHub 的 OIDC token，自动交换成短期发布凭证；公开仓库 + 公开包时 provenance 自动生成 |
| `publish the GitHub release` | 等 registry 的 tarball 可用（最多 10×15s，npm 常常滞后几分钟）→ 用脚本生成 notes → release 不存在就 `gh release create`，已存在就 `upload --clobber`（幂等，重跑安全） |

`permissions` 只需要两项：

```yaml
permissions:
  contents: write   # 建 Release / 上传附件
  id-token: write   # OIDC
```

## 踩坑记录（按发生顺序）

### ① `npm unpublish` / `npm publish` 报 403

```
Granular access tokens that bypass two-factor authentication may not perform this action.
```

本机 `~/.npmrc` 里是绕过 2FA 的 GAT，npm 已禁止它做敏感操作。换「要求 2FA」的 token 或网页操作才成功。

### ② CI 首次发布：`404 Not Found - PUT ...`

日志里能看到 `NODE_AUTH_TOKEN: XXXXX-XXXXX-XXXXX-XXXXX`——正是 `setup-node` 的 `registry-url` 写入的占位 token。npm 把它当真 token 用，registry 对未授权请求回 404（而不是 403，故意不泄露包是否存在）。

**解决**：去掉 `registry-url`，并清理 `_authToken`。

### ③ 去掉占位 token 后：`ENEEDAUTH`

说明 npm 根本没尝试 OIDC。加 `--loglevel=verbose` 重跑，看到真正原因：

```
POST 404 https://registry.npmjs.org/-/npm/v1/oidc/token/exchange/package/@fictionking%2fdsh-running-theme
oidc Failed token exchange request with body message: OIDC token exchange error - package not found
```

**解决**：npm 侧还没配 Trusted Publisher。按上面「一次性配置」配好后重跑即可。

### ④ 发布成功，但 release 附件名不对

本地演练时附件落成了 `v0.4.3.tgz`。**解决**：下载到 `/tmp/fictionking-dsh-running-theme-$VERSION.tgz`，附件名和 npm 一致。

## 日常发版

```bash
npm test
# 在 CHANGELOG.md 顶部加一节
npm version patch --no-git-tag-version     # 或 minor
git commit -am "chore(release): X.Y.Z"
git tag -a vX.Y.Z -m "X.Y.Z"
npm run deploy                             # 装进本机 DSH
git push --follow-tags                     # 触发 CI
```

推完 tag 之后 CI 自动完成：测试 → 发布 npm → 建 `vX.Y.Z` Release 并挂 registry 上的同一份 tgz。本地**不需要**再 `npm publish` 或 `gh release create`。

### 手动兜底（CI 不可用时）

```bash
npm publish --access public --otp=你的6位码
VERSION=X.Y.Z
curl -fsSL "$(npm view @fictionking/dsh-running-theme@$VERSION dist.tarball)" \
  -o "/tmp/fictionking-dsh-running-theme-$VERSION.tgz"
node scripts/release-notes.mjs "$VERSION" > /tmp/notes.md
gh release create "v$VERSION" --verify-tag --title "v$VERSION" \
  --notes-file /tmp/notes.md "/tmp/fictionking-dsh-running-theme-$VERSION.tgz"
```

## 验收清单

1. `gh run list --workflow=release.yml --limit 1` 是 `completed success`；
2. `npm view @fictionking/dsh-running-theme version` 等于新版本；
3. `gh release view vX.Y.Z` 的附件大小与 registry tarball 一致（同一份文件）；
4. 国内镜像滞后时手动触发同步：
   `curl -X PUT https://registry.npmmirror.com/@fictionking/dsh-running-theme/sync`

## 边界与注意事项

- **要求**：npm CLI ≥ 11.5.1、Node ≥ 22.14、GitHub-hosted runner（自托管 runner 不支持）。
- **私有仓库**：trusted publishing 仍可用，但 **provenance 不支持私有仓库**，需要 `NPM_CONFIG_PROVENANCE=false`；本仓库目前公开，不用管。
- **私有 npm 包**：同样支持，发布时用 `--access restricted`。
- **失败重跑安全**：如果 npm 已发布成功、只是建 Release 失败，直接重跑 workflow 不会重复发布（npm 会拒绝同版本），release 那一步会走 `--clobber` 刷新附件。
- **不要改已发布版本号**：`package.json` 是唯一来源，tag 与 CHANGELOG 必须一致。
