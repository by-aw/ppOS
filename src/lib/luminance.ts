const SAMPLE_SIZE = 8
const MIN_OPAQUE_ALPHA = 128

let sampleContext: CanvasRenderingContext2D | null = null

function getSampleContext() {
    if (!sampleContext) {
        const canvas = document.createElement('canvas')
        canvas.width = SAMPLE_SIZE
        canvas.height = SAMPLE_SIZE
        sampleContext = canvas.getContext('2d', { willReadFrequently: true })
    }
    return sampleContext
}

function toLinear(channel: number) {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function averageLuminance(data: Uint8ClampedArray) {
    let total = 0
    let weight = 0
    for (let index = 0; index < data.length; index += 4) {
        const alpha = data[index + 3] / 255
        total +=
            alpha *
            (0.2126 * toLinear(data[index]) +
                0.7152 * toLinear(data[index + 1]) +
                0.0722 * toLinear(data[index + 2]))
        weight += alpha
    }
    return weight === 0 ? null : total / weight
}

export function colorLuminance(color: string) {
    const context = getSampleContext()
    if (!context) return null
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    const pixel = context.getImageData(0, 0, 1, 1).data
    return pixel[3] < MIN_OPAQUE_ALPHA ? null : averageLuminance(pixel)
}

function objectFitScale(image: HTMLImageElement, box: DOMRect) {
    const fillX = box.width / image.naturalWidth
    const fillY = box.height / image.naturalHeight
    switch (getComputedStyle(image).objectFit) {
        case 'cover':
            return { x: Math.max(fillX, fillY), y: Math.max(fillX, fillY) }
        case 'contain':
            return { x: Math.min(fillX, fillY), y: Math.min(fillX, fillY) }
        case 'scale-down':
            return { x: Math.min(1, fillX, fillY), y: Math.min(1, fillX, fillY) }
        case 'none':
            return { x: 1, y: 1 }
        default:
            return { x: fillX, y: fillY }
    }
}

export function imageLuminance(image: HTMLImageElement, region: DOMRect) {
    const context = getSampleContext()
    if (!context || !image.complete || image.naturalWidth === 0) return null

    const box = image.getBoundingClientRect()
    const scale = objectFitScale(image, box)
    const offsetX = (box.width - image.naturalWidth * scale.x) / 2
    const offsetY = (box.height - image.naturalHeight * scale.y) / 2

    context.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
    context.drawImage(
        image,
        (region.left - box.left - offsetX) / scale.x,
        (region.top - box.top - offsetY) / scale.y,
        region.width / scale.x,
        region.height / scale.y,
        0,
        0,
        SAMPLE_SIZE,
        SAMPLE_SIZE,
    )

    try {
        return averageLuminance(context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data)
    } catch {
        return null
    }
}
