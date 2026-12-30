import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { Traffic, validate, rotate, neighbor, type Level } from '../src/game'
const file = (name: string) => JSON.parse(readFileSync(`public/levels/${name}.json`, 'utf8'))
const solutions: Record<string, string[]> = {
  'first-light': ['.....', '.---.'],
  dogleg: ['.-3..', '..|..', '..1-.'],
  market: ['..2-3', '.-4.|', '....|', '....1'],
  crossroads: ['..|..', '.-+-.', '..|..'],
  switchback: ['.---3.', '....|.', '.2--4.', '.|....', '.1---.'],
  'rush-hour': ['..|....', '.-+--3.', '..|..|.', '.2+--4.', '.||....']
}
for (const id of file('manifest'))
  it(`delivers every car in ${id}`, () => {
    const level: Level = file(id),
      game = new Traffic(level)
    const solution = solutions[id]
    const start = id === 'market' ? 0 : 1
    solution.forEach((row, y) =>
      [...row].forEach((tile, x) => {
        if (tile === '.') return
        const i = (y + start) * game.width + x
        if (game.board[i] !== tile)
          expect(game.place(i, tile), `${id}: ${x},${y + start}`).toBe(true)
      })
    )
    for (let i = 0; i < 100 && !game.won; i++) {
      game.step()
      expect(new Set(game.cars.map((c) => c.at)).size).toBe(game.cars.length)
    }
    expect(game.delivered).toBe(game.total)
  })
it('queues without overlap, blocks edits under cars and resumes after repairs', () => {
  const game = new Traffic(file('first-light'))
  game.place(11, '-')
  for (let i = 0; i < 12; i++) game.step()
  expect(game.jammed).toBe(3)
  expect(game.delivered).toBe(0)
  expect(game.place(11, '.')).toBe(false)
  game.place(13, '-')
  for (let i = 0; i < 15; i++) game.step()
  expect(game.won).toBe(true)
})
it('enforces stock, fixed roads, rotation and undo', () => {
  const game = new Traffic(file('first-light'))
  expect(game.place(12, '.')).toBe(false)
  game.place(11, '-')
  game.place(13, '-')
  expect(game.place(6, '-')).toBe(false)
  expect(game.place(11, rotate('-'))).toBe(true)
  expect(game.undo()).toBe(true)
  expect(game.board[11]).toBe('-')
  game.place(11, '.')
  expect(game.stock[0]).toBe(1)
  game.undo()
  expect(game.stock[0]).toBe(0)
})
it('checks rectangular boundaries, malformed levels, and tunnel directions', () => {
  const level = { ...file('first-light'), rows: ['....', 'E..w', '....'] }
  expect(validate(level)).toEqual(level)
  expect(neighbor(3, 1, 4)).toBe(-1)
  expect(neighbor(4, 3, 4)).toBe(-1)
  for (const rows of [
    ['...', '...', '...'],
    ['...', 'E.e', '...'],
    ['...', 'E?w', '...'],
    ['...', 'E.w', '....']
  ])
    expect(() => validate({ ...level, rows })).toThrow()
})
