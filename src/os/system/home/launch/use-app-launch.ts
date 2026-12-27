import { useCallback, useState } from 'react'
import type { AppIconId } from '../../../icons/types'
import type { LaunchOrigin } from './motion-utils'

export type LaunchPhase = 'launching' | 'entering' | 'open' | 'closing'

type LaunchState =
    | { app: null }
    | { app: AppIconId; origin: LaunchOrigin; phase: LaunchPhase; startTime: number | null }

const HOME: LaunchState = { app: null }

function withPhase(phase: LaunchPhase) {
    return (current: LaunchState): LaunchState => (current.app ? { ...current, phase } : current)
}

export function useAppLaunch() {
    const [state, setState] = useState<LaunchState>(HOME)

    const launch = useCallback(
        (app: AppIconId, origin: LaunchOrigin) => setState({ app, origin, phase: 'launching', startTime: null }),
        [],
    )

    const reveal = useCallback(
        (startTime: number | null) =>
            setState((current) =>
                current.app && current.phase === 'launching' ? { ...current, phase: 'entering', startTime } : current,
            ),
        [],
    )

    const settle = useCallback(() => setState(withPhase('open')), [])
    const close = useCallback(() => setState(withPhase('closing')), [])
    const finishClose = useCallback(() => setState(HOME), [])

    return { state, launch, reveal, settle, close, finishClose }
}
