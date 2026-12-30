export const sources = 'NESW'
export const exits = 'nesw'
export const tools = ['-|', '1234', '+']
export const scenery = 'htb'
export const ports: Record<string, number[]> = {
  '-': [1, 3],
  '|': [0, 2],
  '1': [0, 1],
  '2': [1, 2],
  '3': [2, 3],
  '4': [3, 0],
  '+': [0, 1, 2, 3]
}
export const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0]
]
export type Level = { name: string; rows: string[]; stock: number[]; cars: number }
export type Car = {
  id: number
  at: number
  from: number
  heading: number
  previous: number
  blocked: boolean
  arrived: boolean
}
export function neighbor(i: number, d: number, width: number) {
  const [dx, dy] = directions[d]
  const x = (i % width) + dx
  return x < 0 || x >= width ? -1 : i + dx + dy * width
}
export function validate(level: Level) {
  if (!level || typeof level.name !== 'string' || !level.name.trim() || level.name.length > 36)
    throw Error('Give the district a name (1–36 characters).')
  const { rows, stock, cars } = level
  if (
    !Array.isArray(rows) ||
    rows.length < 3 ||
    rows.length > 10 ||
    rows.some(
      (row) =>
        typeof row !== 'string' ||
        row.length < 3 ||
        row.length > 10 ||
        row.length !== rows[0].length
    )
  )
    throw Error('Use a rectangular 3–10 by 3–10 map.')
  if (
    !Array.isArray(stock) ||
    stock.length !== 3 ||
    stock.some((n) => !Number.isInteger(n) || n < 0 || n > 100) ||
    !Number.isInteger(cars) ||
    cars < 1 ||
    cars > 30
  )
    throw Error('Supply 0–100 of each road and 1–30 cars per entrance.')
  const cells = rows.join('')
  let count = 0,
    targets = 0
  for (let i = 0; i < cells.length; i++) {
    const tile = cells[i]
    if (!('.' + sources + exits + scenery + tools.join('')).includes(tile))
      throw Error(`Unknown tile: ${tile}`)
    const d = sources.indexOf(tile.toUpperCase())
    if (d < 0) continue
    if (sources.includes(tile)) count++
    else targets++
    const next = cells[neighbor(i, d, rows[0].length)]
    const opposite = (d + 2) % 4
    const partner = sources.includes(tile) ? exits[opposite] : sources[opposite]
    if (next !== '.' && next !== partner && !ports[next]?.includes(opposite))
      throw Error(
        `Tunnel in row ${Math.floor(i / rows[0].length) + 1}, column ${(i % rows[0].length) + 1} faces a blockage.`
      )
  }
  if (!count || targets !== count)
    throw Error('Place equal numbers of entrances and exits (at least one pair).')
  return level
}
export function rotate(tile: string) {
  const group = [sources, exits, ...tools].find((g) => g.includes(tile))
  return group ? group[(group.indexOf(tile) + 1) % group.length] : tile
}
export class Traffic {
  board: string[]
  stock: number[]
  width: number
  cars: Car[] = []
  delivered = 0
  private spawned = 0
  tick = 0
  total: number
  history: { i: number; before: string }[] = []
  gates: { at: number; remaining: number }[] = []
  constructor(public level: Level) {
    validate(level)
    this.width = level.rows[0].length
    this.board = [...level.rows.join('')]
    this.stock = [...level.stock]
    this.board.forEach((tile, at) => {
      if (sources.includes(tile)) this.gates.push({ at, remaining: level.cars })
    })
    this.total = level.cars * this.gates.length
    this.spawn()
  }
  get won() {
    return this.delivered === this.total
  }
  get jammed() {
    return this.cars.filter((c) => c.blocked).length
  }
  private spawn() {
    for (const gate of this.gates) {
      const at = gate.at
      if (!gate.remaining || this.cars.some((c) => c.at === at)) continue
      const heading = sources.indexOf(this.board[at])
      gate.remaining--
      this.cars.push({
        id: ++this.spawned,
        at,
        from: at,
        heading,
        previous: heading,
        blocked: false,
        arrived: false
      })
    }
  }
  editable(i: number) {
    return (
      this.level.rows[Math.floor(i / this.width)]?.[i % this.width] === '.' &&
      !this.cars.some((c) => c.at === i || c.from === i)
    )
  }
  place(i: number, tile: string, undo = false) {
    if (!this.editable(i)) return false
    const before = this.board[i],
      old = tools.findIndex((g) => g.includes(before)),
      next = tools.findIndex((g) => g.includes(tile))
    if (
      before === tile ||
      (next === -1 && tile !== '.') ||
      (old !== next && next >= 0 && !this.stock[next])
    )
      return false
    if (old >= 0) this.stock[old]++
    if (next >= 0) this.stock[next]--
    this.board[i] = tile
    if (!undo) this.history.push({ i, before })
    return true
  }
  undo() {
    const last = this.history.at(-1)
    if (!last || !this.place(last.i, last.before, true)) return false
    this.history.pop()
    return true
  }
  settle() {
    for (const car of this.cars) car.from = car.at
  }
  step() {
    this.tick++
    this.cars = this.cars.filter((c) => !c.arrived)
    const occupied = new Set(this.cars.map((c) => c.at))
    for (const car of this.cars) {
      car.previous = car.heading
      car.from = car.at
      const next = neighbor(car.at, car.heading, this.width),
        tile = this.board[next]
      const entry = (car.heading + 2) % 4
      const arrived = tile === exits[entry]
      car.blocked = occupied.has(next) || (!arrived && !ports[tile]?.includes(entry))
      if (car.blocked) continue
      occupied.delete(car.at)
      occupied.add(next)
      car.at = next
      car.arrived = arrived
      if (arrived) this.delivered++
      else if (tile !== '+') car.heading = ports[tile].find((d) => d !== entry)!
    }
    if (this.tick % 2 === 0) this.spawn()
  }
}
