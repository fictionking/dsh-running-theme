#!/usr/bin/env node
// Regenerate assets/themes/registry.json after adding or editing a theme.
import { buildThemeRegistry } from '../theme-registry.js'

const registry = buildThemeRegistry()
if (registry === null) {
  console.error('no themes under assets/themes/<id>/theme.json')
  process.exitCode = 1
} else {
  console.log(`active: ${registry.active} (${Object.keys(registry.themes).length} themes)`)
}
