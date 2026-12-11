#!/usr/bin/env python3
"""Append vetted parts to the generated Voxchar catalog without remapping old IDs."""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
import struct
from xml.etree import ElementTree as ET
from zipfile import ZipFile
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MARKER = 'export default '
SOURCES = {
    'os': ('rubengc · Voxel Skeleton Pack', 'CC0-1.0'),
    'jm': ('John B. Marine · Voxel Character Starter Pack', 'CC-BY-3.0'),
    'zl': ('ZaddyFi · Voxel Weapons & Loot (Free v1.1.0)', 'CC0-1.0'),
    'zm': ('ZaddyFi · Voxel Monsters & Bosses (Free v1.1.0)', 'CC0-1.0'),
}

def compiled(stem):
    p = ROOT / 'lib' / (stem + '.js')
    header, text = p.read_text().split(MARKER, 1)
    return p, header, json.loads(text.strip().removesuffix(';'))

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

BODY_FIT = {
    'head': ((.47,.40,.40),(0,.185,0)), 'torso': ((.43,.49,.29),(0,.245,0)),
    'arms': ((.15,.44,.165),(0,-.22,0)), 'legs': ((.17,.50,.22),(0,-.253,.013)),
}

def body(slot):
    return lambda p: fit(p, *BODY_FIT[slot])

def shield(p):
    # The visible face (+Z in the source) faces out (-X) on the left forearm.
    return fit([(-z,y,x) for x,y,z in p], (.08,.37,.34), (0,0,0), uniform=False)

def weapon(p, span=.57, anchor=.1, flip=True):
    (x0,x1),(y0,y1),(z0,z1) = bounds(p)
    s = span/max(x1-x0,y1-y0,z1-z0)
    if flip:
        return [(-x*s,-(y-y0-(y1-y0)*anchor)*s,(z-(z0+z1)*.5)*s) for x,y,z in p]
    return [((x-(x0+x1)*.5)*s,(y-(y0+y1)*.5)*s,(z-(z0+z1)*.5)*s) for x,y,z in p]

def uv_mesh(color_key, p, uv, ix, transform):
    p = transform(p)
    return [color_key, encode((tuple(round(v*10000) for v in q) for q in p),'hhh'),
            encode((tuple(round(max(0,min(1,v))*65535) for v in q) for q in uv),'HH'), encode(((v,) for v in ix),'H')]

def texture(data, image_bytes, mirror=False):
    img = Image.open(io.BytesIO(image_bytes)).convert('RGBA')
    if mirror:
        img = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    px = img.tobytes()
    key = hashlib.sha256(struct.pack('<II',img.width,img.height)+px).hexdigest()[:12]
    data['textures'][key] = [img.width,img.height,base64.b64encode(px).decode()]
    return key

def dae_mesh(data, archive, filename, name, transform, orient=lambda x,y,z:(-x,z,y)):
    root = ET.fromstring(archive.read(filename))
    assert root.find('.//{*}up_axis').text == 'Z_UP'
    node = next(x for x in root.findall('.//{*}visual_scene/{*}node') if x.get('name') == name)
    gid = node.find('{*}instance_geometry').get('url')[1:]
    shape = next(x.find('{*}mesh') for x in root.findall('.//{*}geometry') if x.get('id') == gid)
    poly = shape.find('{*}polylist')
    assert set(poly.find('{*}vcount').text.split()) == {'3'}
    assert [(x.get('semantic'),x.get('offset')) for x in poly.findall('{*}input')] == [('VERTEX','0'),('TEXCOORD','1')]
    pos, uv = [list(map(float,x.text.split())) for x in shape.findall('{*}source/{*}float_array')]
    ps, ts = list(zip(*[iter(pos)]*3)),list(zip(*[iter(uv)]*2))
    raw = iter(map(int,poly.find('{*}p').text.split())); face = list(zip(raw,raw))
    keys = dict.fromkeys(face)
    remap = {key:i for i,key in enumerate(keys)}
    key = texture(data,archive.read(filename.removesuffix('.dae')+'_texture0.png'), mirror=True)
    return uv_mesh(key,[orient(*ps[a]) for a,b in keys],[ts[b] for a,b in keys],[remap[k] for k in face],transform)

