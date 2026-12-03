import { buildThemeRegistry } from './theme-registry.js'

/** Host half: keep the theme registry in sync with assets/themes; the UI lives in client.js. */
export function apply() {
  try {
    buildThemeRegistry()
  } catch (error) {
    console.warn(`[dsh-inline-studio] theme registry: ${error.message}`)
  }
}
