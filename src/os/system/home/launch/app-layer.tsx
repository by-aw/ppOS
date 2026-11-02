import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import type { AppIconId } from '../../../icons/types'
import { INCOMING_ATTRIBUTE, INCOMING_STATE } from '../../status/backdrop-tone'
import { animateEnter } from './enter-motion'
import { animateExit, closesIntoIcon } from './exit-motion'
import LaunchSplash from './launch-splash'
import { getLaunchSettings, morphsFromIcon, useLaunchSettings } from './launch-settings'
import { settle, syncStart, type LaunchOrigin } from './motion-utils'
import type { LaunchPhase } from './use-app-launch'

type AppLayerProps = {
    icon: AppIconId
    phase: LaunchPhase
    origin: LaunchOrigin
    startTime: number | null
    onEntered: () => void
    onClosed: () => void
    children: ReactNode
}

const INCOMING_BY_PHASE: Record<LaunchPhase, string | undefined> = {
    launching: INCOMING_STATE.pending,
    entering: INCOMING_STATE.active,
    open: undefined,
    closing: undefined,
}

export default function AppLayer({ icon, phase, origin, startTime, onEntered, onClosed, children }: AppLayerProps) {
    const layerRef = useRef<HTMLDivElement>(null)
    const settings = useLaunchSettings()
    const style = useMemo(() => ({ transformOrigin: `${origin.x}px ${origin.y}px` }), [origin])
    const splashing = phase === 'closing' ? closesIntoIcon(settings) : phase === 'entering' && morphsFromIcon(settings.style)
    const showSplash = splashing && !prefersReducedMotion()

    useLayoutEffect(() => {
        const layer = layerRef.current
        if (!layer || (phase !== 'entering' && phase !== 'closing')) return
        const settings = getLaunchSettings()
        const entering = phase === 'entering'
        const animations = entering ? animateEnter(layer, origin, settings) : animateExit(layer, origin, settings)
        if (entering) syncStart(animations, startTime)

        let active = true
        void settle(animations).then(() => {
            if (!active) return
            if (entering) onEntered()
            else onClosed()
        })
        return () => {
            active = false
            for (const animation of animations) animation.cancel()
        }
    }, [phase, origin, startTime, onEntered, onClosed])

    return (
        <div
            ref={layerRef}
            data-phase={phase}
            {...{ [INCOMING_ATTRIBUTE]: INCOMING_BY_PHASE[phase] }}
            className='app-layer absolute inset-0'
            style={style}
        >
            {children}
            {showSplash ? (
                <LaunchSplash icon={icon} size={phase === 'closing' ? origin.restSize : origin.size} />
            ) : null}
        </div>
    )
}
