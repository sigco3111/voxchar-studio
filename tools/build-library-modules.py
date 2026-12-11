#!/usr/bin/env python3
"""Rebuild catalog-derived module tables. Inputs: the original Cube World Kit
archive, Medieval Theme Voxels archive and an optional licensed Dungeon GLB directory.
Requires Pillow. Outputs browser-native JS with meshes and embedded palette textures.
"""
import base64, hashlib, io, json, math, struct, sys, zipfile
from pathlib import Path
from PIL import Image

CUBE = 'Quaternius · Cube World Kit (Aug 2023)'
MEDIEVAL = 'FuzzyManStudios · Medieval Theme Voxels'
DUNGEON = 'ZaddyFi · Voxel Dungeon Kit (Free Core)'
CHIBI = 'ZaddyFi · Voxel Chibi Adventurers (Free)'
root=Path(__file__).resolve().parents[1]
cube=zipfile.ZipFile(sys.argv[1]); medieval=zipfile.ZipFile(sys.argv[2]); dungeon=Path(sys.argv[3]); chibi=Path(sys.argv[4]);
mods={}; textures={}; register={}
S16=10000

def pack(rows, fmt):
    return base64.b64encode(b''.join(struct.pack('<'+fmt,*row) for row in rows)).decode()

def info(i,slot,label,source,original,note,socket=None):
    register[i]={'slot':slot,'label':label,'source':source,'original':original,'note':note}
    if socket: register[i]['socket']=socket

def access(j,b,idx):
    a=j['accessors'][idx]; v=j['bufferViews'][a['bufferView']]; b=b[v.get('buffer',0)]; start=v.get('byteOffset',0)+a.get('byteOffset',0)
    t={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    s=struct.Struct('<'+{5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]*t)
    return [s.unpack_from(b,start+k*v.get('byteStride',s.size)) for k in range(a['count'])]

def gltf(p):
    j=json.loads(cube.read('Cube World - Aug 2023/'+p));
    assert all(b['uri'].startswith('data:application/octet-stream;base64,') for b in j['buffers'])
    return j,[base64.b64decode(b['uri'].split(',',1)[1]) for b in j['buffers']]

def glb(p):
    b=p.read_bytes(); magic,vr,total=struct.unpack_from('<4sII',b);assert (magic,vr,total)==(b'glTF',2,len(b)); n,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON';j=json.loads(b[20:20+n]);assert b[24+n:28+n]==b'BIN\x00'
    return j,[b[28+n:]]

def texture(j,b,p):
    mat=j.get('materials',[])[p['material']]; q=mat.get('pbrMetallicRoughness',{}).get('baseColorTexture')
    if not q: return None
    tex=j['textures'][q['index']];im=j['images'][tex['source']];v=j['bufferViews'][im['bufferView']];data=b[v.get('buffer',0)][v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
    h=hashlib.sha256(data).hexdigest()[:12]
    if h not in textures:
        img=Image.open(io.BytesIO(data)).convert('RGBA'); textures[h]=[img.width,img.height,base64.b64encode(img.tobytes()).decode()]
    return h

def uvmesh(j,b,p, transform, pick=None):
    a=p['attributes'];ps=access(j,b,a['POSITION']); uv=access(j,b,a['TEXCOORD_0']); idx=[v[0] for v in access(j,b,p['indices'])]
    if pick is not None:
        js=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
        weights=access(j,b,a['WEIGHTS_0']); joints=access(j,b,a['JOINTS_0']); bone=[js[t[max(range(4),key=lambda q:w[q])]] for t,w in zip(joints,weights)]
        wanted=[]
        for k in range(0,len(idx),3):
            tri=idx[k:k+3]; matched=[bone[i]==pick for i in tri]
            if any(matched) and not all(matched): raise ValueError('Mixed triangle on requested bone: '+pick)
            if all(matched): wanted+=tri
        idx=wanted
    ids=list(dict.fromkeys(idx)); remap={old:new for new,old in enumerate(ids)}; pts=[ps[i] for i in ids]; assert pts
    moved,flip=transform(pts)
    if flip:
        for k in range(0,len(idx),3):idx[k+1],idx[k+2]=idx[k+2],idx[k+1]
    return [texture(j,b,p),pack([tuple(round(v*S16) for v in q) for q in moved],'hhh'),pack([tuple(round(max(0,min(1,x))*65535) for x in uv[i]) for i in ids],'HH'),pack([(remap[i],) for i in idx],'H')]

def dims(pts):
    a=list(map(min,zip(*pts)));b=list(map(max,zip(*pts)));return a,b,[(q+r)/2 for q,r in zip(a,b)],[r-q for q,r in zip(a,b)]

def normalized(pts, targets, center):
    a,b,c,w=dims(pts);return [tuple((v-c[i])*targets[i]/w[i]+center[i] for i,v in enumerate(q)) for q in pts],False

# Use source mesh as-is (textured), with tool handle aligned to the hand pivot.
for kind,ko,span in [('Sword','검',.72),('Axe','도끼',.57),('Pickaxe','곡괭이',.52),('Shovel','삽',.55)]:
    for material,label in [('Wood','나무'),('Stone','돌'),('Gold','금빛'),('Diamond','청보석')]:
        path=f'Tools/glTF/{kind}_{material}.gltf';j,b=gltf(path);assert list(j['nodes'][0])==['mesh','name']
        i=f'cw{kind}{material}'
        def grip(pts,span=span):
            f=span/dims(pts)[3][1]
            return [(-x*f,-y*f+.028,z*f) for x,y,z in pts],False
        mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],grip)]
        info(i,'weapon',f'{label} {ko}',CUBE,path,'원본 팔레트, 오른손 장착')

