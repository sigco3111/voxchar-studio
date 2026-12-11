#!/usr/bin/env python3
"""5차 확장: LowPoly Medieval Weapons(OBJ, CC0)과 Modular Character Outfits - Fantasy
Standard(glTF, CC0)에서 파츠를 복셀화해 추가한다. 기존 ID·메시는 건드리지 않는다.

사용:
  python3 tools/extend-voxel-modules-2.py --weapons-obj <OBJ dir> --outfits-gltf <Modular Parts dir>

두 소스 모두 매끄러운 저폴리 메시이므로 표면을 복셀 격자로 변환(복셀화)한 뒤
기존 vox 파츠와 같은 'rgb' 메시로 저장한다. 색은 OBJ는 MTL의 Kd,
glTF는 BaseColor 텍스처에서 가져온다.
"""
import argparse
import base64
import json
from pathlib import Path
import struct

import numpy as np
import trimesh
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MARKER = 'export default '
SOURCES = {
    'mw': ('Quaternius · LowPoly Medieval Weapons', 'CC0-1.0'),
    'qo': ('Quaternius · Modular Character Outfits - Fantasy (Standard)', 'CC0-1.0'),
}

FACES = [((1,0,0),[(1,0,0),(1,1,0),(1,1,1),(1,0,1)]),((-1,0,0),[(0,0,1),(0,1,1),(0,1,0),(0,0,0)]),
         ((0,1,0),[(0,1,1),(1,1,1),(1,1,0),(0,1,0)]),((0,-1,0),[(0,0,0),(1,0,0),(1,0,1),(0,0,1)]),
         ((0,0,1),[(1,0,1),(1,1,1),(0,1,1),(0,0,1)]),((0,0,-1),[(0,0,0),(0,1,0),(1,1,0),(1,0,0)])]

def encode(rows, fmt):
    return base64.b64encode(b''.join(struct.pack('<' + fmt, *row) for row in rows)).decode()

def bounds(positions):
    return [(min(axis), max(axis)) for axis in zip(*positions)]

def fit(positions, size, center, uniform=False):
    bounds3 = bounds(positions)
    scale = [s/(hi-lo) if hi > lo else 1 for s, (lo, hi) in zip(size, bounds3)]
    if uniform:
        scale = [min(scale)] * 3
    return [tuple((v-(lo+hi)*.5)*f+c for v, (lo, hi), f, c in zip(row, bounds3, scale, center)) for row in positions]

def weapon(p, span, anchor):
    (x0,x1),(y0,y1),(z0,z1) = bounds(p)
    s = span/max(x1-x0,y1-y0,z1-z0)
    return [(-x*s,-(y-y0-(y1-y0)*anchor)*s,(z-(z0+z1)*.5)*s) for x,y,z in p]

def shield(p):
    # The visible face (+Z in the source) faces out (-X) on the left forearm.
    return fit([(-z,y,x) for x,y,z in p], (.08,.37,.34), (0,0,0), uniform=False)

# ---------------------------------------------------------------- source loads

def load_obj(path):
    """OBJ + MTL → trimesh + per-face sRGB colors from Kd."""
    mtl_path = path.with_suffix('.mtl')
    colors = {}
    cur = None
    for line in open(mtl_path):
        f = line.split()
        if not f: continue
        if f[0] == 'newmtl': cur = f[1]
        elif f[0] == 'Kd' and cur: colors[cur] = tuple(int(round(min(1,max(0,float(v)))*255)) for v in f[1:4])
    verts, faces, fcol = [], [], []
    mat = None
    for line in open(path):
        f = line.split()
        if not f: continue
        if f[0] == 'v':
            verts.append(tuple(map(float, f[1:4])))
        elif f[0] == 'usemtl':
            mat = f[1]
        elif f[0] == 'f':
            idx = [int(t.split('/')[0]) - 1 for t in f[1:]]
            for k in range(1, len(idx)-1):
                faces.append((idx[0], idx[k], idx[k+1]))
                fcol.append(colors.get(mat, (180,180,180)))
    mesh = trimesh.Trimesh(vertices=np.array(verts), faces=np.array(faces), process=False)
    return mesh, np.array(fcol)

