import { Pane } from 'tweakpane'
import { placePane } from '../../../../lib/place-pane'
import {
    CAMERA_LIMITS,
    getDeviceSettings,
    resetCamera,
    setCamera,
    setFrameMode,
    subscribeDeviceSettings,
} from '../device-settings'

const ANGLE_STEP = 0.5

export function createDevicePane() {
    const pane = new Pane({ title: 'Device', expanded: true })
    placePane(pane, 'left')

    const { mode, camera } = getDeviceSettings()
    const params = { model: mode === '3d', ...camera }

    pane.addBinding(params, 'model', { label: '3D frame' }).on('change', (event) => {
        setFrameMode(event.value ? '3d' : 'flat')
    })

    const cameraFolder = pane.addFolder({ title: 'Camera', expanded: true, disabled: !params.model })
    cameraFolder.addBinding(params, 'yaw', { label: 'Yaw', ...CAMERA_LIMITS.yaw, step: ANGLE_STEP }).on('change', (event) => {
        setCamera({ yaw: event.value })
    })
    cameraFolder.addBinding(params, 'pitch', { label: 'Pitch', ...CAMERA_LIMITS.pitch, step: ANGLE_STEP }).on('change', (event) => {
        setCamera({ pitch: event.value })
    })
    cameraFolder.addBinding(params, 'fov', { label: 'FOV', ...CAMERA_LIMITS.fov, step: ANGLE_STEP }).on('change', (event) => {
        setCamera({ fov: event.value })
    })
    cameraFolder.addBinding(params, 'followPointer', { label: 'Follow pointer' }).on('change', (event) => {
        setCamera({ followPointer: event.value })
    })
    cameraFolder.addButton({ title: 'Reset camera' }).on('click', resetCamera)

    const unsubscribe = subscribeDeviceSettings(() => {
        const settings = getDeviceSettings()
        Object.assign(params, settings.camera, { model: settings.mode === '3d' })
        cameraFolder.disabled = !params.model
        pane.refresh()
    })

    return () => {
        unsubscribe()
        pane.dispose()
    }
}