# The enemy meshes have zero triangles crossing the selected bones. Only rigid
# pieces are re-mounted; original skeleton and animations aren't redistributed.
for enemy,ko,head_dims,torso_dims in [
  ('Goblin','고블린',(.53,.37,.35),(.43,.51,.26)),
  ('Zombie','좀비',(.39,.40,.36),(.43,.51,.26)),
  ('Demon','악마',(.51,.38,.36),(.43,.51,.26)),
  ('Yeti','설인',(.53,.36,.34),(.44,.51,.27)),
  ('Skeleton','해골',(.35,.35,.33),(.42,.51,.25)),
  ('Wizard','마법사',(.49,.65,.29),(.43,.51,.26)),
  ('Giant','거인',(.54,.40,.40),(.46,.54,.28)),
]:
    path=f'Enemies/glTF/{enemy}.gltf';j,b=gltf(path);p=j['meshes'][0]['primitives'][0]
    for bone,slot,d,center,suffix in [
        ('Head','head',head_dims,(0,head_dims[1]/2-.022,0),'머리'),
        ('Body','torso',torso_dims,(0,.254,0),'몸통'),
    ]:
        i=f'cw{enemy}{bone}';mods[i]=[uvmesh(j,b,p,lambda v:normalized(v,d,center),bone)]
        info(i,slot,f'{ko} {suffix}',CUBE,path+' / '+bone,'원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착')
    if enemy in ['Goblin','Zombie','Demon','Yeti','Skeleton','Wizard','Giant']:
        for stem,slot,d,center,suffix in [
            ('Arm','arms',(.154,.466,.17),(0,-.197,0),'팔'),('Leg','legs',(.17,.52,.20),(0,-.26,.012),'다리'),
        ]:
            i=f'cw{enemy}{stem}'; arr=[]
            for side in ['R','L']:
                bone=stem+'.'+side
                # Studio left is -X; source skeleton labels right on -X.
                def limb(v, stem=stem, side=side, d=d, center=center):
                    if stem=='Arm':
                        # Undo the T pose: source right needs -X to become -Y.
                        s=1 if side=='R' else -1
                        v=[(-y*s,x*s,z) for x,y,z in v]
                    return normalized(v,d,center)
                arr.append(uvmesh(j,b,p,limb,bone))
            mods[i]=arr
            info(i,slot,f'{ko} {suffix}',CUBE,path+f' / {stem}.R + {stem}.L','두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착')