# MagicaVoxel's default RGB cube followed by red/green/blue/gray ramps. Index 0 is unused.
VOX_COLORS = ([(0,0,0)] + [(r,g,b) for r in range(255,-1,-51) for g in range(255,-1,-51)
              for b in range(255,-1,-51) if r or g or b] +
              [tuple(v if c == u or u == 3 else 0 for c in range(3)) for u in range(4)
               for v in (238,221,187,170,136,119,85,68,34,17)])

def vox_read(content):
    assert content[:4] == b'VOX '
    off = 8; points = None; colors = VOX_COLORS
    while off < len(content):
        tag,n,_ = struct.unpack_from('<4sII',content,off)
        block = content[off+12:off+12+n]; off += 12+n
        if tag == b'XYZI':
            assert points is None, 'Expected a single static character volume'
            points = list(struct.iter_unpack('BBBB',block[4:]))
        if tag == b'RGBA':
            colors = [(0,0,0)] + [q[:3] for q in struct.iter_unpack('BBBB',block)][:255]
    assert points and len(colors) == 256
    return points, colors

FACES = [((1,0,0),[(1,0,0),(1,1,0),(1,1,1),(1,0,1)]),((-1,0,0),[(0,0,1),(0,1,1),(0,1,0),(0,0,0)]),
         ((0,1,0),[(0,1,1),(1,1,1),(1,1,0),(0,1,0)]),((0,-1,0),[(0,0,0),(1,0,0),(1,0,1),(0,0,1)]),
         ((0,0,1),[(1,0,1),(1,1,1),(0,1,1),(0,0,1)]),((0,0,-1),[(0,0,0),(0,1,0),(1,1,0),(1,0,0)])]

def vox_mesh(points, colors, transform):
    occupied = {q[:3] for q in points}
    verts, rgb, ix = [], [], []
    for x,y,z,c in points:
        for (nx,ny,nz),quad in FACES:
            if (x+nx,y+ny,z+nz) in occupied: continue
            i = len(verts)
            verts.extend((x+dx,z+dz,-y-dy) for dx,dy,dz in quad)
            rgb.extend([colors[c]]*4)
            ix.extend((i,i+1,i+2,i,i+2,i+3))
    verts=transform(verts)
    return ['rgb',encode((tuple(round(v*10000) for v in q) for q in verts),'hhh'),encode(rgb,'BBB'),encode(((i,) for i in ix),'H')]

def starter(add, archive):
    # The source uses one 16x16x32 volume. Front is -Y; separate outer arm columns,
    # split feet at the centerline, and trim skirt flares that cross the leg pivots.
    labels = ['기본 캐주얼','긴 머리·스카프','스웨터','재킷','단발·원피스','풋볼 유니폼','작업복·모자','바시티 재킷','스포츠웨어']
    selected = {'head':[0,1,2,3,4,5,6,7,8], 'torso':[1,2,3,4,5,6,7,8], 'arms':[1,2,3,5,7,8], 'legs':[1,3,5,6,8]}
    seen = set()
    fcts = {
      'head': [lambda x,y,z:z>=21],
      'torso': [lambda x,y,z: 5<=x<=10 and 11<=z<=20],
      'arms': [lambda x,y,z:x<=4 and 11<=z<=19,lambda x,y,z:x>=11 and 11<=z<=19],
      'legs': [lambda x,y,z:4<=x<=7 and z<=10,lambda x,y,z:8<=x<=11 and z<=10],
    }
    for i,label in enumerate(labels):
        filename=f'Char{i:03d}.vox'; points, colors=vox_read(archive.read(filename))
        for slot, tests in fcts.items():
            if i not in selected[slot]: continue
            rows = [[(x,y,z,c) for x,y,z,c in points if test(x,y,z)] for test in tests]
            meshes=[vox_mesh(points,colors,body(slot)) for points in rows]
            signature=(slot,tuple(tuple(m) for m in meshes))
            if signature in seen: continue
            seen.add(signature)
            suffix={'head':'머리','torso':'몸통','arms':'팔','legs':'다리'}[slot]
            add('jm',f'{i:02d}{slot.title()}',slot,label+' '+suffix,filename,'정적 VOX에서 분리해 복셀색을 유지하고 관절용 크기·피벗으로 정리',meshes)

