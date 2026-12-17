import * as T from 'three'
import { grain, receipt } from './ink'
import { sheet } from './sheet'
import * as glsl from './shaders'

export const rotation = -0.078
export function scene(canvas: HTMLCanvasElement, ctx: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({
    canvas,
    context: ctx,
    antialias: true,
    alpha: false,
  })
  renderer.setClearColor(0)
  const world = new T.Scene(),
    light = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20)
  camera.position.z = 5
  const shadow = new T.WebGLRenderTarget(768, 1248, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const { mesh, bend } = sheet()

  const uniforms = {
    view: { value: new T.Vector2() },
    origin: { value: new T.Vector2() },
    rotation: { value: rotation },
    noiseMap: { value: grain() },
    ink: { value: receipt() },
    shadowMap: { value: shadow.texture },
    changed: { value: 0 },
    amount: { value: 0 },
  }
  function add(
    scene: T.Scene,
    geometry: T.BufferGeometry,
    key: 'print' | 'shadow' | 'desk',
    props: T.ShaderMaterialParameters = {},
  ) {
    const object = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        vertexShader: glsl[`${key}Vertex`],
        fragmentShader: glsl[`${key}Fragment`],
        ...props,
      }),
    )
    object.frustumCulled = false
    scene.add(object)
    return object
  }
  const table = add(world, new T.PlaneGeometry(2, 2), 'desk', {
    depthWrite: false,
    depthTest: false,
  })
  table.renderOrder = -1
  const projection = add(light, mesh, 'shadow', { side: T.DoubleSide })
  const slip = add(world, mesh, 'print', { side: T.DoubleSide })
  slip.rotation.z = rotation

  function draw(amount: number, at: number, side: number, changed: boolean) {
    bend(amount, at, side)
    uniforms.amount.value = amount
    uniforms.changed.value = Number(changed)
    renderer.setRenderTarget(shadow)
    renderer.render(light, camera)
    renderer.setRenderTarget(null)
    renderer.render(world, camera)
  }
  function resize(width: number, height: number, scale: number, cy: number) {
    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(5300000 / (width * height)),
      ),
    )
    renderer.setSize(width, height, false)
    const vx = width / (2 * scale),
      vy = height / (2 * scale)
    Object.assign(camera, { left: -vx, right: vx, top: vy, bottom: -vy })
    camera.updateProjectionMatrix()
    uniforms.view.value.set(vx, vy)
    uniforms.origin.value.set(0, 1 - (2 * cy) / height)
    slip.position.y = (height / 2 - cy) / scale
  }
  function dispose() {
    mesh.dispose()
    table.geometry.dispose()
    for (const object of [table, projection, slip]) object.material.dispose()
    uniforms.noiseMap.value.dispose()
    uniforms.ink.value.dispose()
    shadow.dispose()
    renderer.dispose()
  }
  return { draw, resize, dispose }
}
