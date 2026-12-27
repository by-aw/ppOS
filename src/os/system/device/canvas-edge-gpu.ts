import { edgeMesh } from './canvas-edge-warp'

type ElementImage = { width: number; height: number; close(): void }
type DrawableCanvas = HTMLCanvasElement & {
    captureElementImage?(element: HTMLElement): ElementImage
    getElementImageDefaultSize?(element: HTMLElement): { width: number; height: number }
}
type DrawableGL = WebGL2RenderingContext & {
    texElementSubImage2D(target: number, level: number, x: number, y: number, element: HTMLElement, options: { width: number; height: number }): void
}

/** One cached DOM texture, one mesh, one draw call per scroll frame. */
export function createEdgeGPU(canvas: HTMLCanvasElement) {
    if (typeof WebGL2RenderingContext === 'undefined' || !('texElementSubImage2D' in WebGL2RenderingContext.prototype)) return null
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true }) as DrawableGL | null
    if (!gl) return null
    const program = gl.createProgram()!
    const shaders: WebGLShader[] = []
    function shader(type: number, source: string) {
        const result = gl!.createShader(type)!
        gl!.shaderSource(result, source)
        gl!.compileShader(result)
        if (!gl!.getShaderParameter(result, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(result) ?? 'Edge shader compilation failed')
        gl!.attachShader(program, result)
        shaders.push(result)
    }
    shader(gl.VERTEX_SHADER, `#version 300 es
        in vec4 point;
        uniform vec2 viewportSize;
        uniform float scrollTop;
        uniform float sourceHeight;
        uniform float bottomMorph;
        out vec2 uv;
        void main() {
            vec2 position = point.xy;
            if (point.w > viewportSize.y * 0.5) {
                position = mix(vec2(point.z * viewportSize.x, point.w), position, bottomMorph);
            }
            gl_Position = vec4(position.x / viewportSize.x * 2.0 - 1.0, 1.0 - position.y / viewportSize.y * 2.0, 0.0, 1.0);
            uv = vec2(point.z, (point.w + scrollTop) / sourceHeight);
        }`)
    shader(gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float;
        uniform sampler2D image;
        in vec2 uv;
        out vec4 color;
        void main() {
            if (uv.y < 0.0 || uv.y > 1.0) discard;
            color = texture(image, uv);
        }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Edge shader link failed')
    const buffer = gl.createBuffer()!
    const vao = gl.createVertexArray()!
    const texture = gl.createTexture()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    const location = gl.getAttribLocation(program, 'point')
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, 16, 0)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'image'), 0)
    const sizeUniform = gl.getUniformLocation(program, 'viewportSize')
    const scrollUniform = gl.getUniformLocation(program, 'scrollTop')
    const sourceUniform = gl.getUniformLocation(program, 'sourceHeight')
    const bottomUniform = gl.getUniformLocation(program, 'bottomMorph')
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
    let textureWidth = 0, textureHeight = 0, count = 0, meshKey = ''
    return {
        upload(element: HTMLElement, ratio: number) {
            const drawable = canvas as DrawableCanvas
            let image: ElementImage | undefined
            let size: { width: number; height: number }
            try {
                if (drawable.captureElementImage) {
                    image = drawable.captureElementImage(element)
                    size = image
                } else size = drawable.getElementImageDefaultSize?.(element) ?? { width: element.offsetWidth * ratio, height: element.offsetHeight * ratio }
                if (size.width <= 0 || size.height <= 0) throw new Error('DOM snapshot is not ready')
                const resolution = Math.min(1, maxTexture / size.width, maxTexture / size.height)
                const w = Math.min(maxTexture, Math.max(1, Math.ceil(size.width * resolution))), h = Math.min(maxTexture, Math.max(1, Math.ceil(size.height * resolution)))
                gl.bindTexture(gl.TEXTURE_2D, texture)
                if (w !== textureWidth || h !== textureHeight) {
                    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
                    textureWidth = w
                    textureHeight = h
                }
                // The drawing buffer and browser compositor use premultiplied alpha.
                gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
                gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, element, { width: w, height: h })
                gl.useProgram(program)
                gl.uniform1f(sourceUniform, element.offsetHeight)
            } finally { image?.close() }
        },
        draw(width: number, height: number, radius: number, strength: number, compression: number, step: number, scroll: number, bottomMorph = 1) {
            const key = `${width}:${height}:${radius}:${strength}:${compression}:${step}`
            gl.useProgram(program)
            gl.bindVertexArray(vao)
            if (meshKey !== key) {
                const vertices = edgeMesh(width, height, radius, strength, compression, step)
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
                gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
                count = vertices.length / 4
                meshKey = key
                gl.uniform2f(sizeUniform, width, height)
            }
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.uniform1f(scrollUniform, scroll)
            gl.uniform1f(bottomUniform, bottomMorph)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, count)
        },
        dispose() {
            gl.deleteTexture(texture)
            gl.deleteBuffer(buffer)
            gl.deleteVertexArray(vao)
            gl.deleteProgram(program)
            for (const shader of shaders) gl.deleteShader(shader)
        },
    }
}