def load_gltf(path):
    """Single-mesh glTF (external .bin + BaseColor png) → trimesh + uv + texture image."""
    j = json.loads(Path(path).read_text())
    folder = Path(path).parent
    bufs = [(folder/b['uri']).read_bytes() for b in j['buffers']]
    def access(idx):
        a = j['accessors'][idx]; v = j['bufferViews'][a['bufferView']]; b = bufs[v.get('buffer',0)]
        start = v.get('byteOffset',0) + a.get('byteOffset',0)
        st = struct.Struct('<' + {5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']] * {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']])
        return [st.unpack_from(b, start + k*v.get('byteStride',st.size)) for k in range(a['count'])]
    poss, uvs, idxs, base = [], [], [], 0
    img = None
    for meshdef in j['meshes']:
        for prim in meshdef['primitives']:
            pos = np.array(access(prim['attributes']['POSITION']))
            uv = np.array(access(prim['attributes']['TEXCOORD_0']))
            idx = np.array([i for i, in access(prim['indices'])], dtype=np.int64).reshape(-1,3)
            poss.append(pos); uvs.append(uv); idxs.append(idx + base); base += len(pos)
            if img is None:
                mat = j['materials'][prim['material']]
                tex = j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]
                img = Image.open(folder/j['images'][tex['source']]['uri']).convert('RGB')
    mesh = trimesh.Trimesh(vertices=np.vstack(poss), faces=np.vstack(idxs), process=False)
    return mesh, np.vstack(uvs), img

# ---------------------------------------------------------------- voxelization

def voxelize(mesh, target_voxels):
    """Surface voxels of the mesh; returns {(i,j,k)}, origin, pitch."""
    pitch = float(max(mesh.extents)) / target_voxels
    vox = mesh.voxelized(pitch)
    cells = {tuple(map(int, row)) for row in vox.sparse_indices}
    return cells, np.array(vox.translation), pitch

def color_faces_obj(mesh, fcolors, centers):
    _, _, tri = mesh.nearest.on_surface(np.array(centers))
    return [tuple(int(c) for c in fcolors[t]) for t in tri]

def color_faces_uv(mesh, uv, img, centers):
    pts, _, tri = mesh.nearest.on_surface(np.array(centers))
    tri_uv = uv[mesh.faces[tri]]                       # (n,3,2)
    tri_p = mesh.triangles[tri]                        # (n,3,3)
    bary = trimesh.triangles.points_to_barycentric(tri_p, np.array(pts))
    uvq = (tri_uv * bary[:,:,None]).sum(axis=1)
    w, h = img.size
    px = img.load()
    out = []
    for u, v in uvq:
        x = min(w-1, max(0, int(u % 1.0 * w)))
        y = min(h-1, max(0, int((1.0 - v) % 1.0 * h)))
        out.append(px[x, y])
    return out

def vox_mesh(cells, origin, pitch, color_of, transform):
    """Emit outer faces only, one 'rgb' mesh, then apply the fit transform."""
    centers = {c: origin + (np.array(c) + .5) * pitch for c in cells}
    cols = color_of(list(centers.values()))
    colmap = dict(zip(centers.keys(), [tuple(map(int, c)) for c in cols]))
    verts, rgb, ix = [], [], []
    for c in cells:
        o = origin + np.array(c) * pitch
        col = colmap[c]
        for (nx,ny,nz), quad in FACES:
            if (c[0]+nx, c[1]+ny, c[2]+nz) in cells: continue
            i = len(verts)
            for dx,dy,dz in quad:
                v = o + np.array([dx,dy,dz]) * pitch
                verts.append((float(v[0]), float(v[1]), float(v[2])))
            rgb.extend([col]*4)
            ix.extend((i, i+1, i+2, i, i+2, i+3))
    verts = transform(verts)
    return ['rgb', encode((tuple(round(q*10000) for q in v) for v in verts), 'hhh'),
            encode(rgb, 'BBB'), encode(((i,) for i in ix), 'H')]

# ---------------------------------------------------------------- part builders

