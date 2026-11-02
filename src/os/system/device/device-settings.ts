import { useSyncExternalStore } from 'react'

export type FrameMode = 'flat' | '3d'

export interface CameraSettings {
    yaw: number
    pitch: number
    fov: number
    followPointer: boolean
}

interface DeviceSettings {
    mode: FrameMode
    camera: CameraSettings
}

export const CAMERA_LIMITS = {
    yaw: { min: -180, max: 180 },
    pitch: { min: -80, max: 80 },
    fov: { min: 8, max: 50 },
} as const

export const DEFAULT_CAMERA: CameraSettings = { yaw: 0, pitch: 0, fov: 18, followPointer: true }

let settings: DeviceSettings = { mode: 'flat', camera: DEFAULT_CAMERA }
const listeners = new Set<() => void>()

export function getDeviceSettings() {
    return settings
}

export function setFrameMode(mode: FrameMode) {
    if (settings.mode === mode) return
    update({ ...settings, mode })
}

export function setCamera(patch: Partial<CameraSettings>) {
    const current = settings.camera
    const next = normalizeCamera({ ...current, ...patch })
    const unchanged =
        next.yaw === current.yaw &&
        next.pitch === current.pitch &&
        next.fov === current.fov &&
        next.followPointer === current.followPointer
    if (unchanged) return
    update({ ...settings, camera: next })
}

export function resetCamera() {
    update({ ...settings, camera: DEFAULT_CAMERA })
}

export function subscribeDeviceSettings(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function useFrameMode() {
    return useSyncExternalStore(subscribeDeviceSettings, getFrameMode, getFrameMode)
}

function getFrameMode() {
    return settings.mode
}

function normalizeCamera(camera: CameraSettings): CameraSettings {
    const { yaw, pitch, fov } = CAMERA_LIMITS
    return {
        ...camera,
        yaw: wrap(camera.yaw, yaw.min, yaw.max),
        pitch: clamp(camera.pitch, pitch.min, pitch.max),
        fov: clamp(camera.fov, fov.min, fov.max),
    }
}

function wrap(value: number, min: number, max: number) {
    if (value >= min && value <= max) return value
    const range = max - min
    return ((((value - min) % range) + range) % range) + min
}

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value))
}

function update(next: DeviceSettings) {
    settings = next
    for (const listener of listeners) listener()
}
