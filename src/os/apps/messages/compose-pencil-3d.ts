import { Group, LatheGeometry, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from 'three'

export const COMPOSE_PENCIL_HEADROOM = 80

export function composePencilOrbitPose(progress: number) {
    const wave = Math.sin(Math.PI * progress)
    const angle = -wave * Math.PI * .48
    const reach = 36.2651 - 83.0634
    return {
        wave, angle,
        x: 88.0909 - reach * Math.sin(angle),
        y: 167.265 - 36.2651 + reach * Math.cos(angle) + 24 * wave * wave,
        z: -80 * Math.cos(Math.PI * progress),
    }
}

/** Solid pencil with the original silhouette and green shading at its resting pose. */
export function createComposePencil(canvas: HTMLCanvasElement) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio * 2, 4))
    renderer.setSize(175, 167.265, false)
    renderer.outputColorSpace = SRGBColorSpace
    renderer.setClearColor(0x000000, 0)
    const scene = new Scene()
    // Orthographic projection keeps the SVG's resting dimensions exact.
    const camera = new OrthographicCamera(-87.5, 87.5, 167.265 / 2, -167.265 / 2, 1, 1000)
    camera.position.set(87.5, 167.265 / 2, 320)
    camera.lookAt(87.5, 167.265 / 2, 0)

    // Sample the SVG's curved outline into a surface of revolution.
    const axis = 88.0909
    const tip = 83.0634
    const profile: Vector2[] = []
    function curve(points: number[][], samples: number) {
        for (let i = profile.length ? 1 : 0; i <= samples; i++) {
            const t = i / samples, u = 1 - t
            const x = u ** 3 * points[0][0] + 3 * u * u * t * points[1][0] + 3 * u * t * t * points[2][0] + t ** 3 * points[3][0]
            const y = u ** 3 * points[0][1] + 3 * u * u * t * points[1][1] + 3 * u * t * t * points[2][1] + t ** 3 * points[3][1]
            profile.push(new Vector2(Math.max(0, x - axis), tip - y))
        }
    }
    curve([[axis, tip], [89.02, tip], [89.9043, 82.6457], [90.4827, 81.8102]], 16)
    profile.push(new Vector2(98.0783 - axis, tip - 70.8389))
    curve([[98.0783, 70.8389], [100.099, 67.9198], [101.182, 64.4539], [101.182, 60.9036]], 24)
    profile.push(new Vector2(101.182 - axis, tip - 22.023))
    curve([[101.182, 22.023], [101.182, 21.5589], [100.918, 21.1351], [100.502, 20.9298]], 12)
    profile.push(new Vector2(100.367 - axis, tip - 20.8635))
    curve([[100.367, 20.8635], [96.472, 18.9426], [92.281, 17.9887], [axis, 18.007]], 32)
    profile[profile.length - 1].x = 0
    const geometry = new LatheGeometry(profile, 128)
    const material = new ShaderMaterial({
        uniforms: { light: { value: new Vector3(-.4, .5, 1).normalize() } },
        vertexShader: `
            varying vec3 localPosition;
            varying vec3 localNormal;
            varying vec3 facingNormal;
            void main() {
                localPosition = position;
                localNormal = normal;
                facingNormal = normalMatrix * normal;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 light;
            varying vec3 localPosition;
            varying vec3 localNormal;
            varying vec3 facingNormal;
            void main() {
                // Same gradient endpoints and colors as the original SVG.
                vec2 svgPosition = vec2(localPosition.x + 88.0909, 83.0634 - localPosition.y);
                vec2 direction = vec2(-13.682, -.5);
                float t = clamp(dot(svgPosition - vec2(101.182, 53.2651), direction) / dot(direction, direction), 0., 1.);
                vec3 color = mix(vec3(147., 220., 34.) / 255., vec3(210., 255., 141.) / 255., t);
                float radius = length(localPosition.xz);
                float leftEdge = radius + localPosition.x;
                float rightEdge = radius - localPosition.x;
                color = mix(color, vec3(178., 234., 93.) / 255., .8 * exp(-leftEdge / 2.2));
                color = mix(color, vec3(1.), .3 * exp(-rightEdge / 2.8));
                // Preserve the reference at rest; actual surface normals change
                // the lighting as the solid rotates toward the camera.
                vec3 baseLight = normalize(vec3(-.4, .5, 1.));
                float shade = dot(normalize(facingNormal), light) - dot(normalize(localNormal), baseLight);
                color += shade * .19;
                gl_FragColor = vec4(clamp(color, 0., 1.), 1.);
            }
        `,
    })
    const pencil = new Group()
    pencil.position.set(axis, 167.265 - tip, 0)
    pencil.add(new Mesh(geometry, material))
    scene.add(pencil)

    // Invisible paper writes depth only: the solid pencil can pass behind its
    // real top edge, then rotate in front without a screen-space reveal mask.
    const paperGeometry = new PlaneGeometry(1, 1)
    const paperMaterial = new ShaderMaterial({
        colorWrite: false,
        uniforms: { size: { value: new Vector2(109, 83) }, radius: { value: 26 } },
        vertexShader: `varying vec2 paperUv;
            void main() { paperUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `varying vec2 paperUv; uniform vec2 size; uniform float radius;
            void main() {
                vec2 q = abs((paperUv - .5) * size) - (size * .5 - radius);
                if (length(max(q, 0.)) + min(max(q.x, q.y), 0.) > radius) discard;
                gl_FragColor = vec4(0.);
            }`,
    })
    const paper = new Mesh(paperGeometry, paperMaterial)
    paper.renderOrder = -1
    paper.visible = false
    scene.add(paper)
    let orbitView = false
    function setOrbitView(active: boolean) {
        if (orbitView === active) return
        orbitView = active
        const padding = active ? COMPOSE_PENCIL_HEADROOM : 0
        renderer.setSize(175, 167.265 + padding, false)
        camera.top = 167.265 / 2 + padding
        camera.updateProjectionMatrix()
    }

    return {
        render(lift: number, lightX: number, lightY: number) {
            setOrbitView(false)
            paper.visible = false
            pencil.position.set(axis + lightX * 24 * lift, 167.265 - tip - lightY * 18 * lift, 0)
            const paperProgress = Math.max(0, Math.min(1, ((lightY + 1) * .5 * 104.5 - 21.5) / 83))
            pencil.rotation.set(paperProgress ** 1.4 * 55 * Math.PI / 180 * lift, 0, 0)
            material.uniforms.light.value.set(-.4 + lightX * .18, .5 - lightY * .1, 1).normalize()
            renderer.render(scene, camera)
        },
        renderOrbit(progress: number, sheet = { width: 109, height: 83, radius: 26 }) {
            setOrbitView(true)
            const pose = composePencilOrbitPose(progress)
            pencil.rotation.set(0, 0, pose.angle)
            // Sweep sideways around the paper's top edge, keeping the full
            // pencil silhouette as it moves from behind the sheet to the front.
            pencil.position.set(pose.x, pose.y, pose.z)
            paper.visible = true
            paper.scale.set(sheet.width, sheet.height, 1)
            paper.position.set(axis + sheet.width * (.5 - (axis - 33) / 109), 167.265 - 36.2651 - sheet.height / 2, 0)
            paperMaterial.uniforms.size.value.set(sheet.width, sheet.height)
            paperMaterial.uniforms.radius.value = sheet.radius
            material.uniforms.light.value.set(-.4, .5, 1).normalize()
            renderer.render(scene, camera)
        },
        dispose() {
            geometry.dispose()
            material.dispose()
            paperGeometry.dispose()
            paperMaterial.dispose()
            renderer.dispose()
        },
    }
}
