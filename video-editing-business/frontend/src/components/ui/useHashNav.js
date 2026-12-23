import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * Returns go(to) for links like "/#contact" or "/?service=3#contact".
 * Smooth-scrolls when the target is already on the current page (where the hash may not change), otherwise navigates.
 */
export default function useHashNav() {
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()
  return useCallback((to, e) => {
    const [pathAndQuery, h = ''] = String(to).split('#')
    const [path = '/', q = ''] = pathAndQuery.split('?')
    const targetPath = path || '/'
    const targetSearch = q ? `?${q}` : ''
    if (e) e.preventDefault()
    const tHash = h ? `#${h}` : ''
    const sameHash = targetPath === pathname && tHash === (hash || '')
    const target = `${targetPath}${targetSearch}${tHash}`
    if (target !== `${pathname}${search || ''}${hash || ''}`) navigate(target)
    // Layout only re-scrolls when pathname/hash change; handle the "same hash" case here.
    if (sameHash) {
      setTimeout(() => {
        const el = h ? document.getElementById(h) : null
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else window.scrollTo({ top: 0, behavior: 'smooth' })
      }, 60)
    }
  }, [navigate, pathname, search, hash])
}
