import { setPulseV2Velocity } from './pulse/pulse-v2'
import { springSampler, springTiming, type Spring } from '../../../../lib/spring'
import { SCREEN_CORNER_RADIUS, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../device/dimensions'
import { setCloseFrame } from './close-handoff'
import { cardPose, dragMatching, type CardPose, type GestureDrag } from './home-gesture'
import { getLaunchSettings, homeMorphSettings, morphsFromIcon } from './launch-settings'
import { launchItems, type LaunchOrigin } from './motion-utils'
import { FOV_ATTRIBUTE, FOV_PROPERTY, holdFov } from './pulse/pulse-fov'
import { stopPushPulse } from './pulse/pulse-physics'
import { applyWindowFrame } from './window-motion'
import { lerp, type WindowFrame } from './window-frame'

const GESTURE_ANIMATION = 'home-gesture'
const ICON_FADE = 'home-icons'
const ICONS_HELD = 'data-icons-held'
const RELEASE_SPRING: Spring = { response: 340, dampingRatio: 1 }
const VELOCITY_LIMIT = 12
const SAMPLE_COUNT = 64
const FOV_SELECTOR = `:scope > [${FOV_ATTRIBUTE}]`
const FOV_CLEAR = '0%'

let parked = false
let iconFadeGeneration = 0

interface CoveredHome {
    scale: number
    blur: number
    brightness: number
}

function coveredHome(): CoveredHome {
    const { homeScale, homeBlur, homeBrightness } = getLaunchSettings().ios
    return { scale: homeScale, blur: homeBlur, brightness: homeBrightness }
}

function homeKeyframe(reveal: number): Keyframe {
    const covered = coveredHome()
    return {
        transformOrigin: 'center center',
        scale: String(lerp(covered.scale, 1, reveal)),
        filter: `blur(${lerp(covered.blur, 0, reveal)}px) brightness(${lerp(covered.brightness, 1, reveal)})`,
    }
}

function shadowFilter(amount: number) {
    if (amount <= 0.001) return 'none'
    const y = 8 + 28 * amount
    const blur = 14 + 40 * amount
    return `drop-shadow(0px ${y}px ${blur}px rgba(0, 0, 0, ${(0.32 * amount).toFixed(3)}))`
}

function cardKeyframe(pose: CardPose): Keyframe {
    const radius = pose.scale > 0 ? pose.radius / pose.scale : pose.radius
    return {
        transformOrigin: 'center center',
        translate: `${pose.x}px ${pose.y}px`,
        scale: String(pose.scale),
        clipPath: `inset(0px round ${radius}px)`,
        filter: shadowFilter(pose.shadow),
        opacity: String(pose.opacity),
    }
}

function applyHome(home: HTMLElement, reveal: number) {
    const frame = homeKeyframe(reveal)
    home.style.transformOrigin = 'center center'
    home.style.scale = String(frame.scale)
    home.style.filter = String(frame.filter)
}

function parsed(value: string) {
    const number = Number.parseFloat(value)
    return Number.isFinite(number) ? number : 0
}

function readCard(card: HTMLElement): CardPose {
    const style = getComputedStyle(card)
    const scale = style.scale === 'none' || style.scale === '' ? 1 : parsed(style.scale)
    const parts = style.translate === 'none' ? [] : style.translate.split(' ')
    const round = /round\s+([\d.]+)px/.exec(style.clipPath)
    const localRadius = round ? Number.parseFloat(round[1] ?? '') : SCREEN_CORNER_RADIUS
    return {
        x: parsed(parts[0] ?? ''),
        y: parsed(parts[1] ?? ''),
        scale,
        radius: localRadius * scale,
        shadow: 0,
        opacity: style.opacity === '' ? 1 : parsed(style.opacity),
    }
}

function applyCard(card: HTMLElement, pose: CardPose) {
    const frame = cardKeyframe(pose)
    card.style.transformOrigin = 'center center'
    card.style.translate = String(frame.translate)
    card.style.scale = String(frame.scale)
    card.style.clipPath = String(frame.clipPath)
    card.style.filter = String(frame.filter)
    card.style.opacity = String(frame.opacity)
    card.style.pointerEvents = ''
    card.style.willChange = 'translate, scale, clip-path, filter, opacity'
}

function clearGestureMotion(card: HTMLElement, home: HTMLElement) {
    parked = false
    for (const node of [card, home, fovLayer(home)].filter((node) => node !== null)) {
        for (const animation of node.getAnimations()) {
            if (animation.id === GESTURE_ANIMATION) animation.cancel()
        }
    }
    clearCard(card)
    home.style.transformOrigin = ''
    home.style.scale = ''
    home.style.filter = ''
    const fov = fovLayer(home)
    if (!fov) return
    fov.style.visibility = ''
    fov.style.backdropFilter = ''
    fov.style.removeProperty(FOV_PROPERTY)
}

function holdIcons(home: HTMLElement) {
    home.setAttribute(ICONS_HELD, '')
    for (const node of launchItems(home)) node.style.opacity = '0'
}

export function releaseHeldIcons(home: HTMLElement) {
    iconFadeGeneration += 1
    home.removeAttribute(ICONS_HELD)
    for (const node of launchItems(home)) {
        for (const animation of node.getAnimations()) {
            if (animation.id === ICON_FADE) animation.cancel()
        }
        node.style.opacity = ''
    }
}

export function fadeHeldIcons(home: HTMLElement): Animation[] {
    if (!home.hasAttribute(ICONS_HELD)) return []
    const generation = ++iconFadeGeneration
    const timing = springTiming(getLaunchSettings().ios.spring)
    const nodes = launchItems(home)
    for (const node of nodes) node.style.opacity = ''
    const animations = nodes.map((node) => {
        const animation = node.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, fill: 'both' })
        animation.id = ICON_FADE
        return animation
    })
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
        if (generation !== iconFadeGeneration) return
        home.removeAttribute(ICONS_HELD)
    })
    return animations
}

