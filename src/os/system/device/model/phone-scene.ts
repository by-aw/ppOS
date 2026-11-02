import { Group, NeutralToneMapping, PMREMGenerator, Scene, Vector3, WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { isFrontFacing, quadTransform, type Point, type Quad } from '../../../../lib/quad-transform'
import { getDeviceSettings, subscribeDeviceSettings, type CameraSettings } from '../device-settings'
import { FRAME_BLEED, SCREEN_HEIGHT, SCREEN_WIDTH } from '../dimensions'
import { disposeObject } from './dispose-object'
import { loadPhone, type PhoneModel } from './load-phone'
import { createOrbitCamera } from './orbit-camera'
import { trackPointerTilt, type Tilt } from './pointer-tilt'

const RESPONSE = 8
const SETTLED = 1e-4
const MAX_PIXEL_RATIO = 2
const ENVIRONMENT_BLUR = 0.04
const VIEW_WIDTH = SCREEN_WIDTH + FRAME_BLEED * 2
const VIEW_HEIGHT = SCREEN_HEIGHT + FRAME_BLEED * 2

interface PhoneSceneOptions {
    canvas: HTMLCanvasElement
    surface: HTMLElement
    onReady: () => void
}

export function createPhoneScene({ canvas, surface, onReady }: PhoneSceneOptions) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
    renderer.setSize(VIEW_WIDTH, VIEW_HEIGHT, false)
    renderer.toneMapping = NeutralToneMapping

    const scene = new Scene()
    const room = new RoomEnvironment()
    const pmrem = new PMREMGenerator(renderer)
    const environment = pmrem.fromScene(room, ENVIRONMENT_BLUR).texture
    pmrem.dispose()
    room.dispose()
    scene.environment = environment

    const { camera, apply: applyCamera } = createOrbitCamera(VIEW_WIDTH, VIEW_HEIGHT)
    const pivot = new Group()
    scene.add(pivot)

    const tilt: Tilt = { x: 0, y: 0 }
    const projected = new Vector3()
    let cameraSettings = getDeviceSettings().camera
    let phone: PhoneModel | null = null
    let frame = 0
    let lastTime = 0
    let disposed = false
    let stopTilt: (() => void) | null = null
    let stopSettings: (() => void) | null = null

    const project = (corner: Vector3): Point => {
        projected.copy(corner).applyMatrix4(pivot.matrixWorld).project(camera)
        return {
            x: ((projected.x + 1) / 2) * VIEW_WIDTH - FRAME_BLEED,
            y: ((1 - projected.y) / 2) * VIEW_HEIGHT - FRAME_BLEED,
        }
    }

    const render = ({ corners: [topLeft, topRight, bottomRight, bottomLeft] }: PhoneModel) => {
        renderer.render(scene, camera)
        const quad: Quad = [project(topLeft), project(topRight), project(bottomRight), project(bottomLeft)]
        const visible = isFrontFacing(quad)
        surface.style.visibility = visible ? '' : 'hidden'
        if (visible) surface.style.transform = quadTransform(SCREEN_WIDTH, SCREEN_HEIGHT, quad)
    }

    const tick = (time: number) => {
        frame = 0
        if (!phone) return
        const elapsed = lastTime ? (time - lastTime) / 1000 : 0
        const ease = 1 - Math.exp(-elapsed * RESPONSE)
        lastTime = time
        pivot.rotation.x += (tilt.x - pivot.rotation.x) * ease
        pivot.rotation.y += (tilt.y - pivot.rotation.y) * ease
        render(phone)

        const moving = Math.abs(tilt.x - pivot.rotation.x) > SETTLED || Math.abs(tilt.y - pivot.rotation.y) > SETTLED
        if (moving) schedule()
        else lastTime = 0
    }

    const schedule = () => {
        if (frame === 0 && !disposed) frame = requestAnimationFrame(tick)
    }

    const syncPointer = ({ followPointer }: CameraSettings) => {
        if (followPointer && !stopTilt) stopTilt = trackPointerTilt(tilt, schedule)
        if (followPointer || !stopTilt) return
        stopTilt()
        stopTilt = null
        tilt.x = 0
        tilt.y = 0
    }

    const handleSettings = () => {
        const next = getDeviceSettings().camera
        if (next === cameraSettings) return
        cameraSettings = next
        applyCamera(next)
        syncPointer(next)
        schedule()
    }

    const mount = (model: PhoneModel) => {
        if (disposed) {
            disposeObject(model.root)
            return
        }
        phone = model
        pivot.add(model.root)
        surface.style.transformOrigin = '0 0'
        applyCamera(cameraSettings)
        render(model)
        syncPointer(cameraSettings)
        stopSettings = subscribeDeviceSettings(handleSettings)
        onReady()
    }

    const dispose = () => {
        if (disposed) return
        disposed = true
        cancelAnimationFrame(frame)
        stopTilt?.()
        stopSettings?.()
        if (phone) disposeObject(phone.root)
        environment.dispose()
        renderer.dispose()
        surface.style.transform = ''
        surface.style.transformOrigin = ''
        surface.style.visibility = ''
    }

    loadPhone(SCREEN_WIDTH).then(mount, dispose)
    return dispose
}
