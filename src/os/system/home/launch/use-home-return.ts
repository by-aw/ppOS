import { useLayoutEffect, type RefObject } from 'react'
import type { AppIconId } from '../../../icons/types'
import { startReturn } from './launch-motion'
import type { LaunchOrigin } from './motion-utils'

export function useHomeReturn(
    rootRef: RefObject<HTMLElement | null>,
    icon: AppIconId | null,
    origin: LaunchOrigin | null,
) {
    useLayoutEffect(() => {
        const root = rootRef.current
        if (!root || !icon || !origin) return
        const animations = startReturn(root, icon, origin)
        return () => {
            for (const animation of animations) animation.cancel()
        }
    }, [rootRef, icon, origin])
}