export function restGesture(card: HTMLElement, home: HTMLElement) {
    clearGestureMotion(card, home)
    releaseHeldIcons(home)
}

function frameFromPose(pose: CardPose): WindowFrame {
    const width = SCREEN_WIDTH * pose.scale
    const height = SCREEN_HEIGHT * pose.scale
    return {
        x: (SCREEN_WIDTH - width) / 2 + pose.x,
        y: (SCREEN_HEIGHT - height) / 2 + pose.y,
        width,
        height,
        radius: pose.radius,
    }
}

export function handoffClose(card: HTMLElement, home: HTMLElement, pose: CardPose, velocity = 0) {
    setPulseV2Velocity(home, velocity)
    const layer = card.parentElement
    if (layer) {
        setPulseV2Velocity(layer, velocity)
        const frame = frameFromPose(pose)
        applyWindowFrame(layer, frame)
        setCloseFrame(layer, frame)
    }
    clearGestureMotion(card, home)
}

export function clearCard(card: HTMLElement) {
    for (const animation of card.getAnimations()) {
        if (animation.id === GESTURE_ANIMATION) animation.cancel()
    }
    card.style.transformOrigin = ''
    card.style.translate = ''
    card.style.scale = ''
    card.style.clipPath = ''
    card.style.filter = ''
    card.style.opacity = ''
    card.style.pointerEvents = ''
    card.style.willChange = ''
}

export function applyGesture(card: HTMLElement, pose: CardPose) {
    applyCard(card, pose)
}

function fovLayer(home: HTMLElement) {
    return home.parentElement?.querySelector<HTMLElement>(FOV_SELECTOR) ?? null
}

function resetIcons(home: HTMLElement) {
    for (const node of launchItems(home)) {
        for (const animation of node.getAnimations()) animation.cancel()
        node.style.translate = ''
        node.style.scale = ''
    }
}

function applyParkedHome(home: HTMLElement, origin: LaunchOrigin | null) {
    const settings = getLaunchSettings()
    if (!morphsFromIcon(settings.style)) {
        applyHome(home, 0)
        return
    }
    const morph = homeMorphSettings(settings)
    home.style.transformOrigin = origin ? `${origin.x}px ${origin.y}px` : 'center center'
    home.style.scale = String(morph.homeScale)
    home.style.filter = `blur(${morph.homeBlur}px) brightness(${morph.homeBrightness})`
}

export function parkHome(home: HTMLElement, origin: LaunchOrigin | null) {
    if (parked) return
    parked = true
    stopPushPulse()
    const settings = getLaunchSettings()
    if (settings.style === 'pulse') holdFov(home, settings.pulse.homeBlur)
    else {
        const fov = fovLayer(home)
        if (fov) {
            for (const animation of fov.getAnimations()) animation.cancel()
            fov.style.visibility = ''
            fov.style.backdropFilter = 'none'
            fov.style.setProperty(FOV_PROPERTY, FOV_CLEAR)
        }
    }
    resetIcons(home)
    for (const animation of home.getAnimations()) animation.cancel()
    holdIcons(home)
    applyParkedHome(home, origin)
}

function releaseTiming(from: CardPose, to: CardPose, velocityUp: number): KeyframeAnimationOptions {
    const delta = to.y - from.y
    const velocity = Math.abs(delta) < 1 ? 0 : Math.min(VELOCITY_LIMIT, Math.max(-VELOCITY_LIMIT, -velocityUp / delta))
    const { duration, at } = springSampler(RELEASE_SPRING, velocity)
    const points = Array.from({ length: SAMPLE_COUNT + 1 }, (_, index) =>
        Math.min(1, Math.max(0, at((index / SAMPLE_COUNT) * duration))).toFixed(4),
    )
    return { duration, easing: `linear(${points.join(', ')})`, fill: 'forwards' }
}

function cardFrames(from: CardPose, to: CardPose): Keyframe[] {
    return [cardKeyframe(from), cardKeyframe(to)]
}

export function releaseGesture(
    card: HTMLElement,
    home: HTMLElement,
    from: CardPose,
    to: CardPose,
    velocityUp: number,
    onDone: () => void,
) {
    for (const animation of home.getAnimations()) {
        if (animation.id === GESTURE_ANIMATION) animation.cancel()
    }
    const cardAnimation = card.animate(cardFrames(from, to), releaseTiming(from, to, velocityUp))
    cardAnimation.id = GESTURE_ANIMATION
    void cardAnimation.finished.then(() => {
        if (cardAnimation.playState !== 'finished') return
        onDone()
    })
}

export function resumeGesture(card: HTMLElement, home: HTMLElement): GestureDrag & { armed: boolean } {
    const flights = [...card.getAnimations(), ...home.getAnimations()].filter(
        (animation) => animation.id === GESTURE_ANIMATION && animation.playState === 'running',
    )
    if (flights.length === 0) return { dx: 0, dy: 0, armed: false }
    const drag = dragMatching(readCard(card))
    for (const animation of flights) animation.cancel()
    const pose = cardPose(drag.dx, drag.dy)
    applyGesture(card, pose)
    return { ...drag, armed: true }
}
