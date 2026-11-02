import { useMemo, type CSSProperties } from 'react'
import { enterDuration } from './enter-motion'
import { useLaunchSettings } from './launch-settings'

type EnterStyle = CSSProperties & {
    '--app-enter-duration': string
}

export function useEnterStyle() {
    const duration = enterDuration(useLaunchSettings())
    return useMemo((): EnterStyle => ({ '--app-enter-duration': `${duration}ms` }), [duration])
}
