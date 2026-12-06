#!/usr/bin/env node
/**
 * Print the GitHub Release notes for one version: the matching CHANGELOG
 * section plus the install blurb. Used by .github/workflows/release.yml.
 *
 *   node scripts/release-notes.mjs 0.4.3 > notes.md
 */
import { readFileSync } from 'node:fs'

const version = process.argv[2]
if (!version) {
  console.error('usage: node scripts/release-notes.mjs <version>')
  process.exit(1)
}

const text = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8')
const section = text
  .split(/^## /m)
  .slice(1)
  .find((part) => part.startsWith(version))

if (!section) {
  console.error(`no CHANGELOG section for ${version}`)
  process.exit(1)
}

const body = section.split('\n').slice(1).join('\n').trim()
process.stdout.write(`## ${version}

${body}

### 安装

- npm：\`@fictionking/dsh-running-theme@${version}\`
- 离线：下载下面的 \`fictionking-dsh-running-theme-${version}.tgz\`（与 npm 上是同一份打包产物）

需要 DeepSeek Harness \`0.2.2-rc.1\` 或更高版本。
`)
