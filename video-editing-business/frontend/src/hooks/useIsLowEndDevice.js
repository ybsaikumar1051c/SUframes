import { useMemo } from 'react'
/** Heuristic: few cores, little memory, data-saver, or small touch screens → reduce heavy effects. */
export default function useIsLowEndDevice() {
  return useMemo(() => {
    if (typeof navigator === 'undefined') return false
    const cores = navigator.hardwareConcurrency || 8
    const mem = navigator.deviceMemory || 8
    const saveData = navigator.connection?.saveData
    const slowNet = /2g/.test(navigator.connection?.effectiveType || '')
    return cores <= 4 || mem <= 4 || !!saveData || slowNet
  }, [])
}
