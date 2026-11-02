import { Box3, DoubleSide, Mesh, MeshBasicMaterial, NoBlending, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import phoneUrl from '../assets/phone.glb?url'
import { disposeMaterial } from './dispose-object'

const SCREEN_MATERIAL = 'screen'

export interface PhoneModel {
    root: Object3D
    corners: readonly [Vector3, Vector3, Vector3, Vector3]
}

export async function loadPhone(screenWidth: number): Promise<PhoneModel> {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const { scene: root } = await loader.loadAsync(phoneUrl)
    root.rotation.y = Math.PI
    root.updateMatrixWorld(true)

    const screen = findScreen(root)
    if (!screen) throw new Error('Phone model is missing its screen mesh')
    disposeMaterial(screen.material)
    screen.material = createScreenMask()

    const bounds = new Box3().setFromObject(screen)
    const size = bounds.getSize(new Vector3())
    const center = bounds.getCenter(new Vector3()).setZ(bounds.max.z)
    const scale = screenWidth / size.x
    root.scale.setScalar(scale)
    root.position.copy(center).multiplyScalar(-scale)

    const halfWidth = screenWidth / 2
    const halfHeight = (size.y * scale) / 2
    return {
        root,
        corners: [
            new Vector3(-halfWidth, halfHeight, 0),
            new Vector3(halfWidth, halfHeight, 0),
            new Vector3(halfWidth, -halfHeight, 0),
            new Vector3(-halfWidth, -halfHeight, 0),
        ],
    }
}

function findScreen(root: Object3D) {
    const meshes: Mesh[] = []
    root.traverse((child) => {
        if (child instanceof Mesh) meshes.push(child)
    })
    return meshes.find((mesh) => !Array.isArray(mesh.material) && mesh.material.name === SCREEN_MATERIAL)
}

function createScreenMask() {
    return new MeshBasicMaterial({
        color: 0x000000,
        opacity: 0,
        blending: NoBlending,
        side: DoubleSide,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
    })
}
