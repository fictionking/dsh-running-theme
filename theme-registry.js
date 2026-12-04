import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_ROOT = dirname(fileURLToPath(import.meta.url))

/**
 * Scan assets/themes/<id>/theme.json and publish assets/themes/registry.json.
 * The client only reads the registry, so adding a theme is: create the folder,
 * write theme.json, drop the images, restart (the Host regenerates the registry).
 */
export function buildThemeRegistry(pluginRoot = DEFAULT_ROOT) {
  const themesDir = join(pluginRoot, 'assets', 'themes')
  if (!existsSync(themesDir)) return null
  const themes = {}
  for (const entry of readdirSync(themesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const file = join(themesDir, entry.name, 'theme.json')
    if (!existsSync(file)) continue
    try {
      themes[entry.name] = JSON.parse(readFileSync(file, 'utf8'))
    } catch (error) {
      console.warn(`[dsh-running-theme] skip theme "${entry.name}": ${error.message}`)
    }
  }
  const ids = Object.keys(themes).sort()
  if (ids.length === 0) return null
  const active = ids.find((id) => themes[id].default === true) ?? ids[0]
  const registry = { rev: Date.now(), active, themes }
  // The client asset route only serves png/webp/jpg/jpeg/svg, so the registry
  // is JSON text inside a .svg file; the client fetches it as text and parses.
  writeFileSync(join(themesDir, 'registry.svg'), JSON.stringify(registry, null, 2) + '\n')
  return registry
}
