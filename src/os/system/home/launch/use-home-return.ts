import { useLayoutEffect, type RefObject } from 'react'
import type { AppIconId } from '../../../icons/types'
import { startReturn } from './launch-motion'
import { getLaunchSettings } from './launch-settings'
import type { LaunchOrigin } from './motion-utils'
import { resetPulse } from './pulse/pulse-physics'

export function useHomeReturn(
    rootRef: RefObject<HTMLElement | null>,
    icon: AppIconId | null,
    origin: LaunchOrigin | null,
) {
    useLayoutEffect(() => {
        const root = rootRef.current
        if (!root || !icon || !origin) return
        const isPulse = ['pulse', 'pulse-v2'].includes(getLaunchSettings().style)
        const animations = startReturn(root, icon, origin)
        return () => {
            for (const animation of animations) animation.cancel()
            if (isPulse) resetPulse(root)
            const wallpaper = root.querySelector<HTMLElement>('[data-pulse-wallpaper]')
            if (wallpaper) wallpaper.style.scale = ''
        }
    }, [rootRef, icon, origin])
}