# Goblin/monster heads are entire replacement heads. Separate Skeleton Armor
# helmet is split from its skeleton: omit the disconnected plume (first primitive)
# and retain only the Head group of the armor shell (second primitive).
path='Enemies/glTF/Skeleton_Armor.gltf';j,b=gltf(path);armor=j['meshes'][0]['primitives'][1]
# The source helmet is a white material on its own; give the replica a palette-metal tint.
i='cwSkeletonArmor';mods[i]=[uvmesh(j,b,armor,lambda v:normalized(v,(.41,.32,.38),(0,.287,-.015)),'Head')]
info(i,'head','해골 기사의 각진 투구',CUBE,path+' / Armor > Head','투구 쉘에서 어깨와 깃털 제외, 기본 얼굴 위에 금속 팔레트 적용')

# MagicaVoxel models: preserve occupied blocks and original palette, then emit
# only outside faces (at most one mesh per model, no internal faces).
voxd=medieval.read('Models.vox'); assert voxd[:4]==b'VOX '
pos=8; vox=[]; palette=[]; ns={}; sh={}
def vdict(b,p):
    n,=struct.unpack_from('<i',b,p);p+=4; d={}
    for _ in range(n):
        m,=struct.unpack_from('<i',b,p);k=b[p+4:p+4+m].decode();p+=4+m;m,=struct.unpack_from('<i',b,p);d[k]=b[p+4:p+4+m].decode();p+=4+m
    return d,p
while pos<len(voxd):
    k,l,c=struct.unpack_from('<4sii',voxd,pos);bz=voxd[pos+12:pos+12+l];pos+=12+l
    if k==b'XYZI':vox.append(list(struct.iter_unpack('BBBB',bz[4:])))
    if k==b'RGBA':palette=list(struct.iter_unpack('BBBB',bz))
    if k==b'nTRN':
        n,=struct.unpack_from('<i',bz);a,p=vdict(bz,4); ns[n]=(a,struct.unpack_from('<i',bz,p)[0])
    if k==b'nSHP':
        n,=struct.unpack_from('<i',bz);a,p=vdict(bz,4);sh[n]=struct.unpack_from('<ii',bz,p)[1]
voxname={a['_name']:vox[sh[n]] for a,n in ns.values() if '_name' in a}
faces=[((1,0,0),[(1,0,0),(1,1,0),(1,1,1),(1,0,1)]),((-1,0,0),[(0,0,1),(0,1,1),(0,1,0),(0,0,0)]),((0,1,0),[(0,1,1),(1,1,1),(1,1,0),(0,1,0)]),((0,-1,0),[(0,0,0),(1,0,0),(1,0,1),(0,0,1)]),((0,0,1),[(1,0,1),(1,1,1),(0,1,1),(0,0,1)]),((0,0,-1),[(0,0,0),(0,1,0),(1,1,0),(1,0,0)])]

def voxmesh(v, axes, scale, anchor, target=(0,0,0), repaint=None):
    p={q[:3]:q[3] for q in v};verts=[]; rgba=[];ix=[]
    a=[abs(t)-1 for t in axes]; signs=[1 if t>0 else -1 for t in axes]; inversions=sum(x>y for i,x in enumerate(a) for y in a[i+1:]);flip=((-1)**inversions)*math.prod(signs)<0
    if isinstance(scale,(float,int)):scale=[scale]*3
    if repaint is None: repaint={}
    for (x,y,z),c in p.items():
        col=repaint.get(c,palette[c-1][:3]);
        for (nx,ny,nz),quad in faces:
            if (x+nx,y+ny,z+nz) in p: continue
            n=len(verts)
            for dx,dy,dz in quad:
                v=(x+dx,y+dy,z+dz); verts.append(tuple(round(((v[j]-anchor[j])*s*scale[i]+target[i])*S16) for i,(j,s) in enumerate(zip(a,signs))));rgba.append(col)
            ix.extend([n,n+2,n+1,n,n+3,n+2] if flip else [n,n+1,n+2,n,n+2,n+3]);
    return ['rgb',pack(verts,'hhh'),pack(rgba,'BBB'),pack([(i,) for i in ix],'H')]

