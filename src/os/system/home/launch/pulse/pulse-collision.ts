import type { WindowFrame } from '../window-frame'

export interface Body {
    restX: number
    restY: number
    x: number
    y: number
    ox: number
    oy: number
    vx: number
    vy: number
    radius: number
}

function worldX(body: Body) {
    return body.restX + body.x + body.ox
}

function worldY(body: Body) {
    return body.restY + body.y + body.oy
}

function separate(body: Body, nx: number, ny: number, depth: number) {
    body.x += nx * depth
    body.y += ny * depth
    const approach = body.vx * nx + body.vy * ny
    if (approach >= 0) return
    body.vx -= nx * approach
    body.vy -= ny * approach
}

export function collideFrame(body: Body, frame: WindowFrame, gap: number) {
    const px = worldX(body) - (frame.x + frame.width / 2)
    const py = worldY(body) - (frame.y + frame.height / 2)
    const radius = Math.min(frame.radius, frame.width / 2, frame.height / 2)
    const qx = Math.abs(px) - (frame.width / 2 - radius)
    const qy = Math.abs(py) - (frame.height / 2 - radius)
    const sx = Math.sign(px) || 1
    const sy = Math.sign(py) || 1

    let nx: number
    let ny: number
    let distance: number
    if (qx > 0 || qy > 0) {
        const ox = Math.max(qx, 0)
        const oy = Math.max(qy, 0)
        const length = Math.hypot(ox, oy)
        nx = (ox / length) * sx
        ny = (oy / length) * sy
        distance = length - radius
    } else if (qx > qy) {
        nx = sx
        ny = 0
        distance = qx - radius
    } else {
        nx = 0
        ny = sy
        distance = qy - radius
    }

    const depth = body.radius + gap - distance
    if (depth > 0) separate(body, nx, ny, depth)
}

export function collidePair(a: Body, b: Body, aShare = 0.5, capAtRest = true) {
    const dx = worldX(b) - worldX(a)
    const dy = worldY(b) - worldY(a)
    const distance = Math.hypot(dx, dy)
    const radii = a.radius + b.radius
    const spacing = capAtRest ? Math.min(radii, Math.hypot(b.restX - a.restX, b.restY - a.restY)) : radii
    const depth = spacing - distance
    if (depth <= 0 || distance === 0) return
    const nx = dx / distance
    const ny = dy / distance
    if (aShare > 0) separate(a, -nx, -ny, depth * aShare)
    if (aShare < 1) separate(b, nx, ny, depth * (1 - aShare))
}
