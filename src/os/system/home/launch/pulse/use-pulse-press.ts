import { useCallback, type PointerEvent, type RefObject } from 'react'
import { prefersReducedMotion } from '../../../../../lib/reduced-motion'
import { getLaunchSettings } from '../launch-settings'
import { pressPulse, releasePulse } from './pulse-converge'

const PRESSABLE_SELECTOR = '[data-icon][role="button"]'
const RELEASE_EVENTS = ['pointerup', 'pointercancel'] as const

export function usePulsePress(rootRef: RefObject<HTMLElement | null>) {
    return useCallback(
        (event: PointerEvent<HTMLElement>) => {
            const root = rootRef.current
            const settings = getLaunchSettings()
            if (!root || (settings.style !== 'pulse' && settings.style !== 'pulse-v2') || prefersReducedMotion()) return
            if (!(event.target instanceof Element)) return
            const pressable = event.target.closest<HTMLElement>(PRESSABLE_SELECTOR)
            if (!pressable) return

            pressable.setPointerCapture(event.pointerId)
            pressPulse(root, pressable, settings.pulse)
            const controller = new AbortController()
            const release = () => {
                controller.abort()
                releasePulse(root, getLaunchSettings().pulse)
            }
            for (const type of RELEASE_EVENTS) window.addEventListener(type, release, { signal: controller.signal })
        },
        [rootRef],
    )
}
