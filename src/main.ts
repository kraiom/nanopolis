import { localFiles } from './assets'
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import './style.css'
import { Traffic, rotate, tools, type Level } from './game'
import { campaign } from './levels'
import { loadArt } from './art'
import { createView } from './view'
import musicUrl from './audio/music/Lively_Lumpsucker.mp3'
import rushUrl from './audio/music/Hyperfun.mp3'

const main = document.querySelector('main')!
const el = (id: string) => document.getElementById(id)!
const icons: Record<string, string> = {
  levels: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  music: 'M9 17V5l11-2v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  help: 'M8 8a4 4 0 1 1 6 3.5Q12 12 12 14M12 18h.01M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  reset: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
  undo: 'M9 5l-6 6 6 6M4 11h10q7 0 7 8',
  erase: 'M3 15l11-12 8 7-10 11H9z M8 10l8 7M11 21h11',
  rotate: 'M15 3l5 5-5 5M20 8h-9a7 7 0 0 0 0 14',
  play: 'M6 3l14 9-14 9z',
  pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
  close: 'M5 5l14 14M5 19L19 5'
}
function icon(name: string) {
  return `<svg width="21" height="21" viewBox="0 0 24 24" fill="${['play', 'pause'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
}
function button(id: string, label: string) {
  return `<button id="${id}" title="${label}" aria-label="${label}">${icon(id)}</button>`
}
function road(tile: string) {
  const path: Record<string, string> = {
    '-': 'M0 20H40',
    '|': 'M20 0V40',
    '1': 'M20 0 Q20 20 40 20',
    '2': 'M20 40 Q20 20 40 20',
    '3': 'M20 40 Q20 20 0 20',
    '4': 'M20 0 Q20 20 0 20',
    '+': 'M0 20H40M20 0V40'
  }
  return `<svg width="56" height="36" viewBox="-1 -1 42 42" aria-hidden="true"><g transform="translate(20 20) scale(1.07 .68) rotate(45) translate(-20 -20)"><rect width="40" height="40" fill="#89d687" rx="3"/><path d="${path[tile]}" stroke="#394464" stroke-width="23" fill="none"/><path d="${path[tile]}" stroke="#fff4b5" stroke-width="2" stroke-dasharray="5 4" fill="none"/></g></svg>`
}
const hints = [
  'Fill the two gaps between IN and OUT. Then press Start.',
  'Tap a placed road to rotate it. Yellow edges mean you can edit.',
  'Use the fixed roads to find a way past the market.',
  'Crossings carry both routes straight through. Cars take turns.',
  'Wind through the neighborhood with the roads you have.',
  'Keep both routes moving through two busy intersections.'
]
const number = (i: number) => String(i + 1).padStart(2, '0')
function storage(key: string, value?: string) {
  try {
    if (value !== undefined) localStorage.setItem('nano:' + key, value)
    return localStorage.getItem('nano:' + key)
  } catch {
    return null
  }
}
async function start() {
  const [{ ids, levels }] = await Promise.all([
    campaign(),
    loadArt().catch((err) => console.warn('Using built-in scenery', err))
  ])
  main.innerHTML = `<header><div class="brand"><i>»</i>Nano<span>polis</span></div><nav><span id="track"></span>${button('music', 'Music')}${button('help', 'How to play')}</nav></header><div id="scene"></div><div id="panel"></div><dialog><div id="content"></div></dialog>`
  const dialog = document.querySelector('dialog')!,
    music = new Audio()
  music.volume = 0.26
  music.loop = true
  const view = createView(el('scene'), (i, erase) => select(i, erase))
  let select: (i: number, erase: boolean) => void = () => {},
    frame = 0
  const done = new Set(ids.filter((id) => storage('win:' + id) === 'done'))
  const modal = (body: string, close = true) => {
    el('content').innerHTML = (close ? button('close', 'Close') : '') + body
    if (close) el('close').onclick = () => dialog.close()
    dialog.oncancel = (e) => {
      if (!close) e.preventDefault()
    }
    dialog.showModal()
  }
  const soundtrack = ['2-Lazy Tides.mp3', '5-Coastal Daydreams.mp3', '1-Sunlit Shores.mp3']
  let muted = storage('muted') === 'yes',
    unlocked = false,
    current = ''
  function score(index: number) {
    const file = soundtrack[Math.max(0, Math.floor(index / 2)) % soundtrack.length]
    const local = localFiles.includes(file)
    const url = local ? `./local-art/${file}` : index >= 4 ? rushUrl : musicUrl
    const title = local ? file.slice(2, -4) : index >= 4 ? 'Hyperfun' : 'Lively Lumpsucker'
    el('music').setAttribute('aria-pressed', String(!muted))
    el('music').title = `${muted ? 'Unmute' : 'Mute'} ${title}`
    el('track').textContent = unlocked && !muted ? title : ''
    if (muted || document.hidden) {
      music.pause()
      return
    }
    if (!unlocked) return
    if (current !== url) {
      current = url
      music.src = url
    }
    if (music.paused)
      music.play().catch(() => {
        if (music.error) el('track').textContent = 'Audio unavailable'
      })
  }
  let district = 0
  function unlock(e: Event) {
    if (e.target instanceof Element && e.target.closest('#music')) return
    if (!unlocked || (music.paused && !muted)) {
      unlocked = true
      score(district)
    }
  }
  window.addEventListener('click', unlock)
  window.addEventListener('keydown', unlock)
  document.onvisibilitychange = () => score(district)
  el('music').onclick = () => {
    unlocked = true
    muted = !muted
    storage('muted', muted ? 'yes' : 'no')
    score(district)
  }
  score(0)
  el('help').onclick = () =>
    modal(
      `<h2>How to play</h2><p>Connect every amber <b>IN</b> tunnel to a mint <b>OUT</b>. Follow the arrows at each tunnel mouth.</p><p>Pick a road and tap a dotted plot. Tap the same piece again to rotate. Only yellow-edged roads can be changed. Erase to recover a piece.</p><p>Cars queue at gaps, never crash. Build while they wait or pause to plan. Crossings go straight through. Deliver every car to win.</p><small>1–3 roads · R rotate · E erase · Z undo · Space run/pause</small><a href="./NOTICE.txt" target="_blank" rel="noopener">Credits &amp; copyright ↗</a>`
    )
  function play(level: Level, index: number, back?: () => void) {
    cancelAnimationFrame(frame)
    dialog.close()
    main.classList.remove('editing')
    district = index
    score(index)
    const game = new Traffic(level)
    let running = false,
      speed = 1,
      t = 1,
      started = false,
      tool = tools[game.stock.findIndex((n) => n > 0)]?.[0] ?? '.',
      last = performance.now(),
      message = ''
    const hint = back
      ? 'Test your route. Return to the editor to keep building.'
      : (hints[index] ?? 'Connect the tunnels, then start traffic.')
    el('panel').innerHTML =
      `<div class="title"><button id="levels">${icon('levels')}<span><small id="district"></small><strong id="name"></strong></span></button><div class="count"><small>DELIVERED</small><strong id="score"></strong></div></div>
 <footer><div id="status" role="status"></div><div class="dock"><div class="toolset">${['Straight', 'Bend', 'Crossing'].map((name, i) => `<button class="tool" id="road${i}" aria-label="${name}" title="${name} (${i + 1})"></button>`).join('')}${button('rotate', 'Rotate (R)')}${button('erase', 'Erase (E)')}</div><div class="controls">${button('undo', 'Undo (Z)')}${button('reset', 'Restart')}<button id="go"></button><button id="speed" title="Traffic speed">1×</button></div></div></footer>`
    el('district').textContent = back
      ? '‹ BACK TO EDITOR'
      : `DISTRICT ${number(index)} / ${number(levels.length - 1)}`
    el('name').textContent = level.name
    function districts() {
      modal(
        `<h2>Districts</h2><div class="districts">${levels.map((_, i) => `<button data-level="${i}"><b>${number(i)}</b><span></span>${done.has(ids[i]) ? '✓' : ''}</button>`).join('')}</div>${import.meta.env.DEV ? '<a href="?editor">Open world editor →</a>' : ''}`
      )
      document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((node, i) => {
        node.querySelector('span')!.textContent = levels[i].name
        node.onclick = () => {
          storage('last', ids[i])
          play(levels[i], i)
        }
      })
    }
    el('levels').onclick = () => {
      if (back) {
        cancelAnimationFrame(frame)
        back()
      } else districts()
    }
    function update() {
      el('score').textContent = `${game.delivered} / ${game.total}`
      const status = el('status')
      status.classList.toggle('warn', !!message || !!game.jammed)
      status.textContent =
        message ||
        (game.jammed
          ? `${game.jammed} waiting · Fix the gap ahead of the queue.`
          : !started
            ? hint
            : running
              ? 'Traffic moving · You can still edit empty roads.'
              : 'Paused · Adjust the route or resume traffic.')
      el('go').innerHTML =
        icon(running ? 'pause' : 'play') + (running ? 'Pause' : started ? 'Resume' : 'Start')
      tools.forEach((group, i) => {
        const node = el('road' + i),
          active = group.includes(tool)
        node.innerHTML = road(active ? tool : group[0]) + `<b>${game.stock[i]}</b>`
        node.setAttribute('aria-pressed', String(active))
        node.classList.toggle('empty', !game.stock[i] && !active)
      })
      el('erase').setAttribute('aria-pressed', String(tool === '.'))
      ;(el('undo') as HTMLButtonElement).disabled = !game.history.length
    }
    function choose(tile: string) {
      tool = tile
      message = ''
      update()
    }
    tools.forEach(
      (group, i) =>
        (el('road' + i).onclick = () => choose(group.includes(tool) ? rotate(tool) : group[0]))
    )
    el('erase').onclick = () => choose('.')
    el('rotate').onclick = () => choose(rotate(tool))
    function change(i: number, ok: boolean) {
      message = ok
        ? ''
        : !game.editable(i)
          ? 'Fixed or occupied plot · Try a free plot.'
          : 'No pieces left · Erase a road to reuse it.'
      if (ok) {
        view.setLot(i, game.board[i], false)
        view.draw()
      }
      update()
    }
    select = (i, erase) => {
      const before = game.board[i],
        group = tools.find((g) => g.includes(tool))
      const tile = erase ? '.' : group?.includes(before) ? rotate(before) : tool
      if (before === '.' && tile === '.') return
      change(i, game.place(i, tile))
    }
    el('undo').onclick = () => {
      const entry = game.history.at(-1)
      if (entry) change(entry.i, game.undo())
    }
    el('reset').onclick = () => play(level, index, back)
    el('speed').onclick = () => {
      speed = speed === 1 ? 2 : speed === 2 ? 4 : 1
      el('speed').textContent = speed + '×'
    }
    el('go').onclick = () => {
      running = !running
      started = true
      message = ''
      update()
    }
    window.onkeydown = (e) => {
      if (dialog.open || e.altKey || e.metaKey || e.ctrlKey) return
      const key: Record<string, string> = {
        ' ': 'go',
        r: 'rotate',
        z: 'undo',
        e: 'erase',
        '1': 'road0',
        '2': 'road1',
        '3': 'road2'
      }
      const id = key[e.key.toLowerCase()]
      if (id) {
        e.preventDefault()
        el(id).click()
      }
    }
    function win() {
      const next = index + 1
      if (!back) {
        done.add(ids[index])
        storage('win:' + ids[index], 'done')
      }
      modal(
        `<div class="win">✓</div><h2>${!back && done.size === levels.length ? 'City complete!' : 'Route complete!'}</h2><p>All ${game.total} cars delivered.</p><button id="next">${back ? 'Return to editor' : next < levels.length ? 'Next district →' : 'All districts'}</button><button id="replay">Play again</button>`,
        false
      )
      el('next').onclick = () => {
        dialog.close()
        if (back) back()
        else if (next < levels.length) {
          storage('last', ids[next])
          play(levels[next], next)
        } else districts()
      }
      el('replay').onclick = () => play(level, index, back)
    }
    function loop(now: number) {
      const dt = Math.min(0.15, (now - last) / 1000)
      last = now
      if (!dialog.open && !document.hidden && (running || t < 1)) {
        if (t >= 1) {
          game.step()
          t = 0
          message = ''
          update()
        }
        t = Math.min(1, t + (dt * speed) / 0.74)
        view.animate(game, t)
        if (t === 1) game.settle()
        if (t === 1 && game.won) {
          win()
          return
        }
      }
      frame = requestAnimationFrame(loop)
    }
    view.build(game.board, game.width)
    view.animate(game, 1)
    update()
    frame = requestAnimationFrame(loop)
  }
  if (import.meta.env.DEV && location.search.includes('editor')) {
    const { editor } = await import('./editor')
    editor(
      el('panel'),
      view,
      levels,
      (fn) => {
        select = fn
      },
      (level, back) => play(level, -1, back)
    )
    return
  }
  const index = Math.max(0, ids.indexOf(storage('last') ?? ''))
  play(levels[index], index)
}
start().catch((error) => {
  main.textContent = `Could not open Nanopolis. Check WebGL 2 and the level files. ${error.message}`
  console.error(error)
})
