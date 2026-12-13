import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildThemeRegistry } from './theme-registry.js'
import { createRequestGate, fallbackGate, refusalMessage } from './gate.js'

const ROOT = dirname(fileURLToPath(import.meta.url))
const USER_ROOT = join(homedir(), '.dsh', 'inline-studio')
const USER_THEMES = join(USER_ROOT, 'themes')
const PACKAGE_THEMES = join(ROOT, 'assets', 'themes')

const CONTENT_TYPES = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
}

const TONE_KEYS = ['think', 'shell', 'read', 'write', 'search', 'web', 'agent', 'plan']

/**
 * Host contexts kept so each request can resolve the live `connection` service.
 *
 * `connection.admit` verifies the browser login through `connection.authentication`,
 * and Cordis resolves that property through the Context the call is made from: a
 * Context that never declared it makes `admit` throw
 * (`cannot get property "connection.authentication" without inject`), and the gate
 * turns a throw into 403. DSH replaced `requestRejection` with `admit` in 0.2.3, so
 * reading the service from the plugin's own Context (which declares `webServer`
 * only) refused every browser after that upgrade — the theme list then fell back to
 * the single default theme, silently. The scoped injection in `apply` owns the
 * declaration; the gate reads the service from that scope.
 */
let hostContext = null
let gateContext = null

/** Host half: theme registry + saving UI-created themes under ~/.dsh/inline-studio. */
export function apply(ctx) {
  hostContext = ctx
  ctx.inject(['connection', 'connection.authentication'], (scope) => {
    gateContext = scope
    return () => {
      if (gateContext === scope) gateContext = null
    }
  })
  try {
    buildThemeRegistry()
  } catch (error) {
    console.warn(`[dsh-running-theme] theme registry: ${error.message}`)
  }
  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'prefix',
      path: '/inline-studio',
      // DSH 0.2.2-rc.2 and later authenticate the route before the handler runs and
      // hand it the admitted Peer as the trailing argument.
      handler: (request, response, peer) => handle(request, response, peer),
    }), 'dsh-inline-studio: theme routes')
  })
}

function readManifests(dir, kind, baseOf) {
  const themes = {}
  if (!existsSync(dir)) return themes
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue
    const file = join(dir, entry.name, 'theme.json')
    if (!existsSync(file)) continue
    try {
      themes[entry.name] = {
        id: entry.name,
        kind,
        base: baseOf(entry.name),
        manifest: JSON.parse(readFileSync(file, 'utf8')),
      }
    } catch (error) {
      console.warn(`[dsh-running-theme] skip theme "${entry.name}": ${error.message}`)
    }
  }
  return themes
}

function registry() {
  const themes = {
    ...readManifests(PACKAGE_THEMES, 'builtin', (id) => `themes/${id}/`),
    ...readManifests(USER_THEMES, 'user', (id) => `/inline-studio/themes/${id}/`),
  }
  const ids = Object.keys(themes).sort()
  for (const id of ids) delete themes[id].id
  const active = ids.find((id) => themes[id].manifest.default === true) ?? ids[0] ?? ''
  return { rev: Date.now(), active, themes }
}

function json(response, status, value) {
  const body = JSON.stringify(value)
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.end(body)
}

function sameOrigin(request) {
  const origin = request.headers.origin
  if (origin === undefined) return true
  const host = request.headers.host
  return host !== undefined && (origin === `http://${host}` || origin === `https://${host}`)
}

function readBody(request, limit = 64 * 1024 * 1024) {
  return new Promise((resolvePromise, reject) => {
    let size = 0
    const chunks = []
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('payload too large'))
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => resolvePromise(Buffer.concat(chunks)))
    request.on('error', reject)
  })
}

function safeId(value) {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value)
}

function filePathFor(id, key) {
  if (key === 'scene') return join('scene.webp')
  const [tone, kind] = key.split('.')
  if (!TONE_KEYS.includes(tone)) return null
  if (kind === 'idle') return join('idle', `${tone}.webp`)
  if (kind === 'work') return join('work', `${tone}.webp`)
  if (kind === 'head') return join('heads', `${tone}.webp`)
  if (kind === 'headWork') return join('heads-work', `${tone}.webp`)
  return null
}

function themeSource(id) {
  const packaged = join(PACKAGE_THEMES, id)
  if (existsSync(join(packaged, 'theme.json'))) return packaged
  const user = join(USER_THEMES, id)
  if (existsSync(join(user, 'theme.json'))) return user
  return null
}

async function copyTheme(request, response) {
  if (!sameOrigin(request)) {
    json(response, 403, { error: 'origin rejected' })
    return
  }
  let payload
  try {
    payload = JSON.parse((await readBody(request)).toString('utf8'))
  } catch {
    json(response, 400, { error: 'invalid payload' })
    return
  }
  if (payload === null || typeof payload !== 'object' || !safeId(payload.source)) {
    json(response, 400, { error: 'invalid source' })
    return
  }
  const source = themeSource(payload.source)
  if (source === null) {
    json(response, 404, { error: 'theme not found' })
    return
  }
  const id = safeId(payload.id) ? payload.id : 'user-' + Date.now()
  const target = join(USER_THEMES, id)
  const temp = join(USER_THEMES, `.tmp-${id}-${Date.now()}`)
  try {
    cpSync(source, temp, { recursive: true, filter: (path) => !path.endsWith('.DS_Store') })
    const manifestFile = join(temp, 'theme.json')
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
    manifest.default = false
    writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n')
    rmSync(target, { recursive: true, force: true })
    renameSync(temp, target)
  } catch (error) {
    rmSync(temp, { recursive: true, force: true })
    json(response, 500, { error: error.message })
    return
  }
  json(response, 200, { id, registry: registry() })
}

