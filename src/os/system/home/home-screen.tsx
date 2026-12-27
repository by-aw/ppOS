import { useCallback, useRef, type RefObject } from 'react'
import { cn } from '../../../lib/cn'
import type { AppIconId } from '../../icons/types'
import Dock from './dock'
import HomeGrid from './home-grid'
import { startLaunch } from './launch/launch-motion'
import type { LaunchOrigin } from './launch/motion-utils'
import { useHomeReturn } from './launch/use-home-return'
import { FOV_ATTRIBUTE } from './launch/pulse/pulse-fov'
import { usePulsePress } from './launch/pulse/use-pulse-press'
import { usePressStyle } from './launch/use-press-style'
import wallpaper from '/wallpaper-1.png'

type HomeScreenProps = {
    rootRef: RefObject<HTMLDivElement | null>
    covered: boolean
    suspendFov: boolean
    returnIcon: AppIconId | null
    returnOrigin: LaunchOrigin | null
    onLaunch: (id: AppIconId, origin: LaunchOrigin) => void
    onLaunched: (startTime: number | null) => void
}

export default function HomeScreen({
    rootRef,
    covered,
    suspendFov,
    returnIcon,
    returnOrigin,
    onLaunch,
    onLaunched,
}: HomeScreenProps) {
    const launchingRef = useRef(false)
    if (!covered) launchingRef.current = false
    const pressStyle = usePressStyle()
    const returning = returnIcon !== null
    const pulsePress = usePulsePress(rootRef)
    useHomeReturn(rootRef, returnIcon, returnOrigin)

    const open = useCallback(
        (id: AppIconId) => {
            const root = rootRef.current
            if (!root || returning || launchingRef.current) return
            const launch = startLaunch(root, id)
            if (!launch) return
            launchingRef.current = true
            onLaunch(id, launch.origin)
            void launch.reveal.then(onLaunched)
        },
        [rootRef, returning, onLaunch, onLaunched],
    )

    return (
        <>
            <div
                ref={rootRef}
                className={cn('absolute inset-0 pt-27.5', (covered || returning) && 'pointer-events-none')}
                style={pressStyle}
                onPointerDown={pulsePress}
            >
                <HomeGrid onOpen={open} />
                <Dock />
                <img
                    data-pulse-wallpaper=''
                    src={wallpaper}
                    className='absolute -left-[87px] -top-[97px] -z-10 h-[1213px] w-[677px] max-w-none'
                    draggable={false}
                />
            </div>
            <div
                {...{ [FOV_ATTRIBUTE]: '' }}
                // Keep the masked backdrop out of rendering after its clear effect is released.
                className={cn('fov-blur pointer-events-none absolute inset-0', (suspendFov || !covered) && 'invisible')}
            />
        </>
    )
}