weapons=[
 ('fmKnife','손칼','Tool - Knife',(-2,-3,1),(.038,.041,.035),(.5,1.5,1.5)),
 ('fmHammer','대장장이 망치','Tool - Hammer',(-2,-3,1),(.047,.047,.044),(.5,3.5,2.9)),
 ('fmAxe','벌목 손도끼','Tool - Axe',(-2,-3,1),(.041,.047,.045),(.5,4.5,2.9)),
 ('fmShovel','야전 삽','Tool - Shovel',(-2,-3,1),(.05,.049,.041),(.5,2.5,2.7)),
 ('fmBroom','빗자루','Tool - Broom',(-2,-3,1),(.043,.033,.044),(.5,3.5,17.9)),
 ('fmBow','나무 활 (장식용)','Weapon - Bow',(1,3,-2),(.044,.034,.041),(.5,5.5,7.8)),
 ('fmTorch','횃불','Light - Player Torch',(1,3,-2),.040,(1,2,1.8)),
 ('fmHoe','괭이','Tool - Hoe',(-2,-3,1),(.030,.030,.030),(.5,2,2)),
 ('fmPickaxe2','날 곡괭이','Tool - Pickaxe',(-2,-3,1),(.045,.045,.045),(.5,2,2)),
 ('fmFishingPole','낚싯대','Tool - Fishing Pole',(-3,-2,1),(.032,.032,.032),(.5,2,.5)),
]
for i,label,name,axes,s,anchor in weapons:
    v=voxname[name]
    if i=='fmBow':
        v=[*v,*[(0,0,z,52) for z in range(1,15)]] # simple voxel bowstring for the original bow
    mods[i]=[voxmesh(v,axes,s,anchor,target=(0,.006,0))]
    info(i,'weapon',label,MEDIEVAL,'Models.vox / '+name,'오른손용으로 축·크기 조정'+(' 및 시위 추가; 원거리 동작은 없음' if i=='fmBow' else ''))

# Convert a separate archery target board to a usable left forearm shield.
name='Training - Range Target Target';i='fmTargetShield'
mods[i]=[voxmesh(voxname[name],(-2,3,1),(.026,.030,.029),(7,1,6.5))]
info(i,'shield','표적판 방패',MEDIEVAL,'Models.vox / '+name,'표적판만 분리, 왼팔 방패로 개조')
# The melee target board is smaller and rounder; same conversion as a forearm shield.
name='Training - Melee Target Target';i='fmMeleeShield'
mods[i]=[voxmesh(voxname[name],(-2,3,1),(.030,.042,.036),(7.5,1,3.5))]
info(i,'shield','근접 표적판 방패',MEDIEVAL,'Models.vox / '+name,'표적판만 분리, 왼팔 방패로 개조')

# Turn the armor-table display objects into small armor plating, not full costumes.
name='Crafting - Table - Armor - Chest';i='fmBreastplate';v=voxname[name]
mods[i]=[voxmesh(v,(1,2,3),(.034,.038,.020),(6,5,0),target=(0,.287,.138),repaint={33:(159,163,169),34:(155,160,165),35:(132,143,158)})]
info(i,'torso','공방 흉갑 조각',MEDIEVAL,'Models.vox / '+name,'가슴 앞판으로 개조, 기본 가죽 갑옷과 결합')
name='Crafting - Table - Armor - Leggings';i='fmGreaves';v=voxname[name]
mods[i]=[voxmesh(v,(1,2,3),(.022,.026,.019),(3,4,0),target=(0,-.22,.101),repaint={33:(159,163,169),34:(155,160,165),35:(132,143,158)})]
info(i,'legs','공방 정강이 덧판',MEDIEVAL,'Models.vox / '+name,'정강이 앞 덧판으로 개조, 기본 바지와 결합')

for i,label,name,axes,s,anchor,socket in [
 ('fmScroll','묶은 두루마리','Decoration - Bookshelf - Scroll - Variant3',(2,3,1),.014,(2.5,2.5,8.5),'back'),
 ('fmLedger','낡은 기록 장부','Decoration - Bookshelf - Book - Variant1',(1,2,3),.013,(7.5,10.5,1.5),'back'),
 ('fmBook','펼친 여행 일지','Decoration - Bookshelf - Book - Variant7',(1,2,3),.009,(14,10.5,1.5),'back'),
 ('fmPouch','천 보급 주머니','Decoration - Flour Bag',(1,2,3),.008,(11,8,3.5),'back'),
 ('fmLetter','전령 표식','Player - Mailbox - Mail Indicator',(1,3,2),.017,(4.5,.5,3.5),'chest'),
 ('fmFlourSack','밀가루 자루','Decoration - Flour Bag - Standing Closed',(1,2,3),.009,(13,7.5,7),'back'),
 ('fmBucket','양동이','Decoration - Bucket',(1,2,3),.022,(3,3.5,4.5),'belt'),
]:
    mods[i]=[voxmesh(voxname[name],axes,s,anchor)]
    info(i,'extra',label,MEDIEVAL,'Models.vox / '+name,'착용 장식으로 크기 조정',socket)

