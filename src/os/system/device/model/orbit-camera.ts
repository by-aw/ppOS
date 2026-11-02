import { MathUtils, PerspectiveCamera, Spherical } from 'three'
import type { CameraSettings } from '../device-settings'

export function createOrbitCamera(viewWidth: number, viewHeight: number) {
    const camera = new PerspectiveCamera(1, viewWidth / viewHeight)
    const orbit = new Spherical()

    const apply = ({ yaw, pitch, fov }: CameraSettings) => {
        const distance = viewHeight / 2 / Math.tan(MathUtils.degToRad(fov / 2))
        camera.fov = fov
        camera.near = distance / 2
        camera.far = distance * 2
        camera.updateProjectionMatrix()
        orbit.set(distance, MathUtils.degToRad(90 - pitch), MathUtils.degToRad(yaw))
        camera.position.setFromSpherical(orbit)
        camera.lookAt(0, 0, 0)
        camera.updateMatrixWorld()
    }

    return { camera, apply }
}
