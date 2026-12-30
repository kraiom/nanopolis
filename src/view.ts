import * as T from 'three'
import { box, lot, vehicle } from './art'
import { directions, ports, sources, exits, type Traffic } from './game'

export function createView(host: HTMLElement, select: (index: number, erase: boolean) => void) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  host.append(canvas)
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 70)
  camera.position.set(12, 13.5, 12)
  camera.lookAt(0, 0.12, 0)
  const scene = new T.Scene(),
    town = new T.Group(),
    fleet = new T.Group(),
    lamp = new T.DirectionalLight('#ffefd9', 2.25)
  lamp.position.set(-4, 10, 5)
  lamp.castShadow = true
  Object.assign(lamp.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 })
  lamp.shadow.mapSize.set(1536, 1536)
  lamp.shadow.normalBias = 0.012
  scene.add(town, fleet, lamp, new T.HemisphereLight('#fffaff', '#c5caff', 1.85))
  const hover = new T.Mesh(
    new T.PlaneGeometry(0.97, 0.97),
    new T.MeshBasicMaterial({ color: '#fffba2', transparent: true, opacity: 0.42 })
  )
  hover.rotation.x = -Math.PI / 2
  hover.visible = false
  scene.add(hover)
  let width = 0,
    height = 0,
    labels: { tag: HTMLElement; point: T.Vector3 }[] = [],
    lots: T.Group[] = []
  const position = (i: number, y = 0) =>
    new T.Vector3((i % width) - (width - 1) / 2, y, Math.floor(i / width) - (height - 1) / 2)
  function draw() {
    renderer.render(scene, camera)
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h || !width) return
    renderer.setSize(w, h, false)
    const span = (width + height) * Math.SQRT1_2
    const scale = Math.min(w / (span + 0.42), h / (span * 0.625 + 1.65))
    camera.left = -w / scale / 2
    camera.right = -camera.left
    camera.top = h / scale / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for (const { tag, point } of labels) {
      const p = point.clone().project(camera)
      tag.style.left = `${(p.x + 1) * 50}%`
      tag.style.top = `${(1 - p.y) * 50}%`
    }
    draw()
  }
  new ResizeObserver(resize).observe(host)
  function setLot(i: number, tile: string, locked: boolean) {
    if (lots[i]) town.remove(lots[i])
    const piece = lot(tile, i, locked)
    piece.position.copy(position(i))
    town.add(piece)
    lots[i] = piece
  }
  function build(cells: string[], columns: number) {
    town.clear()
    fleet.clear()
    lots = []
    hover.visible = false
    for (const { tag } of labels) tag.remove()
    labels = []
    width = columns
    height = cells.length / columns
    box(town, '#324574', 0, -0.33, 0, width - 0.09, 0.21, height - 0.09)
    box(town, '#bd7957', 0, -0.2, 0, width, 0.22, height)
    box(town, '#61b573', 0, -0.063, 0, width + 0.012, 0.12, height + 0.012)
    cells.forEach((tile, i) => {
      setLot(i, tile, true)
      if (!(sources + exits).includes(tile)) return
      const tag = document.createElement('span'),
        entry = sources.includes(tile)
      tag.className = 'pin ' + (entry ? 'entry' : '')
      tag.textContent = entry ? 'IN' : 'OUT'
      host.append(tag)
      labels.push({ tag, point: position(i, 0.78) })
    })
    resize()
  }
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  function hit(e: PointerEvent | MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height
      ),
      camera
    )
    const p = ray.ray.intersectPlane(plane, new T.Vector3())
    if (!p) return -1
    const x = Math.floor(p.x + width / 2),
      y = Math.floor(p.z + height / 2)
    return x >= 0 && y >= 0 && x < width && y < height ? y * width + x : -1
  }
  canvas.onpointermove = (e) => {
    const i = e.pointerType === 'touch' ? -1 : hit(e)
    if (hover.userData.i === i) return
    hover.userData.i = i
    hover.visible = i >= 0
    if (hover.visible) hover.position.copy(position(i, 0.018))
    draw()
  }
  canvas.onpointerleave = () => {
    hover.userData.i = -1
    hover.visible = false
    draw()
  }
  canvas.onclick = (e) => {
    const i = hit(e)
    if (i >= 0) select(i, false)
  }
  canvas.oncontextmenu = (e) => {
    e.preventDefault()
    const i = hit(e)
    if (i >= 0) select(i, true)
  }
  function animate(game: Traffic, t: number) {
    for (const child of [...fleet.children])
      if (!game.cars.some((c) => c.id === child.userData.id)) fleet.remove(child)
    for (const car of game.cars) {
      let item = fleet.children.find((x) => x.userData.id === car.id)
      if (!item) {
        item = vehicle(car.id)
        item.userData.id = car.id
        fleet.add(item)
      }
      const [x, z] = directions[car.previous],
        [u, v] = directions[car.heading]
      const emerging = sources.includes(game.board[car.from]),
        waiting = car.at === car.from
      const road = ports[game.board[car.from]]
      const entry = road?.length === 2 ? road.find((d) => d !== car.previous) : undefined
      const [a, b] = entry === undefined ? [x, z] : directions[(entry + 2) % 4]
      const progress = waiting ? 0 : t,
        leave = Math.max(0, 0.5 - progress),
        enter = Math.max(0, progress - 0.5)
      const dx = ((x - a) * leave * leave) / 2 + ((u - x) * enter * enter) / 2
      const dz = ((z - b) * leave * leave) / 2 + ((v - z) * enter * enter) / 2
      item.position.copy(position(car.from, 0.017)).lerp(position(car.at, 0.017), progress)
      item.position.x += dx
      item.position.z += dz
      item.rotation.y = Math.atan2(
        x + (a - x) * leave + (u - x) * enter,
        z + (b - z) * leave + (v - z) * enter
      )
      if (emerging) item.position.add(new T.Vector3(x, 0, z).multiplyScalar(0.21 * (1 - progress)))
      item.scale.setScalar(
        car.arrived ? Math.min(1, (1 - t) * 2) : emerging ? 0.72 + 0.28 * progress : 1
      )
      if (!waiting)
        item.traverse((child) => {
          if (child.name.startsWith('wheel')) child.rotation.x = (game.tick + t) * 10
        })
    }
    draw()
  }
  return { build, setLot, draw, animate }
}