for label,file,socket,maxdim,rx,ry,rz,dy in [
 ('던전 랜턴','lantern','belt',.26,0,.20,0,0),
 ('푸른 물약','potion_blue','belt',.20,0,.1,0,0),
 ('초록 물약','potion_green','belt',.20,0,.1,0,0),
 ('보라 물약','potion_purple','belt',.20,0,.1,0,0),
 ('붉은 물약','potion_red','belt',.20,0,.1,0,0),
 ('봉인 두루마리','scroll','back',.28,0,0,.66,0),
 ('열쇠 장식','key','chest',.17,math.pi/2,0,-.75,0),
 ('보석 브로치','gem','chest',.117,0,0,0,0),
 ('동전 보급낭','sack_coins','back',.22,0,.15,0,0),
 ('던전 왕관','crown','head',.36,0,0,0,.41),
 ('붉은 깃발','banner_red','back',.62,0,0,0,0),
 ('푸른 깃발','banner_blue','back',.62,0,0,0,0),
 ('책 더미','book_stack','back',.26,0,.1,0,0),
  ]:
    j,b=glb(dungeon/(file+'.glb')); assert j['nodes']==[{'name':file,'mesh':0}]
    i='zd'+''.join(q.capitalize() for q in file.split('_'))
    def accessory(pts,dy=dy):
        _,_,c,w=dims(pts);s=maxdim/max(w);out=[]
        for pt in pts:
            x,y,z=[(p-t)*s for p,t in zip(pt,c)]
            y,z=y*math.cos(rx)-z*math.sin(rx),y*math.sin(rx)+z*math.cos(rx)
            x,z=x*math.cos(ry)+z*math.sin(ry),-x*math.sin(ry)+z*math.cos(ry)
            x,y=x*math.cos(rz)-y*math.sin(rz),x*math.sin(rz)+y*math.cos(rz)
            out.append((x,y+dy,z))
        return out,False
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],accessory)]
    info(i,'extra',label,DUNGEON,file+'.glb','원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정',socket)

# --- Voxel Chibi Adventurers (free tier, CC0): hats, weapons, shields, packs.
# Chibi scale is 1 voxel = 0.1 m, front faces +Z, pivot at the bottom (y min = 0),
# one unskinned mesh per GLB sharing a single palette texture.
def chibiglb(file):
    j,b=glb(chibi/(file+'.glb')); assert j['nodes']==[{'name':file,'mesh':0}]
    return j,b

def scaled_centered(pts, maxdim, rx=0, ry=0, rz=0, dy=0):
    _,_,c,w=dims(pts);s=maxdim/max(w);out=[]
    for pt in pts:
        x,y,z=[(p-t)*s for p,t in zip(pt,c)]
        y,z=y*math.cos(rx)-z*math.sin(rx),y*math.sin(rx)+z*math.cos(rx)
        x,z=x*math.cos(ry)+z*math.sin(ry),-x*math.sin(ry)+z*math.cos(ry)
        x,y=x*math.cos(rz)-y*math.sin(rz),x*math.sin(rz)+y*math.cos(rz)
        out.append((x,y+dy,z))
    return out,False

