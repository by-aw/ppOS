export interface DropShadow {
    x: number
    y: number
    radius: number
    color: string
    opacity: number
}

export interface Material {
    blur: string
    fills: readonly string[]
    shadows: readonly DropShadow[]
}

export const GLASS_MATERIAL: Material = {
    blur: 'backdrop-blur-[50px]',
    fills: ['bg-white/69', 'rounded-full border-[1.4px] border-white'],
    shadows: [{ x: 0, y: 18, radius: 39, color: '#000000', opacity: 0.02 }],
}

export const DOCK_MATERIAL: Material = {
    blur: 'backdrop-blur-[22px]',
    fills: ['bg-[#ff0000]/7', 'bg-black/35'],
    shadows: [
        { x: 0, y: -13.31, radius: 89.78, color: '#000000', opacity: 0.04 },
        { x: 0, y: 28, radius: 41.12, color: '#000000', opacity: 0.41 },
    ],
}
