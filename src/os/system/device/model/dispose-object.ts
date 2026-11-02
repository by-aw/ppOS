import { Mesh, Texture, type Material, type Object3D } from 'three'

export function disposeObject(root: Object3D) {
    root.traverse((child) => {
        if (!(child instanceof Mesh)) return
        child.geometry.dispose()
        disposeMaterial(child.material)
    })
}

export function disposeMaterial(material: Material | Material[]) {
    for (const entry of Array.isArray(material) ? material : [material]) {
        for (const value of Object.values(entry)) {
            if (value instanceof Texture) value.dispose()
        }
        entry.dispose()
    }
}