# Hats ride the head pivot as 'head'-socket decorations, so they stack on any head.
for i,label,file,tw,yb in [
 ('zaHatCrown','치비 왕관','crown',.36,.295),
 ('zaHatAntler','뿔 왕관','antler_crown',.50,.275),
 ('zaHatHood','천 두건','cloth_hood',.44,-.01),
 ('zaHatCowboy','카우보이 모자','cowboy_hat',.52,.34),
 ('zaHatGreatHelm','큰 투구','great_helm',.40,-.04),
 ('zaHatJester','광대 모자','jester_hat',.46,.30),
 ('zaHatMiner','광부 헬멧','miner_helmet',.40,.20),
 ('zaHatPlague','역병의사 모자','plague_hat',.54,.315),
 ('zaHatSamurai','사무라이 투구','samurai_helmet',.46,.16),
 ('zaHatStraw','밀짚모자','straw_hat',.56,.34),
 ('zaHatTricorn','삼각 모자','tricorn_hat',.50,.315),
 ('zaHatViking','바이킹 투구','viking_helmet',.42,.175),
 ('zaHatWinged','날개 투구','winged_helmet',.46,.175),
 ('zaHatWolf','늑대 두건','wolf_hood',.44,-.06),
]:
    j,b=chibiglb(file)
    def hat(pts,tw=tw,yb=yb):
        a,bb,c,w=dims(pts);f=tw/max(w[0],w[2])
        return [((x-c[0])*f,(y-a[1])*f+yb,(z-c[2])*f) for x,y,z in pts],False
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],hat)]
    info(i,'extra',label,CHIBI,file+'.glb','치비 모자를 기존 머리 위에 얹는 장식으로 크기·위치 조정','head')

# Weapons hang from the right hand grip like the Cube World tools: flip the
# source (blade-up) mesh so the blade points along -Y with the pommel at the hand.
for i,label,file,span in [
 ('zaBattleAxe','전투 도끼','battle_axe',.66),
 ('zaBeardedAxe','수염 도끼','bearded_axe',.62),
 ('zaBigWrench','큰 렌치','big_wrench',.55),
 ('zaBoStaff','봉','bo_staff',.95),
 ('zaCrossbow','석궁','crossbow',.55),
 ('zaCutlass','커틀러스','cutlass',.60),
 ('zaDruidStaff','드루이드 지팡이','druid_staff',.85),
 ('zaGreatsword','대검','greatsword',.85),
 ('zaKatana','카타나','katana',.70),
 ('zaLongbow','장궁','longbow',.70),
 ('zaLute','류트','lute',.55),
 ('zaMorningStar','모닝스타','morning_star',.55),
 ('zaOrbStaff','보주 지팡이','orb_staff',.80),
 ('zaScythe','낫','scythe',.85),
 ('zaSickle','소낫','sickle',.45),
 ('zaSkullStaff','해골 지팡이','skull_staff',.85),
 ('zaSpear2','치비 창','spear',.95),
 ('zaStarWand','별 지팡이','star_wand',.40),
 ('zaTrident','삼지창','trident',.90),
 ('zaWarHammer','전쟁 망치','war_hammer',.62),
]:
    j,b=chibiglb(file)
    if file=='crossbow':
        def wx(pts,span=span):
            pts2=[(x,z,-y) for x,y,z in pts] # length lies along Z; stand it up first
            f=span/dims(pts2)[3][1]
            return [(-x*f,-y*f+.05,z*f) for x,y,z in pts2],False
    else:
        def wx(pts,span=span):
            f=span/dims(pts)[3][1]
            return [(-x*f,-y*f+.03,z*f) for x,y,z in pts],False
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],wx)]
    info(i,'weapon',label,CHIBI,file+'.glb','치비 비율 원본, 오른손 장착에 맞게 크기·피벗 조정')

# Shields rotate so the plate faces outward (-X) on the left forearm.
for i,label,file,h in [
 ('zaShieldBuckler','치비 버클러','shield_buckler',.40),
 ('zaShieldKite','치비 연 방패','shield_kite',.58),
 ('zaShieldRound','치비 둥근 방패','shield_round',.50),
 ('zaShieldSun','태양 문양 방패','shield_sun',.52),
 ('zaShieldTower','치비 탑 방패','shield_tower',.66),
]:
    j,b=chibiglb(file)
    def shx(pts,h=h):
        a,bb,c,w=dims(pts);f=h/w[1]
        return [((z-c[2])*f,(y-c[1])*f,-(x-c[0])*f) for x,y,z in pts],False
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],shx)]
    info(i,'shield',label,CHIBI,file+'.glb','치비 비율 원본, 왼팔 방패로 크기·축 조정')

