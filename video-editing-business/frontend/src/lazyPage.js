import { lazy } from 'react'

const KEY = 'vea_chunk_reload'

/** Reload the page once when a new deploy has replaced the JS chunks the open tab expects. */
export function reloadForNewVersion() {
  const last = Number(sessionStorage.getItem(KEY) || 0)
  if (Date.now() - last > 15000) {
    sessionStorage.setItem(KEY, String(Date.now()))
    window.location.reload()
    return true
  }
  return false
}

/** React.lazy with recovery from "Failed to fetch dynamically imported module" after a redeploy. */
export default function lazyPage(factory) {
  return lazy(() =>
    factory().catch((err) => {
      if (reloadForNewVersion()) return new Promise(() => {}) // keep loader up while reloading
      throw err
    }),
  )
}
