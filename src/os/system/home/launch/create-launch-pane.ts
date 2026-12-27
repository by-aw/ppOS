import { Pane } from 'tweakpane'
import { placePane } from '../../../../lib/place-pane'
import {
    DEFAULT_LAUNCH_SETTINGS,
    getLaunchSettings,
    morphsFromIcon,
    setLaunchSettings,
    type LaunchSettings,
    type LaunchStyle,
} from './launch-settings'

const STYLE_OPTIONS: Record<string, LaunchStyle> = { Ripple: 'ripple', Pop: 'pop', iOS: 'ios', Pulse: 'pulse', 'Pulse v2': 'pulse-v2' }
const DURATION = { min: 0, max: 1000, step: 10 } as const
const BLUR = { min: 0, max: 40, step: 1 } as const
const ENTER_SCALE = { min: 0.5, max: 1.5, step: 0.01 } as const

export function createLaunchPane() {
    const pane = new Pane({ title: 'Launch', expanded: true })
    placePane(pane, 'left', 'bottom')

    const params: LaunchSettings = structuredClone(getLaunchSettings())

    pane.addBinding(params, 'style', { label: 'Style', options: STYLE_OPTIONS })

    const ripple = pane.addFolder({ title: 'Ripple', expanded: true })
    ripple.addBinding(params.ripple, 'pressDuration', { label: 'Press', ...DURATION })
    ripple.addBinding(params.ripple, 'pressScale', { label: 'Press scale', min: 0.5, max: 1, step: 0.01 })
    ripple.addBinding(params.ripple, 'duration', { label: 'Duration', ...DURATION })
    ripple.addBinding(params.ripple, 'step', { label: 'Step', min: 0, max: 200, step: 5 })
    ripple.addBinding(params.ripple, 'hold', { label: 'Origin hold', min: 0, max: 300, step: 5 })
    ripple.addBinding(params.ripple, 'scale', { label: 'Scale', min: 0, max: 1.5, step: 0.01 })
    ripple.addBinding(params.ripple, 'blur', { label: 'Blur', ...BLUR })
    ripple.addBinding(params.ripple, 'enterDuration', { label: 'App enter', ...DURATION })
    ripple.addBinding(params.ripple, 'enterScale', { label: 'App from', ...ENTER_SCALE })

    const pop = pane.addFolder({ title: 'Pop', expanded: true })
    pop.addBinding(params.pop, 'pressDuration', { label: 'Press', ...DURATION })
    pop.addBinding(params.pop, 'pressScale', { label: 'Press scale', min: 0.5, max: 1, step: 0.01 })
    pop.addBinding(params.pop, 'duration', { label: 'Duration', ...DURATION })
    pop.addBinding(params.pop, 'scale', { label: 'Scale', min: 1, max: 2.5, step: 0.01 })
    pop.addBinding(params.pop, 'blur', { label: 'Blur', ...BLUR })
    pop.addBinding(params.pop, 'enterDuration', { label: 'App enter', ...DURATION })
    pop.addBinding(params.pop, 'enterScale', { label: 'App from', ...ENTER_SCALE })
    pop.addBinding(params.pop, 'revealAt', { label: 'App starts at', min: 0, max: 1, step: 0.05 })

    const ios = pane.addFolder({ title: 'iOS', expanded: true })
    ios.addBinding(params.ios, 'pressDuration', { label: 'Press', ...DURATION })
    ios.addBinding(params.ios, 'pressBrightness', { label: 'Press dim', min: 0.3, max: 1, step: 0.01 })
    ios.addBinding(params.ios.spring, 'response', { label: 'Response', min: 80, max: 1200, step: 10 })
    ios.addBinding(params.ios.spring, 'dampingRatio', { label: 'Damping', min: 0.3, max: 1, step: 0.01 })
    ios.addBinding(params.ios, 'glyphScale', { label: 'Glyph grow', min: 1, max: 5, step: 0.05 })
    ios.addBinding(params.ios, 'glyphFade', { label: 'Glyph fade', ...DURATION })
    ios.addBinding(params.ios, 'shellFade', { label: 'Gloss fade', ...DURATION })
    ios.addBinding(params.ios, 'revealDelay', { label: 'Reveal delay', ...DURATION })
    ios.addBinding(params.ios, 'crossfade', { label: 'Reveal fade', ...DURATION })
    ios.addBinding(params.ios, 'liftDuration', { label: 'Swipe lift', ...DURATION })
    ios.addBinding(params.ios, 'liftScale', { label: 'Swipe scale', min: 0.5, max: 1, step: 0.01 })
    ios.addBinding(params.ios, 'liftDistance', { label: 'Swipe rise', min: 0, max: 300, step: 5 })
    ios.addBinding(params.ios, 'closeRevealDelay', { label: 'Close icon delay', ...DURATION })
    ios.addBinding(params.ios, 'closeCrossfade', { label: 'Close icon fade', ...DURATION })
    ios.addBinding(params.ios, 'homeScale', { label: 'Home zoom', min: 1, max: 2, step: 0.01 })
    ios.addBinding(params.ios, 'homeBlur', { label: 'Home blur', ...BLUR })
    ios.addBinding(params.ios, 'homeBrightness', { label: 'Home dim', min: 0.3, max: 1, step: 0.01 })

    const pulse = pane.addFolder({ title: 'Pulse', expanded: true })
    pulse.addBinding(params.pulse, 'convergeDuration', { label: 'Converge', ...DURATION })
    pulse.addBinding(params.pulse, 'convergeStrength', { label: 'Pull strength', min: 0, max: 1, step: 0.01 })
    pulse.addBinding(params.pulse, 'convergeReach', { label: 'Pull reach', min: 50, max: 1000, step: 10 })
    pulse.addBinding(params.pulse, 'convergeScale', { label: 'Converge scale', min: 0.1, max: 1, step: 0.01 })
    pulse.addBinding(params.pulse.release, 'response', { label: 'Release response', min: 80, max: 1200, step: 10 })
    pulse.addBinding(params.pulse.release, 'dampingRatio', { label: 'Release damping', min: 0.3, max: 1, step: 0.01 })
    pulse.addBinding(params.pulse.push, 'response', { label: 'Push response', min: 80, max: 1200, step: 10 })
    pulse.addBinding(params.pulse.push, 'dampingRatio', { label: 'Push damping', min: 0.1, max: 1, step: 0.01 })
    pulse.addBinding(params.pulse, 'pushGap', { label: 'Push gap', min: 0, max: 60, step: 1 })
    pulse.addBinding(params.pulse, 'homeScale', { label: 'Home zoom', min: 1, max: 3, step: 0.01 })
    pulse.addBinding(params.pulse, 'homeBlur', { label: 'Home blur', ...BLUR })

    const syncFolders = () => {
        ripple.hidden = params.style !== 'ripple'
        pop.hidden = params.style !== 'pop'
        ios.hidden = !morphsFromIcon(params.style)
        pulse.hidden = params.style !== 'pulse'
    }
    syncFolders()

    pane.on('change', () => {
        syncFolders()
        setLaunchSettings(structuredClone(params))
    })

    pane.addButton({ title: 'Reset' }).on('click', () => {
        const defaults = DEFAULT_LAUNCH_SETTINGS
        params.style = defaults.style
        Object.assign(params.ripple, defaults.ripple)
        Object.assign(params.pop, defaults.pop)
        Object.assign(params.ios.spring, defaults.ios.spring)
        Object.assign(params.ios, { ...defaults.ios, spring: params.ios.spring })
        Object.assign(params.pulse.release, defaults.pulse.release)
        Object.assign(params.pulse.push, defaults.pulse.push)
        Object.assign(params.pulse, { ...defaults.pulse, release: params.pulse.release, push: params.pulse.push })
        pane.refresh()
        syncFolders()
        setLaunchSettings(structuredClone(params))
    })

    return () => pane.dispose()
}