for i,label,file,socket,maxdim,rx,ry,rz,dy in [
 ('zaBackpack','모험가 배낭','adventurer_backpack','back',.34,0,0,0,0),
 ('zaCape','영웅 망토','hero_cape','back',.62,0,0,math.pi/2,-.24),
 ('zaWings','깃털 날개','feather_wings','back',.72,0,0,0,0),
 ('zaQuiver','화살통','quiver','back',.34,0,.25,0,0),
 ('zaScrollCase','두루마리 통','scroll_case','back',.34,0,.2,0,0),
 ('zaPotionRack','물약 걸이','potion_rack','back',.26,0,0,0,0),
 ('zaSpellBook','주문서','spell_book','back',.24,0,0,0,0),
 ('zaPotionFlask','물약 플라스크','potion_flask','belt',.18,0,0,0,0),
 ('zaAlchemyBomb','연금 폭탄','alchemy_bomb','belt',.18,0,0,0,0),
]:
    j,b=chibiglb(file)
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],lambda pts,m=maxdim,x=rx,y=ry,z=rz,d=dy:scaled_centered(pts,m,x,y,z,d))]
    info(i,'extra',label,CHIBI,file+'.glb','치비 비율 원본, 착용 장식에 맞게 크기·각도 조정',socket)

# --- 3rd expansion (2026-12-11): chibi hero bodies, remaining fantasy-tone
# chibi weapons/off-hands, a chibi lantern, and small medieval/dungeon pieces.
# Body parts: the pack README lists four heroes (knight, wizard, cleric,
# ranger) as the free sampler and marks the other ten Paid, while the bundled
# LICENSE.txt and the itch download footer declare the whole 158-model ZIP
# CC0 1.0. The user reviewed that conflict and decided (2026-12-11) to treat
# the download-level CC0 declaration as authoritative, so all 14 heroes ship.
for hero,ko in [('knight','치비 기사'),('wizard','치비 마법사'),('cleric','치비 성직자'),('ranger','치비 궁수'),('alchemist','치비 연금술사'),('engineer','치비 기술자'),('monk','치비 수도승'),('necromancer','치비 강령술사'),('ninja','치비 닌자'),('paladin','치비 성기사'),('rogue','치비 도적'),('samurai','치비 사무라이'),('shaman','치비 주술사'),('viking','치비 바이킹')]:
    i=f'za{hero.capitalize()}Head';j,b=chibiglb(f'{hero}__head')
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],lambda v:normalized(v,(.52,.42,.46),(0,.188,0)))]
    info(i,'head',f'{ko} 머리',CHIBI,f'{hero}__head.glb','치비 비율 원본(큰 머리), 목 피벗에 장착')
    i=f'za{hero.capitalize()}Torso';j,b=chibiglb(f'{hero}__torso')
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],lambda v:normalized(v,(.47,.52,.30),(0,.26,0)))]
    info(i,'torso',f'{ko} 몸통',CHIBI,f'{hero}__torso.glb','치비 비율 원본, Voxchar 몸통 치수에 맞춤')
    # Arms/legs pivot at the hand/foot (bottom) in the source: the bbox bottom
    # maps to the joint direction, so the shoulder/hip lands on the pivot as-is.
    i=f'za{hero.capitalize()}Arm';arr=[]
    for file in [f'{hero}__arm_r',f'{hero}__arm_l']:
        j,b=chibiglb(file)
        arr.append(uvmesh(j,b,j['meshes'][0]['primitives'][0],lambda v:normalized(v,(.16,.44,.18),(0,-.22,0))))
    mods[i]=arr
    info(i,'arms',f'{ko} 팔',CHIBI,f'{hero}__arm_r.glb + {hero}__arm_l.glb','두 팔 한 세트, 어깨가 관절에 오도록 치수 조정')
    i=f'za{hero.capitalize()}Leg';arr=[]
    for file in [f'{hero}__leg_r',f'{hero}__leg_l']:
        j,b=chibiglb(file)
        arr.append(uvmesh(j,b,j['meshes'][0]['primitives'][0],lambda v:normalized(v,(.18,.52,.21),(0,-.26,.012))))
    mods[i]=arr
    info(i,'legs',f'{ko} 다리',CHIBI,f'{hero}__leg_r.glb + {hero}__leg_l.glb','두 다리 한 세트, 엉덩이가 관절에 오도록 치수 조정')