async function deleteTheme(request, response) {
  if (!sameOrigin(request)) {
    json(response, 403, { error: 'origin rejected' })
    return
  }
  let payload
  try {
    payload = JSON.parse((await readBody(request)).toString('utf8'))
  } catch {
    json(response, 400, { error: 'invalid payload' })
    return
  }
  if (payload === null || typeof payload !== 'object' || !safeId(payload.id)) {
    json(response, 400, { error: 'invalid id' })
    return
  }
  const target = join(USER_THEMES, payload.id)
  if (!existsSync(join(target, 'theme.json'))) {
    json(response, 404, { error: 'theme not found' })
    return
  }
  try {
    rmSync(target, { recursive: true, force: true })
  } catch (error) {
    json(response, 500, { error: error.message })
    return
  }
  json(response, 200, { registry: registry() })
}

async function saveTheme(request, response) {
  if (!sameOrigin(request)) {
    json(response, 403, { error: 'origin rejected' })
    return
  }
  let payload
  try {
    payload = JSON.parse((await readBody(request)).toString('utf8'))
  } catch {
    json(response, 400, { error: 'invalid payload' })
    return
  }
  if (payload === null || typeof payload !== 'object' || !safeId(payload.id) || typeof payload.manifest !== 'object') {
    json(response, 400, { error: 'invalid theme' })
    return
  }
  const files = payload.files !== null && typeof payload.files === 'object' ? payload.files : {}
  const target = join(USER_THEMES, payload.id)
  const temp = join(USER_THEMES, `.tmp-${payload.id}-${Date.now()}`)
  try {
    if (existsSync(target)) {
      cpSync(target, temp, { recursive: true, filter: (path) => !path.endsWith('.DS_Store') })
    }
    mkdirSync(join(temp, 'idle'), { recursive: true })
    mkdirSync(join(temp, 'work'), { recursive: true })
    mkdirSync(join(temp, 'heads'), { recursive: true })
    mkdirSync(join(temp, 'heads-work'), { recursive: true })
    for (const [key, data] of Object.entries(files)) {
      const relative = filePathFor(payload.id, key)
      if (relative === null || typeof data !== 'string') continue
      writeFileSync(join(temp, relative), Buffer.from(data, 'base64'))
    }
    writeFileSync(join(temp, 'theme.json'), JSON.stringify(payload.manifest, null, 2) + '\n')
    rmSync(target, { recursive: true, force: true })
    renameSync(temp, target)
  } catch (error) {
    rmSync(temp, { recursive: true, force: true })
    json(response, 500, { error: error.message })
    return
  }
  json(response, 200, registry())
}

function serveFile(request, response, pathname) {
  const prefix = '/inline-studio/themes/'
  if (!pathname.startsWith(prefix)) {
    json(response, 404, { error: 'not found' })
    return
  }
  const rest = pathname.slice(prefix.length)
  const slash = rest.indexOf('/')
  if (slash < 0) {
    json(response, 404, { error: 'not found' })
    return
  }
  const id = rest.slice(0, slash)
  if (!safeId(id)) {
    json(response, 404, { error: 'not found' })
    return
  }
  const relative = decodeURIComponent(rest.slice(slash + 1))
  const base = resolve(USER_THEMES, id)
  const file = resolve(base, relative)
  if (file !== base && !file.startsWith(base + sep)) {
    json(response, 403, { error: 'forbidden' })
    return
  }
  if (!existsSync(file) || !statSync(file).isFile()) {
    json(response, 404, { error: 'not found' })
    return
  }
  response.statusCode = 200
  response.setHeader('content-type', CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream')
  response.setHeader('cache-control', 'no-store')
  response.end(readFileSync(file))
}

/**
 * Ask the host whether this request may proceed. `connection` is resolved per
 * request because the host provides it only after its own async init; hosts
 * without it fall back to a loopback-only gate instead of opening the routes.
 */
function gateStatus(request) {
  const context = gateContext ?? hostContext
  const connection = typeof context?.get === 'function' ? context.get('connection') : undefined
  return connection === undefined
    ? fallbackGate(request)
    : createRequestGate(connection)(request)
}

async function handle(request, response, peer) {
  // A Peer means the host already applied its Host/Origin fence and login check to
  // this request; running the gate again would only repeat that decision.
  const refusal = peer === undefined ? gateStatus(request) : undefined
  if (typeof refusal === 'number') {
    json(response, refusal, { error: refusalMessage(refusal) })
    return
  }
  try {
    await dispatch(request, response)
  } catch (error) {
    console.warn(`[dsh-running-theme] request failed: ${error.message}`)
    if (response.headersSent) response.end()
    else json(response, 500, { error: error.message })
  }
}

async function dispatch(request, response) {
  let pathname = '/'
  try {
    pathname = new URL(request.url ?? '/', 'http://localhost').pathname
  } catch {
    json(response, 400, { error: 'bad url' })
    return
  }
  if (request.method === 'GET' && pathname === '/inline-studio/registry') {
    json(response, 200, registry())
    return
  }
  if (request.method === 'POST' && pathname === '/inline-studio/themes') {
    await saveTheme(request, response)
    return
  }
  if (request.method === 'POST' && pathname === '/inline-studio/copy') {
    await copyTheme(request, response)
    return
  }
  if (request.method === 'POST' && pathname === '/inline-studio/delete') {
    await deleteTheme(request, response)
    return
  }
  if (request.method === 'GET' && pathname.startsWith('/inline-studio/themes/')) {
    serveFile(request, response, pathname)
    return
  }
  json(response, 404, { error: 'not found' })
}
