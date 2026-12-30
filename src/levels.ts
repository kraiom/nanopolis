import { validate, type Level } from './game'
async function read(path: string) {
  const response = await fetch(`./levels/${path}.json`)
  if (!response.ok) throw Error(`Failed to load ${path}`)
  return response.json()
}
export async function campaign() {
  const ids: string[] = await read('manifest')
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => typeof id !== 'string' || !/^[-a-z0-9]+$/.test(id))
  )
    throw Error('Invalid district manifest')
  const levels: Level[] = await Promise.all(ids.map(async (id) => validate(await read(id))))
  return { ids, levels }
}