# Remaining fantasy-tone hand gear. Guns stay out (tone); the lantern hangs on the belt.
for i,label,file,span in [
 ('zaFlangedMace','플랜지 메이스','flanged_mace',.55),
 ('zaKunai','쿠나이','kunai',.40),
 ('zaSword2','치비 검','sword',.62),
 ('zaTotemStaff','토템 지팡이','totem_staff',.85),
 ('zaTwinDaggers','쌍단도','twin_daggers',.42),
 ('zaShuriken','표창','shuriken',.34),
]:
    j,b=chibiglb(file)
    def wx2(pts,span=span):
        f=span/dims(pts)[3][1]
        return [(-x*f,-y*f+.03,z*f) for x,y,z in pts],False
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],wx2)]
    info(i,'weapon',label,CHIBI,file+'.glb','치비 비율 원본, 오른손 장착에 맞게 크기·피벗 조정')
# The spyglass lies along Z like the crossbow; stand it up first.
j,b=chibiglb('spyglass')
def wspy(pts):
    pts2=[(x,z,-y) for x,y,z in pts]
    f=.38/dims(pts2)[3][1]
    return [(-x*f,-y*f+.05,z*f) for x,y,z in pts2],False
mods['zaSpyglass']=[uvmesh(j,b,j['meshes'][0]['primitives'][0],wspy)]
info('zaSpyglass','weapon','망원경',CHIBI,'spyglass.glb','치비 비율 원본, 오른손 장착에 맞게 크기·피벗 조정')
# Torches burn up from the hand, not down like a blade.
j,b=chibiglb('torch')
def wtorch(pts):
    f=.42/dims(pts)[3][1]
    return [(-x*f,y*f-.10,z*f) for x,y,z in pts],False
mods['zaTorch']=[uvmesh(j,b,j['meshes'][0]['primitives'][0],wtorch)]
info('zaTorch','weapon','치비 횃불',CHIBI,'torch.glb','불꽃이 손 위로 오도록 방향 조정')
j,b=chibiglb('lantern')
mods['zaLantern']=[uvmesh(j,b,j['meshes'][0]['primitives'][0],lambda pts:scaled_centered(pts,.24))]
info('zaLantern','extra','치비 랜턴',CHIBI,'lantern.glb','치비 비율 원본, 허리 소켓용 크기 조정','belt')

# Medieval tableware and dungeon relics as small worn extras.
i='fmMug';name='Decoration - Table - Mug'
mods[i]=[voxmesh(voxname[name],(1,2,3),.012,(3.5,2.5,3.5))]
info(i,'extra','맥주 잔',MEDIEVAL,'Models.vox / '+name,'착용 장식으로 크기 조정','belt')
for i,label,file,socket,maxdim,ry in [
 ('zdGoblet','성배','goblet','belt',.17,0),
 ('zdIdol','던전 우상','idol','back',.26,.15),
]:
    j,b=glb(dungeon/(file+'.glb')); assert j['nodes']==[{'name':file,'mesh':0}]
    mods[i]=[uvmesh(j,b,j['meshes'][0]['primitives'][0],lambda pts,m=maxdim,y=ry:scaled_centered(pts,m,0,y,0,0))]
    info(i,'extra',label,DUNGEON,file+'.glb','원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정',socket)

# Ensure display order groups by role, with cloth options first, then tools.
for name,ob in [('voxel-module-index',register),('voxel-module-data',{'meshes':mods,'textures':{k:v for k,v in textures.items() if any(row[0]==k for module in mods.values() for row in module)}})]:
    (root/'lib'/f'{name}.js').write_text('// Generated by tools/build-library-modules.py. See docs/voxel-module-sources.md.\nexport default '+json.dumps(ob,ensure_ascii=False,separators=(',',':'))+';\n')
for slot in ['head','torso','arms','legs','weapon','shield','extra']:
    print(slot,sum(v['slot']==slot for v in register.values()))
