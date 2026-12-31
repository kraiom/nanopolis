import io
import json
import struct
from pathlib import Path
from PIL import Image

root = Path('local-art')
with (root / 'city.glb').open('rb') as source:
    source.seek(12)
    length, kind = struct.unpack('<I4s', source.read(8))
    scene = json.loads(source.read(length))
    source.read(8)
    data = source.read()


def view(i):
    block = scene['bufferViews'][i]
    start = block.get('byteOffset', 0)
    return data[start:start + block['byteLength']]


def values(i, fmt):
    return list(struct.iter_unpack(fmt, view(scene['accessors'][i]['bufferView'])))


palette = Image.open(io.BytesIO(view(scene['images'][0]['bufferView']))).convert('RGB')


def color(material, uv):
    if 'baseColorTexture' not in material:
        return material['baseColorFactor'][:3]
    point = tuple(int((v % 1) * size) for v, size in zip(uv, palette.size))
    return tuple((v / 255 / 12.92 if v <= 10 else ((v / 255 + .055) / 1.055) ** 2.4)
                 for v in palette.getpixel(point))


with (root / 'lots.bin').open('wb') as out:
    for index in scene['scenes'][0]['nodes']:
        parts = scene['nodes'][index]['children']
        out.write(struct.pack('<I', len(parts)))
        for part in parts:
            node = scene['nodes'][part]
            vertices = bytearray()
            for primitive in scene['meshes'][node['mesh']]['primitives']:
                attrs = primitive['attributes']
                positions = values(attrs['POSITION'], '<3f')
                normals = values(attrs['NORMAL'], '<3f')
                uv = values(attrs['TEXCOORD_0'], '<2f')
                material = scene['materials'][primitive['material']]['pbrMetallicRoughness']
                colors = [color(material, point) for point in uv]
                for (i,) in values(primitive['indices'], '<H'):
                    vertices.extend(struct.pack('<9f', *positions[i], *normals[i], *colors[i]))
            out.write(struct.pack('<3fI', *node.get('translation', (0, 0, 0)), len(vertices) // 36))
            out.write(vertices)