def build_weapons(add, objdir):
    objdir = Path(objdir)
    jobs = [
      # name, id suffix, label, target voxels, span, anchor
      ('Sword',          'Sword',        '기사 롱소드',        26, .72, .10),
      ('Sword_2',        'Sword2',       '기사 브로드소드',    26, .72, .10),
      ('Sword_Big',      'SwordBig',     '기사 대검',          26, .78, .08),
      ('Sword_Golden',   'SwordGolden',  '황금 의식검',        26, .74, .09),
      ('Claymore',       'Claymore',     '클레이모어',         26, .80, .08),
      ('Dagger',         'Dagger',       '중세 단검',          18, .40, .22),
      ('Dagger_2',       'Dagger2',      '룬 새긴 단검',       18, .42, .22),
      ('Axe',            'Axe',          '중세 전투도끼',      24, .62, .10),
      ('Axe_Double',     'AxeDouble',    '중세 양날도끼',      24, .66, .12),
      ('Hammer_Double',  'HammerDouble', '중세 대형 전투망치', 24, .64, .10),
      ('Scythe',         'Scythe',       '중세 전투낫',        26, .70, .10),
      ('Spear',          'Spear',        '중세 투창',          28, .90, .18),
    ]
    for name, suffix, label, tvox, span, anchor in jobs:
        mesh, fcol = load_obj(objdir/(name + '.obj'))
        cells, origin, pitch = voxelize(mesh, tvox)
        m = vox_mesh(cells, origin, pitch,
                     lambda pts, mesh=mesh, fcol=fcol: color_faces_obj(mesh, fcol, pts),
                     lambda p, span=span, anchor=anchor: weapon(p, span, anchor))
        add('mw', suffix, 'weapon', label, f'OBJ/{name}.obj + {name}.mtl',
            'OBJ 표면을 복셀화, MTL 색 유지, 손잡이 피벗·크기 조정', [m])
    for name, suffix, label in [
      ('Shield_Heater',        'ShieldHeater', '중세 히터 방패'),
      ('Shield_Round',         'ShieldRound',  '중세 원형 방패'),
      ('Shield_Celtic_Golden', 'ShieldCeltic', '켈트 황금 방패'),
    ]:
        mesh, fcol = load_obj(objdir/(name + '.obj'))
        cells, origin, pitch = voxelize(mesh, 18)
        m = vox_mesh(cells, origin, pitch,
                     lambda pts, mesh=mesh, fcol=fcol: color_faces_obj(mesh, fcol, pts),
                     shield)
        add('mw', suffix, 'shield', label, f'OBJ/{name}.obj + {name}.mtl',
            'OBJ 표면을 복셀화, MTL 색 유지, 왼팔 방패 피벗·크기 조정', [m])

def mirror_x(cells, origin, pitch):
    """Mirror occupied cells across x=0 (world) and return the union."""
    out = set(cells)
    for c in cells:
        center = origin + (np.array(c)+.5)*pitch
        mirrored = np.floor((np.array([-center[0], center[1], center[2]]) - origin)/pitch)
        out.add(tuple(int(v) for v in mirrored))
    return out

