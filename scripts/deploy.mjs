#!/usr/bin/env node
/**
 * 打包当前版本并装进 DSH profile。
 *
 *   npm run deploy            # 用默认 profile（desktop）
 *   npm run deploy -- --profile other
 *
 * 流程：npm pack 出版本化 tarball → 解压到稳定目录
 * ~/.dsh/plugins/@fictionking/dsh-running-theme → profile 的依赖/软链/lockfile
 * 指到这个目录。之后仓库改名、移动、删掉都不影响运行中的插件。
 *
 * 安装目录里的文件是原地覆盖的（不整目录替换），这样 DSH 的 HMR 能看到变化：
 * 宿主半侧自动重载主题注册表，客户端部分刷新浏览器后生效。
 */
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PACKAGE = '@fictionking/dsh-running-theme'
const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')

function fail(message) {
  console.error(`deploy: ${message}`)
  process.exit(1)
}

function parseArgs(argv) {
  const options = { profile: 'desktop', help: false }
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--profile') {
      options.profile = argv[index + 1]
      if (!options.profile) fail('--profile needs a value')
      index += 1
    } else if (argv[index] === '--help' || argv[index] === '-h') {
      options.help = true
    }
  }
  return options
}

/** Walk a directory and return every file path relative to it. */
function listFiles(dir, prefix = '') {
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const next = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) files.push(...listFiles(join(dir, entry.name), next))
    else if (entry.isFile()) files.push(next)
  }
  return files
}

/** Copy `source` over `target` in place so file watchers keep working. */
function syncTree(source, target) {
  const files = listFiles(source)
  const keep = new Set(files)
  let written = 0
  for (const file of files) {
    const from = join(source, file)
    const to = join(target, file)
    mkdirSync(dirname(to), { recursive: true })
    const same = existsSync(to)
      && statSync(from).size === statSync(to).size
      && readFileSync(from).equals(readFileSync(to))
    if (!same) {
      copyFileSync(from, to)
      written += 1
    }
  }
  for (const file of listFiles(target)) {
    if (keep.has(file) || file === '.DS_Store') continue
    unlinkSync(join(target, file))
  }
  return written
}

/** Rewrite the specifier/version of our package inside pnpm-lock.yaml. */
function patchLock(lock, spec, version) {
  const lines = lock.split('\n')
  let changed = false
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim()
    if (trimmed !== `'${PACKAGE}':` && trimmed !== `${PACKAGE}:`) continue
    const indent = lines[index].length - lines[index].trimStart().length
    for (let next = index + 1; next < lines.length; next += 1) {
      const line = lines[next]
      if (line.trim() === '') continue
      const lineIndent = line.length - line.trimStart().length
      if (lineIndent <= indent) break
      if (line.trim().startsWith('specifier:')) {
        const replacement = `${' '.repeat(lineIndent)}specifier: ${spec}`
        if (replacement !== line) {
          lines[next] = replacement
          changed = true
        }
      } else if (line.trim().startsWith('version:')) {
        const replacement = `${' '.repeat(lineIndent)}version: ${version}`
        if (replacement !== line) {
          lines[next] = replacement
          changed = true
        }
      }
    }
  }
  return { lock: lines.join('\n'), changed }
}

/** Point the profile dependency, node_modules link and pnpm lock at `installDir`. */
function wireProfile(profileDir, installDir) {
  const manifestPath = join(profileDir, 'package.json')
  if (!existsSync(manifestPath)) fail(`no profile at ${profileDir} (check --profile)`)
  const spec = `link:${installDir}`
  const changed = []

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  manifest.dependencies = manifest.dependencies ?? {}
  if (manifest.dependencies[PACKAGE] !== spec) {
    manifest.dependencies[PACKAGE] = spec
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
    changed.push('package.json')
  }

  const linkPath = join(profileDir, 'node_modules', '@fictionking', 'dsh-running-theme')
  mkdirSync(dirname(linkPath), { recursive: true })
  let current = ''
  try {
    current = readlinkSync(linkPath)
  } catch {
    current = ''
  }
  if (current !== installDir) {
    if (existsSync(linkPath) || current) {
      if (!lstatSync(linkPath).isSymbolicLink()) fail(`${linkPath} is not a symlink; remove it by hand`)
      unlinkSync(linkPath)
    }
    symlinkSync(installDir, linkPath)
    changed.push('node_modules link')
  }

  const lockPath = join(profileDir, 'pnpm-lock.yaml')
  if (existsSync(lockPath)) {
    const version = `link:${relative(profileDir, installDir).split('\\').join('/')}`
    const patched = patchLock(readFileSync(lockPath, 'utf8'), spec, version)
    if (patched.changed) {
      writeFileSync(lockPath, patched.lock)
      changed.push('pnpm-lock.yaml')
    }
  }

  return changed
}

const options = parseArgs(process.argv.slice(2))
if (options.help) {
  console.log('usage: npm run deploy -- [--profile desktop]')
  process.exit(0)
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const profileDir = join(homedir(), '.dsh', 'profiles', options.profile)
const installDir = join(homedir(), '.dsh', 'plugins', '@fictionking', 'dsh-running-theme')
const staging = mkdtempSync(join(tmpdir(), 'dsh-running-theme-'))

try {
  console.log(`deploy: packing ${PACKAGE}@${pkg.version}`)
  const tarball = execFileSync('npm', ['pack', '--pack-destination', staging, '--silent'], {
    cwd: root,
    encoding: 'utf8',
  }).trim().split('\n').pop()
  const tarballPath = join(staging, tarball)
  if (!existsSync(tarballPath)) fail(`npm pack did not produce ${tarball}`)

  mkdirSync(join(staging, 'extract'), { recursive: true })
  execFileSync('tar', ['-xzf', tarballPath, '-C', join(staging, 'extract')])
  const packed = join(staging, 'extract', 'package')
  if (!existsSync(join(packed, 'package.json'))) fail('tarball has no package/ directory')

  mkdirSync(installDir, { recursive: true })
  const written = syncTree(packed, installDir)
  const changed = wireProfile(profileDir, installDir)

  const megabytes = (statSync(tarballPath).size / 1024 / 1024).toFixed(1)
  console.log(`deploy: ${PACKAGE}@${pkg.version} → ${installDir}`)
  console.log(`deploy: ${megabytes} MB tarball, ${written} file(s) updated`)
  console.log(changed.length
    ? `deploy: profile ${options.profile} rewired (${changed.join(', ')})`
    : `deploy: profile ${options.profile} already points here`)
  console.log('deploy: 宿主半侧会被 HMR 重载；客户端部分刷新浏览器后生效。')
} finally {
  rmSync(staging, { recursive: true, force: true })
}
