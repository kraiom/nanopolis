import { localFiles } from './assets'
import * as T from 'three'
import { directions, exits, ports, sources } from './game'

const models = new Map<string, T.Object3D>()
export async function loadArt() {
  if (!localFiles.includes('city.glb')) return
  const url = './local-art/city.glb'
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const pack = await new GLTFLoader().loadAsync(url)
  for (const model of pack.scene.children) models.set(model.name, model)
}
const cube = new T.BoxGeometry(),
  leaves = new T.DodecahedronGeometry(1),
  wheel = new T.CylinderGeometry(1, 1, 1, 12)
const materials = new Map<string, T.Material>()
function piece(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number
) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color }))
  const mesh = new T.Mesh(geometry, materials.get(color))
  mesh.scale.set(w, h, d)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
export function box(
  parent: T.Object3D,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number
) {
  return piece(parent, cube, color, x, y, z, w, h, d)
}
function model(name: string, size: number) {
  const object = models.get(name)?.clone()
  if (!object) return
  const bounds = new T.Box3().setFromObject(object),
    v = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3())
  const scale = size / Math.max(v.x, v.y, v.z)
  object.scale.setScalar(scale)
  object.position.set(-center.x, -bounds.min.y, -center.z).multiplyScalar(scale)
  object.traverse((child) => {
    child.castShadow = child.receiveShadow = true
  })
  return object
}
const paint = ['#ff7358', '#ffd353', '#52d6f9', '#88ebe6', '#f191d1']
export function vehicle(id: number) {
  const group = new T.Group(),
    index = (id - 1) % 5,
    car = model(`car_0${index + 1}`, 0.68)
  if (car) group.add(car)
  else {
    const color = paint[index]
    box(group, color, 0, 0.135, 0, 0.33, 0.14, 0.62)
    box(group, '#254265', 0, 0.23, -0.03, 0.29, 0.13, 0.34)
    box(group, color, 0, 0.3, -0.03, 0.3, 0.04, 0.32)
    for (const side of [-1, 1]) {
      box(group, '#fff7ae', side * 0.105, 0.15, 0.314, 0.075, 0.05, 0.012)
      for (const z of [-0.18, 0.18])
        piece(group, wheel, '#192438', side * 0.16, 0.083, z, 0.082, 0.055, 0.082).rotation.z =
          Math.PI / 2
    }
  }
  return group
}
function greenery(group: T.Group, index: number) {
  const tree = new T.Group(),
    size = 0.44 + ((index * 17) % 5) * 0.065,
    art = model('Tree_01_A', size)
  if (art) tree.add(art)
  else {
    box(tree, '#955443', 0, 0.15, 0, 0.085, 0.3, 0.085)
    piece(tree, leaves, index % 2 ? '#20956c' : '#49b76c', 0, 0.4, 0, 0.24, 0.31, 0.24)
  }
  tree.position.set(0.17, 0.01, -0.17)
  tree.rotation.y = index * 2
  group.add(tree)
  piece(group, leaves, '#50b469', -0.23, 0.08, 0.15, 0.15, 0.13, 0.15)
  piece(group, leaves, '#88d34b', -0.05, 0.05, 0.23, 0.11, 0.11, 0.11)
}
function building(group: T.Group, tile: string, index: number) {
  const art = model(tile === 'h' ? 'house_01_A' : 'bistro_01_A', 0.87)
  const house = new T.Group()
  if (art) house.add(art)
  else {
    const roof = tile === 'h' ? '#f46d53' : '#268f95'
    box(house, '#fff2cf', 0, 0.235, 0, 0.64, 0.47, 0.6)
    box(house, roof, 0, 0.51, 0, 0.72, 0.11, 0.7)
    box(house, '#a45141', -0.2, 0.6, -0.15, 0.12, 0.23, 0.12)
    for (const s of [-1, 1]) {
      box(house, '#35527c', s * 0.18, 0.24, 0.303, 0.14, 0.16, 0.02)
      box(house, '#35527c', 0.324, 0.26, s * 0.15, 0.02, 0.15, 0.16)
    }
    box(house, '#794656', 0, 0.14, 0.31, 0.12, 0.28, 0.02)
  }
  house.rotation.y = index % 2 ? Math.PI / 2 : 0
  group.add(house)
}
function texture(key: string, draw: (ctx: CanvasRenderingContext2D) => void) {
  if (!materials.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    draw(canvas.getContext('2d')!)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    materials.set(key, new T.MeshStandardMaterial({ map }))
  }
  return materials.get(key)!
}
const ground = new T.PlaneGeometry()
function surface(tile: string, locked: boolean) {
  const mat = texture(tile + locked, (ctx) => {
    ctx.fillStyle = tile === '.' ? '#a2da87' : '#80c978'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff24' : '#287b451c'
      ctx.fillRect((i * 137) % 249, (i * i * 17) % 249, 7, 4)
    }
    if (tile === '.') {
      ctx.strokeStyle = '#e0f6af'
      ctx.lineWidth = 4
      ctx.setLineDash([12, 10])
      ctx.beginPath()
      ctx.roundRect(10, 10, 236, 236, 24)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#d9f4ae'
      ctx.fillRect(108, 124, 40, 8)
      ctx.fillRect(124, 108, 8, 40)
      return
    }
    const gate = sources.indexOf(tile.toUpperCase())
    const pairs =
      gate >= 0
        ? [[gate, (gate + 2) % 4]]
        : tile === '+'
          ? [
              [0, 2],
              [1, 3]
            ]
          : ports[tile]
            ? [ports[tile]]
            : []
    ctx.translate(128, 128)
    for (const [lineWidth, color] of [
      [210, locked ? '#d3dce4' : '#ffe789'],
      [172, '#364358'],
      [158, '#53627a'],
      [7, '#fff1ba']
    ] as const) {
      ctx.strokeStyle = color
      ctx.lineWidth = lineWidth
      if (lineWidth === 7) ctx.setLineDash([26, 20])
      for (const [a, b] of pairs) {
        const [x, y] = directions[a],
          [u, v] = directions[b]
        ctx.beginPath()
        ctx.moveTo(x * 130, y * 130)
        ctx.quadraticCurveTo(0, 0, u * 130, v * 130)
        ctx.stroke()
      }
    }
  })
  const mesh = new T.Mesh(ground, mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.receiveShadow = true
  return mesh
}
const arch = new T.TorusGeometry(0.32, 0.085, 6, 16, Math.PI)
function tunnel(g: T.Group, tile: string) {
  const entry = sources.includes(tile),
    color = entry ? '#ffae38' : '#31e7ca',
    dark = '#27334f'
  g.rotation.y = Math.atan2(
    ...(directions[sources.indexOf(tile.toUpperCase())] as [number, number])
  )
  box(g, dark, 0, 0.163, -0.21, 0.78, 0.32, 0.52)
  for (let i = 0; i < 3; i++)
    piece(g, arch, i === 2 ? color : dark, 0, 0.28, -0.37 + i * 0.21, 1, 1, 1.5)
  piece(g, wheel, '#151e39', 0, 0.28, -0.17, 0.32, 0.4, 0.32).rotation.x = Math.PI / 2
  for (const s of [-1, 1]) {
    box(g, color, s * 0.321, 0.14, 0.05, 0.15, 0.28, 0.15)
    box(g, '#fff6c5', s * 0.32, 0.2, 0.13, 0.085, 0.055, 0.02)
    for (const z of [0.24, 0.39])
      box(g, color, s * 0.06, 0.009, z, 0.166, 0.016, 0.045).rotation.y = s * (entry ? 0.6 : -0.6)
  }
}
export function lot(tile: string, index: number, locked: boolean) {
  const group = new T.Group()
  group.add(surface(tile, locked))
  if (tile === 't') greenery(group, index)
  if (tile === 'h' || tile === 'b') building(group, tile, index)
  if ((sources + exits).includes(tile)) {
    const gate = new T.Group()
    tunnel(gate, tile)
    group.add(gate)
  }
  return group
}
