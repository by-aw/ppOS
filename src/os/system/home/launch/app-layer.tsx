import { useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import { KeyboardFrame } from '../../../ui/keyboard/keyboard-frame'
import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import type { AppIconId } from '../../../icons/types'
import { INCOMING_ATTRIBUTE, INCOMING_STATE } from '../../status/backdrop-tone'
import { animateEnter } from './enter-motion'
import { animateExit, closesIntoIcon } from './exit-motion'
import LaunchSplash from './launch-splash'
import { getLaunchSettings, morphsFromIcon, useLaunchSettings } from './launch-settings'
import { prepareHomeLaunch } from './launch-motion'
import { startTogether } from './launch-start'
import { settle, syncStart, type LaunchOrigin } from './motion-utils'
import { stopPushPulse } from './pulse/pulse-physics'
import type { LaunchPhase } from './use-app-launch'

type AppLayerProps = {
    cardRef: RefObject<HTMLDivElement | null>
    homeRef: RefObject<HTMLDivElement | null>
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

export default function AppLayer({ cardRef, homeRef, icon, phase, origin, startTime, onEntered, onClosed, children }: AppLayerProps) {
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
        let homeLaunch: ReturnType<typeof prepareHomeLaunch> | null = null
        let cancelStart = () => {}
        if (entering && morphsFromIcon(settings.style) && homeRef.current) {
            // Hold the window at its icon pose while the home geometry is prepared.
            for (const animation of animations) {
                animation.pause()
                animation.currentTime = 0
            }
            homeLaunch = prepareHomeLaunch(homeRef.current, icon, origin, settings)
            cancelStart = startTogether([...animations, ...homeLaunch.animations], homeLaunch.start)
        } else if (entering) syncStart(animations, startTime)

        let active = true
        let completed = false
        void settle(animations).then(() => {
            if (!active || animations.some((animation) => animation.playState !== 'finished')) return
            completed = true
            if (entering) onEntered()
            else onClosed()
        })
        return () => {
            active = false
            cancelStart()
            for (const animation of animations) animation.cancel()
            if (homeLaunch && !completed) {
                for (const animation of homeLaunch.animations) animation.cancel()
                stopPushPulse()
            }
        }
    }, [phase, icon, homeRef, origin, startTime, onEntered, onClosed])

    return (
        <div
            ref={layerRef}
            data-phase={phase}
            {...{ [INCOMING_ATTRIBUTE]: INCOMING_BY_PHASE[phase] }}
            className='app-layer absolute inset-0'
            style={style}
        >
            <div ref={cardRef} className='app-card isolate absolute inset-0 origin-center overflow-clip'>
                <KeyboardFrame host={cardRef}>
                    <div className='app-viewport'>{children}</div>
                </KeyboardFrame>
            </div>
            {showSplash ? (
                <LaunchSplash icon={icon} size={phase === 'closing' ? origin.restSize : origin.size} />
            ) : null}
        </div>
    )
}
