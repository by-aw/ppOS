/** Continuous at the straight/curved join; compression increases toward the edge. */
export function warpEdgeY(y: number, height: number, radius: number, compression: number) {
    const r = Math.min(radius, height / 2)
    if (r <= 0) return y
    function bend(t: number) { return t + compression * t * t * (1 - t) }
    if (y < r) return r * (1 - bend(1 - y / r))
    if (y > height - r) return height - r + r * bend((y - height + r) / r)
    return y
}

export function displayEdgeInset(y: number, height: number, radius: number) {
    const r = Math.min(radius, height / 2)
    const distance = Math.max(0, Math.min(r, y, height - y))
    return r - Math.sqrt(Math.max(0, r * r - (r - distance) ** 2))
}

export function edgeMesh(width: number, height: number, radius: number, strength: number, compression: number, step: number) {
    const positions = new Set([0, radius, height - radius, height])
    for (let y = step; y < radius; y += step) positions.add(y)
    for (let y = height - radius; y < height; y += step) positions.add(y)
    const vertices: number[] = []
    for (const y of [...positions].sort((a, b) => a - b)) {
        const warped = warpEdgeY(y, height, radius, compression * strength)
        const inset = displayEdgeInset(warped, height, radius) * strength
        vertices.push(inset, warped, 0, y, width - inset, warped, 1, y)
    }
    return new Float32Array(vertices)
}


/** Leave the newest message untouched, then introduce the lower-edge warp with scroll. */
export function bottomMorphProgress(remaining: number) {
    return Math.max(0, Math.min(1, (remaining - 2) / 120))
}
