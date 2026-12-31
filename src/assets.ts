import type { Object3D } from 'three'
import musicUrl from './audio/music/Lively_Lumpsucker.mp3'
import rushUrl from './audio/music/Hyperfun.mp3'

declare const __LOCAL_FILES__: string[]
const localFiles = __LOCAL_FILES__

export async function populate(models: Map<string, Object3D>) {
  if (!localFiles.includes('city.glb')) return
  const url = './local-art/city.glb'
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const pack = await new GLTFLoader().loadAsync(url)
  for (const model of pack.scene.children) models.set(model.name, model)
}
export function districtTrack(index: number) {
  const soundtrack = ['2-Lazy Tides.mp3', '5-Coastal Daydreams.mp3', '1-Sunlit Shores.mp3']
  const file = soundtrack[Math.max(0, Math.floor(index / 2)) % soundtrack.length]
  const local = localFiles.includes(file)
  const url = local ? `./local-art/${file}` : index >= 4 ? rushUrl : musicUrl
  const title = local ? file.slice(2, -4) : index >= 4 ? 'Hyperfun' : 'Lively Lumpsucker'
  return { title, source: () => url }
}
