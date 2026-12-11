#!/usr/bin/env python3
"""Build rigid head and torso modules from locally extracted, licensed packs.

Pass the directory with the nine source subfolders (each with ZIP contents under
files/), e.g. python tools/extend-voxel-modules-3.py ~/vox-input.
"""
import argparse
import base64
import hashlib
import importlib.util
import io
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
import trimesh
from PIL import Image
from scipy.spatial.transform import Rotation

loader = importlib.util.spec_from_file_location('previous', Path(__file__).with_name('extend-voxel-modules-2.py'))
prior = importlib.util.module_from_spec(loader)
loader.loader.exec_module(prior)

PACKS = {
    'kb': ('01-kenney', 'Kenney · Blocky Characters'),
    'qm': ('02-men', 'Quaternius · Ultimate Modular Men'),
    'qw': ('02-women', 'Quaternius · Ultimate Modular Women'),
    'ub': ('03-base', 'Quaternius · Universal Base Characters (Standard)'),
    'qk': ('04-knight', 'Quaternius · Knight Character'),
    'qr': ('04-rpg', 'Quaternius · RPG Characters'),
    'ls': ('05-storm', 'The Lost Storm · Helmets'),
    'qz': ('06-zombie', 'Quaternius · Zombie Apocalypse Kit'),
    'qc': ('06-cyber', 'Quaternius · Cyberpunk Game Kit'),
}

# (asset basename, stable suffix, Korean label, slot, mesh selection, optional crop)
JOBS = {
 'kb': [('basicCharacter','RobotHead','블록 로봇 얼굴','head',[1],None),
        ('basicCharacter','AdventurerHead','블록 모험가 얼굴','head',[1],None),
        ('basicCharacter','SoldierTorso','블록 병사 조끼','torso',[0],None),
        ('basicCharacter','RobotTorso','블록 로봇 몸통','torso',[0],None)],
 'qm': [(n,s+t,k+l,t.lower(),m,None if t=='Head' else ([-.25,.25],None))
        for n,s,k in [('King','King','왕관 쓴 왕'),('Spacesuit','Astronaut','우주비행사'),
                      ('Punk','Punk','모히칸 펑크'),('Worker','Worker','작업복 기술자'),
                      ('Casual_Hoodie','Hoodie','후드티'),('Adventurer','Adventurer','초록 모험가')]
        for t,l,m in [('Head',' 얼굴','_Head'),('Torso',' 몸통','_Body')]],
 'qw': [(n,s+t,k+l,t.lower(),m,None if t=='Head' else ([-.225,.225],None))
        for n,s,k in [('Witch','Witch','보라 모자 마녀'),('Medieval','Medieval','중세 가죽 검사'),
                      ('SciFi','SciFi','미래 정찰병'),('Adventurer','Adventurer','여행자'),
                      ('Punk','Punk','분홍 펑크'),('Casual','Casual','금발 캐주얼')]
        for t,l,m in [('Head',' 얼굴','_Head'),('Torso',' 몸통','_Body')]],
 'ub': [(f'Superhero_{g}_FullBody',s+t,k+l,t.lower(),m,b)
        for g,s,k,x,y in [('Male','Male','슈퍼히어로 남성형',.265,1.556),('Female','Female','슈퍼히어로 여성형',.222,1.51)]
        for t,l,m,b in [('Head',' 얼굴',[0,1,2],(None,[y,3])),('Torso',' 몸통',[2],([-x,x],[.96,y]))]],
 'qk': [('Helmet1','Helm1','기사단 투구 1','head',None,None),
        ('Helmet2','Helm2','기사단 투구 2','head',None,None),
        ('Helmet3','Helm3','기사단 투구 3','head',None,None)],
 'qr': [(n,n+t,k+l,t.lower(),m,b) for n,k,h in [('Warrior','전쟁용사',1),('Monk','수련승',1),('Cleric','빛의 성직자',1),('Wizard','별빛 마법사',1),('Rogue','그림자 도적',2)]
        for t,l,m,b in [('Head',' 얼굴',[h],None),('Torso',' 몸통',[0],([-.40,.40],[1.23,2.16]))]],
 'ls': [(n,s,k,'head',[0],None) for n,s,k in [
        ('spangenhelm','Spangen','스팽겐헬름'),('war_helm','War','철가면 왕관 투구'),('sallet','Sallet','궁수 살레'),
        ('visored_barbute','VisoredBarbute','면갑 바르부타'),('hundsgugel','Hundsgugel','훈츠구겔'),
        ('gothic_bascinet','GothicBascinet','고딕 바시넷'),('barbute','Barbute','바르부타'),
        ('horned_helm','Horned','뿔 달린 악의 투구'),('norman_helm','Norman','노르만 투구'),
        ('bascinet','Bascinet','면갑 바시넷'),('ornamented_great_helm','OrnamentedGreat','장식 대형 투구'),('great_helm','Great','대형 기사 투구')]],
 'qz': [('Zombie_Chubby','ChubbyHead','통통 좀비 얼굴','head',[0],None),
        ('Zombie_Ribcage','RibcageTorso','뜯긴 좀비 몸통','torso',[0],([-.25,.25],[.57,1.04])),
        ('Characters_Matt','MattHead','생존자 매트 얼굴','head',[0],(None,[1.19,2])),
        ('Characters_Matt','MattTorso','생존자 매트 작업복','torso',[0],([-.27,.27],[.63,1.19])),
        ('Characters_Lis','LisHead','생존자 리스 얼굴','head',[0],(None,[1.25,2])),
        ('Characters_Lis','LisTorso','생존자 리스 재킷','torso',[0],([-.265,.265],[.64,1.25])),
        ('Zombie_Basic','BasicHead','황무지 좀비 얼굴','head',[0,1],(None,[1.02,2]))],
 'qc': [('Character','RunnerHead','사이버 러너 바이저','head',[2],([-.23,.23],[1.125,2])),
        ('Character','RunnerTorso','사이버 러너 방호복','torso',[1,2],([-.245,.245],[.77,1.12])),
        ('Enemy_Large','RobotHead','사이버 중장 로봇 얼굴','head',[1],(None,[.44,1.2]))],
}

