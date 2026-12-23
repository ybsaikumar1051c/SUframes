import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'

/** Script URL of the running build, e.g. /assets/index-AbC123.js (changes on every deploy). */
function currentBuild() {
  const el = document.querySelector('script[type="module"][src*="/assets/index-"]')
  return el ? new URL(el.src, location.href).pathname : null
}

async function latestBuild() {
  const res = await fetch(`/?v=${Date.now()}`, { cache: 'no-store', headers: { Accept: 'text/html' } })
  if (!res.ok) return null
  const html = await res.text()
  const m = html.match(/\/assets\/index-[\w-]+\.js/)
  return m ? m[0] : null
}

/**
 * Detects a new deploy while a tab is open. Checks when the tab regains focus and every 2 minutes.
 * When a new version exists: shows a "Refresh" toast, and the next page change loads the new version.
 */
export default function VersionWatcher() {
  const running = useRef(currentBuild())
  const stale = useRef(false)
  const { pathname } = useLocation()
  const firstRender = useRef(true)

  useEffect(() => {
    if (!running.current || import.meta.env.DEV) return undefined
    let busy = false
    const check = async () => {
      if (busy || stale.current || document.visibilityState !== 'visible') return
      busy = true
      try {
        const latest = await latestBuild()
        if (latest && latest !== running.current) {
          stale.current = true
          toast(
            (t) => (
              <span className="flex items-center gap-3">
                <span>A new version of the site is available.</span>
                <button
                  type="button"
                  className="btn-primary !min-h-0 !px-3 !py-1.5 text-sm"
                  onClick={() => { toast.dismiss(t.id); window.location.reload() }}
                >
                  Refresh
                </button>
              </span>
            ),
            { id: 'new-version', duration: Infinity },
          )
        }
      } catch { /* offline: try later */ } finally { busy = false }
    }
    const id = setInterval(check, 120000)
    const onVisible = () => { if (document.visibilityState === 'visible') check() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', check)
    check()
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', check) }
  }, [])

  // On navigation after a new deploy was detected, do a full load of the new page.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    if (stale.current) window.location.reload()
  }, [pathname])

  return null
}
