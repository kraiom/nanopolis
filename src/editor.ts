import { rotate, validate, type Level } from './game'
import type { createView } from './view'

export function editor(
  panel: HTMLElement,
  view: ReturnType<typeof createView>,
  levels: Level[],
  listen: (handler: (index: number, erase: boolean) => void) => void,
  test: (level: Level, back: () => void) => void
) {
  const blank: Level = {
    name: 'New district',
    rows: Array(5).fill('.....'),
    stock: [6, 4, 0],
    cars: 4
  }
  let draft = structuredClone(blank),
    brush = 'E'
  const past: Level[] = [],
    future: Level[] = []
  const labels: Record<string, string> = {
    E: 'Entrance',
    w: 'Exit',
    '-': 'Straight',
    '1': 'Bend',
    '+': 'Crossing',
    h: 'House',
    b: 'Bistro',
    t: 'Trees',
    '.': 'Erase'
  }
  function commit(next: Level) {
    past.push(draft)
    future.length = 0
    draft = next
    render()
  }
  function render() {
    document.querySelector('main')!.classList.add('editing')
    const scroll = panel.querySelector('aside')?.scrollTop ?? 0
    const width = draft.rows[0].length,
      height = draft.rows.length
    panel.innerHTML = `<aside><a href="./">‹ Game</a><h2>World editor</h2><select aria-label="Load district"><option value="">Load district…</option><option value="new">New map</option></select>
 <label>Name<input id="title" maxlength="36"></label><div class="fields"><label>Width<input type="number" min="3" max="10" value="${width}"></label><label>Height<input type="number" min="3" max="10" value="${height}"></label><label>Cars / IN<input type="number" min="1" max="30" value="${draft.cars}"></label></div>
 <small>ROAD INVENTORY</small><div class="fields">${['Straight', 'Bend', 'Crossing'].map((s, i) => `<label>${s}<input type="number" min="0" max="100" value="${draft.stock[i]}"></label>`).join('')}</div>
 <div class="brushes">${Object.entries(labels)
   .map(([key, value]) => `<button data-tile="${key}">${value}</button>`)
   .join('')}</div>
 <button id="spin">Rotate (R)</button><div class="row"><button id="prev">Undo</button><button id="redo">Redo</button></div>
 <div class="row"><button id="import">Import</button><input type="file" hidden accept=".json"><button id="export">Export</button></div><button id="test">Playtest →</button><p id="notice" role="status"></p></aside>`
    const btn = (id: string) => panel.querySelector<HTMLButtonElement>('#' + id)!
    const message = (text: string) => (panel.querySelector('#notice')!.textContent = text)
    const loader = panel.querySelector('select')!
    levels.forEach((level, i) => loader.add(new Option(level.name, String(i))))
    loader.onchange = () => {
      if (loader.value)
        commit(structuredClone(loader.value === 'new' ? blank : levels[Number(loader.value)]))
    }
    const title = panel.querySelector<HTMLInputElement>('#title')!
    title.value = draft.name
    title.oninput = () => {
      draft.name = title.value
    }
    panel.querySelectorAll<HTMLInputElement>('input[type=number]').forEach(
      (node, i) =>
        (node.onchange = () => {
          if (!node.value || !node.checkValidity()) {
            render()
            return
          }
          const n = node.valueAsNumber,
            next = structuredClone(draft)
          if (i === 0) next.rows = draft.rows.map((row) => row.slice(0, n).padEnd(n, '.'))
          if (i === 1)
            next.rows = Array.from({ length: n }, (_, row) => draft.rows[row] ?? '.'.repeat(width))
          if (i === 2) next.cars = n
          if (i > 2) next.stock[i - 3] = n
          commit(next)
        })
    )
    const brushes = panel.querySelectorAll<HTMLButtonElement>('[data-tile]')
    function choose(tile: string) {
      brush = tile
      const sides = 'NESW'.indexOf(tile.toUpperCase())
      const group = ['NESW', 'nesw', '-|', '1234'].find((s) => s.includes(tile))
      brushes.forEach((node) =>
        node.setAttribute(
          'aria-pressed',
          String(group ? group.includes(node.dataset.tile!) : node.dataset.tile === tile)
        )
      )
      btn('spin').textContent = `Rotate (R) · ${sides >= 0 ? ['↗', '↘', '↙', '↖'][sides] : tile}`
      btn('spin').disabled = rotate(tile) === tile
    }
    brushes.forEach((node) => (node.onclick = () => choose(node.dataset.tile!)))
    choose(brush)
    btn('spin').onclick = () => choose(rotate(brush))
    btn('prev').disabled = !past.length
    btn('redo').disabled = !future.length
    btn('prev').onclick = () => {
      future.push(draft)
      draft = past.pop()!
      render()
    }
    btn('redo').onclick = () => {
      past.push(draft)
      draft = future.pop()!
      render()
    }
    const file = panel.querySelector<HTMLInputElement>('input[type=file]')!
    btn('import').onclick = () => file.click()
    file.onchange = async () => {
      try {
        if (file.files?.length) commit(validate(JSON.parse(await file.files[0].text())))
      } catch (err) {
        message(String(err))
        file.value = ''
      }
    }
    function valid() {
      try {
        return validate(draft)
      } catch (err) {
        message(String(err))
        return null
      }
    }
    btn('test').onclick = () => {
      if (valid()) test(structuredClone(draft), render)
    }
    btn('export').onclick = () => {
      if (!valid()) return
      const link = document.createElement('a')
      link.download = (draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'district') + '.json'
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(draft, null, 2) + '\n'], { type: 'application/json' })
      )
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
    window.onkeydown = (e) => {
      if (e.target instanceof HTMLInputElement || document.querySelector('dialog')?.open) return
      if (e.key.toLowerCase() === 'r') btn('spin').click()
    }
    listen((i, erase) => {
      const y = Math.floor(i / width),
        x = i % width,
        row = draft.rows[y],
        tile = erase ? '.' : brush
      if (row[x] === tile) return
      const next = structuredClone(draft)
      next.rows[y] = row.slice(0, x) + tile + row.slice(x + 1)
      commit(next)
    })
    panel.querySelector('aside')!.scrollTop = scroll
    view.build([...draft.rows.join('')], width)
  }
  render()
}
