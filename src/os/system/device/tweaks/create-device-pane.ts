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

import { DEFAULT_CORNER_SETTINGS, getCornerSettings, setCornerSettings, subscribeCornerSettings } from '../corner-settings'

import { getCanvasFlowStatus, subscribeCanvasFlowStatus } from '../canvas-corner-flow'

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

    const corner = pane.addFolder({ title: 'Corner flow', expanded: true })
    const cornerParams = { ...getCornerSettings() }
    corner.addBinding(cornerParams, 'renderer', { label: 'Renderer', options: { 'DOM / scroll': 'dom', 'Canvas morph': 'canvas' } })
    const canvasStatus = { api: getCanvasFlowStatus() }
    corner.addBinding(canvasStatus, 'api', { label: 'Canvas API', readonly: true })
    const unsubscribeCanvas = subscribeCanvasFlowStatus(() => {
        canvasStatus.api = getCanvasFlowStatus()
        pane.refresh()
    })
    corner.addBinding(cornerParams, 'canvasStrength', { label: 'Morph strength', min: 0, max: 1, step: .01 })
    corner.addBinding(cornerParams, 'canvasCompression', { label: 'Edge squash', min: 0, max: 1, step: .01 })
    corner.addBinding(cornerParams, 'canvasQuality', { label: 'Strip size', min: 1, max: 4, step: 1 })
    corner.addBinding(cornerParams, 'guides', { label: 'Show guides' })
    corner.addBinding(cornerParams, 'radius', { label: 'Radius', min: 40, max: 240, step: 1 })
    corner.addBinding(cornerParams, 'gap', { label: 'Edge gap', min: 0, max: 80, step: 1 })
    corner.addBinding(cornerParams, 'maxShift', { label: 'Sideways cap', min: 0, max: 100, step: 1 })
    corner.addBinding(cornerParams, 'tuckDistance', { label: 'Tuck travel', min: 1, max: 200, step: 1 })
    corner.addBinding(cornerParams, 'drop', { label: 'Drop', min: 0, max: 100, step: 1 })
    corner.addBinding(cornerParams, 'minScale', { label: 'End scale', min: .3, max: 1, step: .01 })
    corner.on('change', () => setCornerSettings(cornerParams))
    corner.addButton({ title: 'Reset corner flow' }).on('click', () => setCornerSettings(DEFAULT_CORNER_SETTINGS))
    const unsubscribeCorner = subscribeCornerSettings(() => {
        Object.assign(cornerParams, getCornerSettings())
        pane.refresh()
    })

    const unsubscribe = subscribeDeviceSettings(() => {
        const settings = getDeviceSettings()
        Object.assign(params, settings.camera, { model: settings.mode === '3d' })
        cameraFolder.disabled = !params.model
        pane.refresh()
    })

    return () => {
        unsubscribe()
        unsubscribeCorner()
        unsubscribeCanvas()
        pane.dispose()
    }
}
