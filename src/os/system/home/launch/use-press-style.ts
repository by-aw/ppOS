import { useMemo, type CSSProperties } from 'react'
import { useLaunchSettings, type LaunchSettings } from './launch-settings'

type PressStyle = CSSProperties & {
    '--icon-press-scale': string
    '--icon-press-brightness': string
    '--icon-press-duration': string
}

function pressStyle(settings: LaunchSettings): PressStyle {
    if (settings.style === 'ios') {
        return {
            '--icon-press-scale': '1',
            '--icon-press-brightness': String(settings.ios.pressBrightness),
            '--icon-press-duration': `${settings.ios.pressDuration}ms`,
        }
    }
    if (settings.style === 'pulse' || settings.style === 'pulse-v2') {
        return {
            '--icon-press-scale': '1',
            '--icon-press-brightness': '1',
            '--icon-press-duration': `${settings.pulse.convergeDuration}ms`,
        }
    }
    const { pressScale, pressDuration } = settings[settings.style]
    return {
        '--icon-press-scale': String(pressScale),
        '--icon-press-brightness': '1',
        '--icon-press-duration': `${pressDuration}ms`,
    }
}

export function usePressStyle() {
    const settings = useLaunchSettings()
    return useMemo(() => pressStyle(settings), [settings])
}
