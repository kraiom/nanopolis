import json
import re
import struct
import sys
from pathlib import Path
from zipfile import ZipFile

folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / 'Downloads/nanopolis_assets'
archive = ZipFile(next(folder.glob('POLY_Houses*.zip')))
files = archive.namelist()
pack = dict(asset={'version': '2.0'}, scene=0, scenes=[{'nodes': []}], nodes=[],
            meshes=[], accessors=[], bufferViews=[], materials=[], textures=[{'source': 0}])
binary = bytearray()


def append(data):
    binary.extend(data)
    binary.extend(bytes(-len(binary) % 4))


def mesh(path):
    model = json.loads(archive.read(path))
    for primitive in model['meshes'][0]['primitives']:
        primitive['indices'] += len(pack['accessors'])
        for key in primitive['attributes']:
            primitive['attributes'][key] += len(pack['accessors'])
        primitive['material'] += len(pack['materials'])
    for material in model['materials']:
        pbr = material['pbrMetallicRoughness']
        if 'baseColorTexture' in pbr:
            pbr['baseColorFactor'] = [1, 1, 1, 1]
        pbr['roughnessFactor'] = 0.85
    for accessor in model['accessors']:
        accessor['bufferView'] += len(pack['bufferViews'])
    for view in model['bufferViews']:
        view['byteOffset'] = view.get('byteOffset', 0) + len(binary)
    for key in ['meshes', 'accessors', 'bufferViews', 'materials']:
        pack[key].extend(model[key])
    append(archive.read(path[:-5] + '.bin'))
    return len(pack['meshes']) - 1


names = [f'car_0{i}' for i in range(1, 6)] + ['house_01_A', 'bistro_01_A', 'Tree_01_A']
for name in names:
    scene = archive.read(next(f for f in files if f.endswith(f'/SM_{name}.tscn'))).decode()
    root = {'name': name, 'children': []}
    pack['scenes'][0]['nodes'].append(len(pack['nodes']))
    pack['nodes'].append(root)
    for path, ref in re.findall(r'path="res://([^"]+\.gltf)" id="([^"]+)"', scene):
        part = {'mesh': mesh('POLY_Houses/' + path)}
        transform = re.search(r'instance=ExtResource\("' + ref + r'"\)\]\s+transform = Transform3D\((.*?)\)', scene)
        if transform:
            values = list(map(float, transform[1].split(',')))
            if values[:9] != [1, 0, 0, 0, 1, 0, 0, 0, 1]:
                raise ValueError('Unexpected wheel rotation')
            part.update(name='wheel', translation=values[9:])
        root['children'].append(len(pack['nodes']))
        pack['nodes'].append(part)

texture = archive.read(next(f for f in files if f.endswith('/Polygon_Texture.png')))
pack['images'] = [{'bufferView': len(pack['bufferViews']), 'mimeType': 'image/png'}]
pack['bufferViews'].append(dict(buffer=0, byteOffset=len(binary), byteLength=len(texture)))
append(texture)
pack['buffers'] = [{'byteLength': len(binary)}]
header = json.dumps(pack, separators=(',', ':')).encode()
header += b' ' * (-len(header) % 4)
output = Path('local-art/city.glb')
output.parent.mkdir(exist_ok=True)
output.write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(header) + len(binary), len(header), b'JSON') +
                   header + struct.pack('<I4s', len(binary), b'BIN\0') + binary)
print(output, output.stat().st_size, 'bytes')
