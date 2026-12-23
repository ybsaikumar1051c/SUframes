import usePrefersReducedMotion from './usePrefersReducedMotion'
import useIsLowEndDevice from './useIsLowEndDevice'
/** true when we should skip heavy/continuous animations (reduced-motion users or low-end devices). */
export default function useReducedEffects() {
  const reduced = usePrefersReducedMotion()
  const low = useIsLowEndDevice()
  return reduced || low
}