# Excluded after comparison against the base library and rig/part renders.
REJECTED = {
 'qmHoodieHead', 'qmAdventurerTorso', 'qwAdventurerTorso', 'qwCasualTorso',
 'ubFemaleHead', 'ubMaleTorso', 'ubFemaleTorso',
 'qkHelm1', 'qkHelm2', 'qrWarriorHead', 'qrMonkHead', 'qrWizardHead', 'qrClericHead',
 'lsSpangen', 'lsWar', 'lsSallet', 'lsHundsgugel', 'lsBascinet', 'lsGreat',
 'qzChubbyHead', 'qzRibcageTorso', 'qzMattTorso', 'qzLisTorso', 'qcRunnerHead',
}

def linear_to_srgb(x):
    return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1/2.4) - .055)

class Gltf:
    def __init__(self, path):
        source = path.read_bytes()
        if path.suffix == '.glb':
            n, = struct.unpack_from('<I', source, 12)
            self.doc = json.loads(source[20:20+n])
            blob = source[28+n:]
        else:
            self.doc = json.loads(source); blob = None
        self.path = path
        if 'EXT_meshopt_compression' in self.doc.get('extensionsUsed',[]):
            packed = subprocess.check_output(['node', str(Path(__file__).with_name('decode-voxel-meshopt.cjs')), str(path)])
            self.bufs = [base64.b64decode(b) for b in json.loads(packed)]
        else:
            self.bufs = [self.uri(b['uri']) if 'uri' in b else blob for b in self.doc['buffers']]
        self.images = {}

    def uri(self, uri):
        if uri.startswith('data:'): return base64.b64decode(uri.partition(',')[2])
        f = (self.path.parent / uri).resolve()
        if not f.is_relative_to(self.path.parent.resolve()):
            raise ValueError(f'Unexpected external asset: {uri}')
        return f.read_bytes()

    def get(self, id):
        a = self.doc['accessors'][id]; v = self.doc['bufferViews'][a['bufferView']]
        if 'sparse' in a: raise ValueError('Sparse accessor not supported')
        typ = np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]); width = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        return np.ndarray((a['count'],width),typ,self.bufs[v.get('buffer',0)],v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',typ.itemsize*width),typ.itemsize))

    def material(self, id):
        p = {} if id is None else self.doc['materials'][id].get('pbrMetallicRoughness',{})
        factor = np.array(p.get('baseColorFactor',[1.,1.,1.,1.])[:3]); texture = p.get('baseColorTexture')
        if not texture: return None, linear_to_srgb(factor), None
        index = self.doc['textures'][texture['index']]['source']
        if index not in self.images:
            im = self.doc['images'][index]
            if 'uri' in im: raw = self.uri(im['uri'])
            else:
                v = self.doc['bufferViews'][im['bufferView']]; off=v.get('byteOffset',0)
                raw = self.bufs[v.get('buffer',0)][off:off+v['byteLength']]
            self.images[index] = np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'))
        return self.images[index], linear_to_srgb(factor), texture.get('texCoord',0)

    def parts(self, select):
        nodes = self.doc['nodes']; matrices = {}
        def visit(i, parent):
            n=nodes[i]; m=np.eye(4)
            if 'matrix' in n: m=np.array(n['matrix']).reshape(4,4).T
            else:
                m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()*n.get('scale',[1,1,1]); m[:3,3]=n.get('translation',[0,0,0])
            matrices[i] = parent @ m
            for k in n.get('children',[]): visit(k,matrices[i])
        for i in self.doc['scenes'][self.doc.get('scene',0)]['nodes']: visit(i,np.eye(4))
        for i,n in enumerate(nodes):
            if i not in matrices or 'mesh' not in n: continue
            if isinstance(select,str):
                if not n.get('name','').endswith(select): continue
            elif n['mesh'] not in select: continue
            # A skinned mesh's accessor already uses the bind pose. Keep that
            # frame, rather than applying a bone transform a second time.
            mat = np.eye(4) if 'skin' in n else matrices[i]
            for p in self.doc['meshes'][n['mesh']]['primitives']:
                if p.get('mode',4)!=4: raise ValueError('Expected triangles')
                v = self.get(p['attributes']['POSITION']) @ mat[:3,:3].T + mat[:3,3]
                ix = self.get(p['indices']).reshape(-1,3) if 'indices' in p else np.arange(len(v)).reshape(-1,3)
                texture,factor,uv_set = self.material(p.get('material'))
                k = p['attributes'].get(f'TEXCOORD_{uv_set}', p['attributes'].get('TEXCOORD_0'))
                uv = self.get(k) if k is not None else np.zeros((len(v),2))
                yield np.concatenate([v,uv],axis=1)[ix],texture,factor

def clip(tris, crop):
    if not crop: return tris
    for axis,pair in enumerate(crop):
        if pair is None: continue
        for end,sign in zip(pair,(1,-1)):
            mask = sign*(tris[:,:,axis]-end)>=0
            retained=[tris[mask.all(axis=1)]]
            crossing=[]
            for tri,on in zip(tris[mask.any(axis=1)&~mask.all(axis=1)],mask[mask.any(axis=1)&~mask.all(axis=1)]):
                poly=[]
                for i in range(3):
                    j=(i+1)%3
                    if on[i]: poly.append(tri[i])
                    if on[i]!=on[j]: poly.append(tri[i]+(tri[j]-tri[i])*(end-tri[i,axis])/(tri[j,axis]-tri[i,axis]))
                crossing.extend([poly[0],poly[i],poly[i+1]] for i in range(1,len(poly)-1))
            if crossing: retained.append(np.array(crossing))
            tris=np.concatenate(retained)
    return tris

def geometry(parts, crop):
    chunks=[]; material=[]; m_ids=[]
    for tri,tex,factor in parts:
        tri=clip(tri,crop)
        if not len(tri): continue
        area=np.linalg.norm(np.cross(tri[:,1,:3]-tri[:,0,:3],tri[:,2,:3]-tri[:,0,:3]),axis=1)
        tri=tri[area > 1e-10]
        if not len(tri): continue
        chunks.append(tri); m_ids.extend([len(material)]*len(tri)); material.append((tex,factor))
    if not chunks: raise ValueError('No usable triangles')
    t=np.concatenate(chunks)
    mesh=trimesh.Trimesh(vertices=t[:,:,:3].reshape(-1,3),faces=np.arange(len(t)*3).reshape(-1,3),process=False)
    def colors(points):
        xyz=[]; ids=[]
        for p in np.array_split(np.asarray(points), 1+len(points)//450):
            a,_,i=mesh.nearest.on_surface(p); xyz.extend(a); ids.extend(i)
        ids=np.array(ids); uv=t[ids,:,3:]; tri=mesh.triangles[ids]; weights=trimesh.triangles.points_to_barycentric(tri,np.asarray(xyz)); uvq=(uv*weights[:,:,None]).sum(axis=1)
        out=np.zeros((len(ids),3)); mids=np.array(m_ids)[ids]
        for i,(tex, factor) in enumerate(material):
            sel = mids==i
            if tex is None: out[sel]=255*factor; continue
            h,w=tex.shape[:2]; uv = uvq[sel] % 1.
            out[sel] = tex[np.minimum(h-1,(uv[:,1]*h).astype(int)),np.minimum(w-1,(uv[:,0]*w).astype(int))]*factor
        return np.clip(np.rint(out),0,255).astype('uint8')
    return mesh,colors

def source_file(root, pack, basename):
    folder=root/PACKS[pack][0]/'files'
    candidates=[p for p in folder.rglob(basename+'.*') if p.suffix in ('.gltf','.glb','.obj') and not (pack=='ls' and 'woman' in p.parts)]
    return min(candidates,key=lambda p: (p.suffix=='.obj',str(p)))

def fit_for(pack,id,slot,vertices):
    if slot=='torso': return prior.fit(vertices,(.43,.52,.29),(0,.26,0))
    dims=(.42,.43,.40)
    if pack in ('qk','ls'): dims=(.50,.48,.45)
    if id in ('lsHorned','lsWar','qwWitchHead','qmAstronautHead'): dims=(.58,.52,.48)
    if id == 'ubMaleHead': dims=(.39,.40,.37)
    lift = -.035 if pack in ('qk','ls') else -.012
    return prior.fit(vertices,dims,(0,dims[1]/2+lift,0))

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('root',type=Path); p.add_argument('--exclude',action='append',default=[]); a=p.parse_args()
    ip,ih,index=prior.compiled('voxel-module-index'); dp,dh,data=prior.compiled('voxel-module-data')
    meshes=data['meshes']; packs={v[1] for v in PACKS.values()}
    for id,m in list(index.items()):
        if m['source'] in packs: del index[id]; del meshes[id]
    # Compare order-independent per-vertex geometry and color signatures against
    # all already-registered RGB options, including old releases.
    def digest(value):
        xyz=np.frombuffer(base64.b64decode(value[1]),'<i2').reshape(-1,3)
        rgb=np.frombuffer(base64.b64decode(value[2]),'u1').reshape(-1,3)
        return hashlib.sha256(np.unique(np.column_stack((xyz,rgb)),axis=0).astype('<i2').tobytes()).hexdigest()
    seen={(index[id]['slot'],digest(v[0])):id for id,v in meshes.items() if v[0][0]=='rgb'}
    for pack,jobs in JOBS.items():
        for basename,suffix,label,slot,selection,crop in jobs:
            id=pack+suffix
            if id in REJECTED or id in a.exclude: continue
            f=source_file(a.root,pack,basename)
            if f.suffix=='.obj':
                mesh,fc=prior.load_obj(f)
                def sf(pts): return prior.color_faces_obj(mesh,fc,pts)
            else:
                parts=Gltf(f).parts(selection)
                if pack=='kb':
                    order={'RobotHead':'robot','AdventurerHead':'adventurer','SoldierTorso':'soldier','RobotTorso':'robot'}
                    texpath=a.root/PACKS[pack][0]/'files'/'Skins'/'Basic'/f'skin_{order[suffix]}.png'
                    tex = np.asarray(Image.open(texpath).convert('RGB'))
                    parts=((t,tex,np.ones(3)) for t,_,_ in parts)
                mesh,sf=geometry(parts,crop)
            cells,origin,pitch=prior.voxelize(mesh,22 if slot=='head' else 21)
            # trimesh translation refers to voxel centers, not corners.
            value=prior.vox_mesh(sorted(cells),origin-pitch*.5,pitch,sf,lambda v: fit_for(pack,id,slot,v))
            key=(slot,digest(value))
            if key in seen: print('duplicate',id,seen[key]); continue
            seen[key]=id
            index[id]={'slot':slot,'label':label,'source':PACKS[pack][1], 'original':str(f.relative_to(a.root/PACKS[pack][0]/'files')),
                       'note':'원본 색을 표면 복셀에 샘플링. 장착 관절에 맞게 위치·크기 조정'+(' 및 경계 자르기' if crop else ''),
                       'license':'CC-BY-4.0' if pack=='ls' else 'CC0-1.0'}
            if pack == 'kb': index[id]['original'] += f' + Skins/Basic/skin_{order[suffix]}.png'
            meshes[id]=[value]; print(id,len(cells),flush=True)
    assert index.keys()==meshes.keys()
    for path,header,payload in [(ip,ih,index),(dp,dh,data)]:
        path.write_text(header+prior.MARKER+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n')
    print('total',len(index))

if __name__=='__main__': main()