def skeleton(add, data, archive):
    def from_dae(name,slot,id,label,transform,fn='skeleton.dae',socket=None,orient=lambda x,y,z:(-x,z,y)):
        names=[name] if isinstance(name,str) else name
        m=[dae_mesh(data,archive,fn,n,transform,orient) for n in names]
        add('os',id,slot,label,fn+' / '+' + '.join(names),'Collada 메시 분리, Z-up 축 변환, 크기와 피벗 정리',m,socket)
    from_dae('skeleton.head','head','Skull','각진 해골 얼굴',body('head'))
    from_dae('skeleton.body','torso','Ribcage','해골 갈비뼈',body('torso'))
    from_dae(['skeleton.left_arm','skeleton.right_arm'],'arms','BoneArms','앙상한 뼈 팔',body('arms'),orient=lambda x,y,z:(-y,-abs(x),z if x<0 else -z))
    from_dae(['skeleton.left_leg','skeleton.right_leg'],'legs','BoneLegs','앙상한 뼈 다리',body('legs'))
    from_dae('hat.hat','extra','Hat','해골 챙모자',lambda p:fit(p,(.54,.17,.43),(0,.37,0)),fn='hat.dae',socket='head')
    # Separate armor file also has a helmet; keep the better-fitting hat and chest plate only.
    from_dae('armor.armor','extra','Breastplate','해골 흉부 장갑',lambda p:fit(p,(.30,.22,.04),(.09,-.11,-.04)),fn='armor.dae',socket='chest')
    from_dae('shield.shield','shield','Shield','해골 가로띠 방패',lambda p:fit(p,(.09,.37,.35),(0,0,0)),fn='shield.dae')
    from_dae('sword.swordr','weapon','Sword','해골 날검',weapon,fn='sword.dae')

ARCHIVES = {
 'skeleton': '863907ca5124b74e9a9e73ca037bfeb0b40a8fd63b00bb02f212f00699dec39f',
 'starter': '289231834d400330202de0b531a5096dc6eb86ae49ceba92ceb993e5daae4198',
 'weapons': '0a778e544fb5b777f4a0bd1942508f25a7e2c2194f2cee78790adea257c5ef49',
 'monsters': 'c61a53c71d7f1f63a365172bfdc9199c44a8927c2f9da2ee6ec9742e7f962641',
}

def verify_zip(path, kind):
    if hashlib.sha256(path.read_bytes()).hexdigest() != ARCHIVES[kind]:
        raise ValueError(f'{kind}: ZIP does not match the license-reviewed original')
    return ZipFile(path)

