import * as T from 'three'
import lots from '../local-art/lots.bin'
import morning from '../local-art/2-Lazy Tides.mp3'
import midday from '../local-art/5-Coastal Daydreams.mp3'
import rush from '../local-art/1-Sunlit Shores.mp3'

export function populate(models) {
  const names = [
    'car_01',
    'car_02',
    'car_03',
    'car_04',
    'car_05',
    'house_01_A',
    'bistro_01_A',
    'Tree_01_A'
  ]
  const data = new DataView(lots.buffer, lots.byteOffset, lots.byteLength)
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    side: T.DoubleSide
  })
  let offset = 0
  function count() {
    const value = data.getUint32(offset, true)
    offset += 4
    return value
  }
  for (const name of names) {
    const group = new T.Group()
    const parts = count()
    for (let part = 0; part < parts; part++) {
      const geometry = new T.BufferGeometry()
      const mesh = new T.Mesh(geometry, material)
      if (part) mesh.name = 'wheel'
      mesh.position.fromArray(new Float32Array(lots.buffer, lots.byteOffset + offset, 3))
      offset += 12
      const length = count() * 9
      const vertices = new T.InterleavedBuffer(
        new Float32Array(lots.buffer, lots.byteOffset + offset, length),
        9
      )
      offset += length * 4
      for (const [i, attribute] of ['position', 'normal', 'color'].entries()) {
        geometry.setAttribute(attribute, new T.InterleavedBufferAttribute(vertices, 3, i * 3))
      }
      group.add(mesh)
    }
    models.set(name, group)
  }
  if (offset !== lots.byteLength) throw Error('Invalid Nanopolis geometry')
}

export function districtTrack(index) {
  const [title, recording] = [
    ['Lazy Tides', morning],
    ['Coastal Daydreams', midday],
    ['Sunlit Shores', rush]
  ][Math.floor(index / 2) % 3]
  return { title, source: () => URL.createObjectURL(new Blob([recording], { type: 'audio/mpeg' })) }
}