def build_outfits(add, gltfdir):
    gltfdir = Path(gltfdir)
    def load(name):
        return load_gltf(gltfdir/(name + '.gltf'))
    # Hoods: head-socket accessories (worn over the existing head).
    for name, suffix, label, dims, center in [
      ('Male_Ranger_Head_Hood',   'RangerHoodM', '레인저 두건 (남성형)', (.62,.50,.60), (0,.20,-.02)),
      ('Female_Ranger_Head_Hood', 'RangerHoodF', '레인저 두건 (여성형)', (.62,.48,.60), (0,.20,-.02)),
    ]:
        mesh, uv, img = load(name)
        cells, origin, pitch = voxelize(mesh, 18)
        m = vox_mesh(cells, origin, pitch,
                     lambda pts, mesh=mesh, uv=uv, img=img: color_faces_uv(mesh, uv, img, pts),
                     lambda p, d=dims, c=center: fit(p, d, c, uniform=False))
        add('qo', suffix, 'extra', label, f'glTF Modular Parts/{name}.gltf',
            '스킨 메시를 복셀화, BaseColor 텍스처 샘플링, 머리 소켓에 맞게 크기·위치 조정', [m], 'head')
    # Pauldrons: source has one shoulder (+X); mirror for a pair, chest socket.
    for name, suffix, label in [
      ('Male_Ranger_Acc_Pauldron',   'PauldronM', '레인저 견갑 (남성형)'),
      ('Female_Ranger_Acc_Pauldrons','PauldronF', '레인저 견갑 (여성형)'),
    ]:
        mesh, uv, img = load(name)
        cells, origin, pitch = voxelize(mesh, 14)
        cells = mirror_x(cells, origin, pitch)
        m = vox_mesh(cells, origin, pitch,
                     lambda pts, mesh=mesh, uv=uv, img=img: color_faces_uv(mesh, uv, img, pts),
                     lambda p: fit(p, (.62,.17,.36), (.09,.105,-.202), uniform=False))
        add('qo', suffix, 'extra', label, f'glTF Modular Parts/{name}.gltf',
            '한쪽 견갑을 좌우 반전해 한 쌍으로 복셀화, BaseColor 텍스처 샘플링, 가슴 소켓 기준 어깨 위치로 조정', [m], 'chest')
    # Torsos: peasant / ranger bodies as torso replacements.
    for name, suffix, label in [
      ('Male_Peasant_Body',   'PeasantTorsoM', '농민 튜닉 몸통 (남성형)'),
      ('Female_Peasant_Body', 'PeasantTorsoF', '농민 드레스 몸통 (여성형)'),
      ('Male_Ranger_Body',    'RangerTorsoM',  '레인저 경갑 몸통 (남성형)'),
      ('Female_Ranger_Body',  'RangerTorsoF',  '레인저 경갑 몸통 (여성형)'),
    ]:
        mesh, uv, img = load(name)
        cells, origin, pitch = voxelize(mesh, 22)
        m = vox_mesh(cells, origin, pitch,
                     lambda pts, mesh=mesh, uv=uv, img=img: color_faces_uv(mesh, uv, img, pts),
                     lambda p: fit(p, (.44,.50,.30), (0,.245,0), uniform=False))
        add('qo', suffix, 'torso', label, f'glTF Modular Parts/{name}.gltf',
            '스킨 메시를 복셀화, BaseColor 텍스처 샘플링, 몸통 관절 규격으로 크기·피벗 조정', [m])

def compiled(stem):
    p = ROOT / 'lib' / (stem + '.js')
    header, text = p.read_text().split(MARKER, 1)
    return p, header, json.loads(text.strip().removesuffix(';'))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--weapons-obj', required=True, type=Path)
    parser.add_argument('--outfits-gltf', required=True, type=Path)
    args = parser.parse_args()
    idx_path, idx_header, index = compiled('voxel-module-index')
    data_path, data_header, data = compiled('voxel-module-data')
    known = {v[0] for v in SOURCES.values()}
    for key, val in list(index.items()):
        if val['source'] in known:
            del index[key]; del data['meshes'][key]
    def add(source, key, slot, label, original, note, meshes, socket=None):
        sid = source + key
        assert sid not in index and len(meshes) == 1, sid
        title, license_ = SOURCES[source]
        index[sid] = {'slot': slot, 'label': label, 'source': title, 'original': original,
                      'note': note, 'license': license_}
        if socket: index[sid]['socket'] = socket
        data['meshes'][sid] = meshes
    build_weapons(add, args.weapons_obj)
    build_outfits(add, args.outfits_gltf)
    keys = {m[0] for group in data['meshes'].values() for m in group}
    data['textures'] = {k: v for k, v in data['textures'].items() if k in keys}
    assert index.keys() == data['meshes'].keys()
    for path, header, payload in [(idx_path, idx_header, index), (data_path, data_header, data)]:
        path.write_text(header + MARKER + json.dumps(payload, ensure_ascii=False, separators=(',',':')) + ';\n')
    print(len(index), {n: sum(v['source'] == n for v in index.values()) for n in sorted(known)})

if __name__ == '__main__':
    main()