class ZaddyFree:
    def __init__(self, archive, count):
        self.zip = archive
        (manifest,) = [name for name in archive.namelist() if name.endswith('/manifest.json')]
        self.folder = manifest.removesuffix('manifest.json')
        self.items = {m['name']:m for m in json.loads(archive.read(manifest))['models']}
        assert len(self.items) == count and all(v['tier']=='free' for v in self.items.values())
        assert b'CC0 1.0 Universal' in archive.read(self.folder+'LICENSE.txt')

    def mesh(self, data, name, transform):
        assert self.items[name]['tier'] == 'free'
        raw = self.zip.read(f'{self.folder}GLB/{name}.glb')
        assert raw[:8] == b'glTF\x02\x00\x00\x00'
        (n,) = struct.unpack_from('<I',raw,12)
        j, binary = json.loads(raw[20:20+n]), raw[28+n:]
        assert j['nodes'] == [{'name':name,'mesh':0}] and raw[24+n:28+n]==b'BIN\0'
        (one,) = j['meshes'][0]['primitives']
        def access(idx):
            a=j['accessors'][idx];v=j['bufferViews'][a['bufferView']]
            start=v.get('byteOffset',0)+a.get('byteOffset',0)
            st=struct.Struct('<'+{5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']])
            return [st.unpack_from(binary,start+k*v.get('byteStride',st.size)) for k in range(a['count'])]
        tex=j['materials'][one['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
        view=j['bufferViews'][j['images'][j['textures'][tex]['source']]['bufferView']]
        i=view.get('byteOffset',0); key=texture(data,binary[i:i+view['byteLength']])
        a=one['attributes']
        return uv_mesh(key,access(a['POSITION']),access(a['TEXCOORD_0']),[i for i, in access(one['indices'])],transform)

def loot(add,data,archive):
    z=ZaddyFree(archive,136)
    def item(name,slot,label,cvt,socket=None):
        add('zl',''.join(s.title() for s in name.split('_')),slot,label,name+'.glb','무료 원본 메시·색 유지, 부착 위치·치수·축 조정',[z.mesh(data,name,cvt)],socket)
    for n,l,s,a in [
      ('sword_scimitar','사막 시미터',.58,.12),('sword_rapier','세검',.65,.17),('sword_gladius','글라디우스',.45,.14),
      ('sword_falchion','팔시온',.58,.15),('sword_flamberge','물결날 대검',.73,.19),('sword_runeblade','룬 장검',.63,.17),
      ('dagger_kris','크리스 단검',.36,.20),('dagger_sai','사이 단검',.38,.20),('axe_double','양날 도끼',.63,.18),
      ('axe_throwing','투척 손도끼',.40,.21),('axe_crescent','초승달 도끼',.65,.15),('hammer_maul','대형 육각 망치',.64,.18),
      ('mace_spiked','철가시 철퇴',.62,.17),('warpick','전투 곡괭이',.56,.23),('halberd','할버드',.83,.20),
      ('glaive','글레이브',.80,.21),('naginata','나기나타',.79,.22),('scythe_double','쌍날 낫',.66,.25),
      ('staff_crystal','수정 지팡이',.76,.24),('staff_moon','달의 지팡이',.76,.25),('wand_gem','보석 마법봉',.43,.20),
      ('wand_twisted','비틀린 마법봉',.44,.18),('slingshot','새총',.35,.16),
    ]: item(n,'weapon',l,lambda p,s=s,a=a:weapon(p,s,a))
    for n,l in [('boomerang','부메랑'),('chakram','차크람'),('boomerang_tri','삼엽 부메랑')]:
        item(n,'weapon',l,lambda p:weapon(p,.35,flip=False))
    for n,l in [('shield_heater','문장 히터 방패'),('shield_kite','긴 물방울 방패'),('shield_tower','문양 탑 방패'),('shield_buckler','철심 버클러')]:
        item(n,'shield',l,shield)
    item('helmet_nasal','extra','코가리개 투구', lambda p:fit(p,(.58,.40,.54),(0,.30,0)), 'head')
    item('tiara','extra','은빛 티아라', lambda p:fit(p,(.53,.15,.43),(0,.35,0)), 'head')
    item('armour_chestplate','torso','룬 금속 흉갑',lambda p:fit(p,(.47,.49,.30),(0,.245,0)))
    item('armour_leather_chest','torso','버클 가죽 갑옷',lambda p:fit(p,(.45,.49,.29),(0,.245,0)))
    for n,l,s,dim,center in [
      ('arrow_bundle','화살 묶음','back',(.19,.38,.13),(0,.03,-.03)),
      ('book_chained','사슬 달린 마도서','back',(.24,.23,.12),(0,0,-.02)),
      ('amulet_fang','송곳니 목걸이','chest',(.17,.19,.04),(.09,.03,.015)),
      ('fire_flask','불꽃 플라스크','belt',(.12,.18,.11),(0,0,.02)),
      ('bola','가죽끈 볼라','belt',(.21,.12,.11),(0,0,.03)),
      ('keyring','열쇠 고리','belt',(.16,.12,.10),(0,0,.02)),
    ]: item(n,'extra',l,lambda p,d=dim,c=center:fit(p,d,c,uniform=True),s)

def monsters(add,data,archive):
    z=ZaddyFree(archive,371)
    # Keep distinctive humanoid bodies. Cropped flying/swimming rigs and duplicate
    # body families are excluded. Side names below are source character left/right.
    choices = [
      ('orc','오크',('head','torso','arms','legs')),
      ('mummy','미라',('head','torso','arms','legs')),
      ('fishfolk','어인',('head','torso','arms','legs')),
      ('living_armor','살아있는 갑주',('head','torso','arms','legs')),
      ('dread_knight','공포 기사',('head','torso','arms','legs')),
      ('skeleton_mage','해골 마도사',('head',)),
      ('shroomling','버섯 정령',('torso',)),
    ]
    slot_parts = {'head':('head',),'torso':('body',),'arms':('arm_l','arm_r'),'legs':('leg_l','leg_r')}
    labels={'head':'머리','torso':'몸통','arms':'팔','legs':'다리'}
    for n,label,slots in choices:
        for slot in slots:
            files=[n+'__'+p for p in slot_parts[slot]]
            transform=body(slot)
            if slot=='head' and n=='skeleton_mage':
                transform=lambda p:fit(p,(.49,.53,.43),(0,.25,0))
            mesh=[z.mesh(data,f,transform) for f in files]
            add('zm',''.join(s.title() for s in n.split('_'))+slot.title(),slot,label+' '+labels[slot],
                ' + '.join(f+'.glb' for f in files),'공식 분리 메시를 기존 목·등·어깨·엉덩이 관절 규격으로 재장착',mesh)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ARCHIVES:
        parser.add_argument('--'+key,required=True,type=Path)
    args=parser.parse_args()
    idx_path,idx_header,index=compiled('voxel-module-index'); data_path,data_header,data=compiled('voxel-module-data')
    # Clean only IDs generated by this extension, allowing deterministic reruns
    # and leaving the original generator's 195 entries byte-for-byte unchanged.
    known_sources={v[0] for v in SOURCES.values()}
    for key,val in list(index.items()):
        if val['source'] in known_sources:
            del index[key]; del data['meshes'][key]
    def add(source,key,slot,label,original,note,meshes,socket=None):
        sid=source+key
        assert sid not in index and len(meshes)==(2 if slot in ('arms','legs') else 1)
        title,license=SOURCES[source]
        index[sid]={'slot':slot,'label':label,'source':title,'original':original,'note':note,'license':license}
        if socket: index[sid]['socket']=socket
        data['meshes'][sid]=meshes
    for k,fn,wants_data in [('skeleton',skeleton,True),('starter',starter,False),('weapons',loot,True),('monsters',monsters,True)]:
        with verify_zip(getattr(args,k),k) as z:
            if wants_data:fn(add,data,z)
            else:fn(add,z)
    keys={m[0] for group in data['meshes'].values() for m in group}
    data['textures']={k:v for k,v in data['textures'].items() if k in keys}
    assert index.keys()==data['meshes'].keys()
    for path,header,payload in [(idx_path,idx_header,index),(data_path,data_header,data)]:
        path.write_text(header+MARKER+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n')
    print(len(index), {n:sum(v['source']==n for v in index.values()) for n in sorted(known_sources)})

if __name__=='__main__': main()
