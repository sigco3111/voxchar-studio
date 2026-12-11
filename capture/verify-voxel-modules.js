import assert from 'node:assert/strict';
import http from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { VOXEL_MODULES, PRESETS, normalizeSpec, decodeSpec, encodeSpec,  } from '../lib/spec.js';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const SHOTS=resolve(ROOT,'capture/shots/voxel');
mkdirSync(SHOTS,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.woff2':'font/woff2','.ogg':'audio/ogg'};
const srv=http.createServer(async (req,res)=>{
  try {
    let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(p.endsWith('/'))p+='index.html';
    p=resolve(ROOT,'.'+p);
    if(!p.startsWith(ROOT+sep))throw new Error('outside');
    const content=await readFile(p);res.writeHead(200,{'content-type':mime[extname(p)]||'application/octet-stream'});res.end(content);
  } catch {res.writeHead(404).end();}
});
await new Promise(done=>srv.listen(0,'127.0.0.1',done));
const BASE=`http://127.0.0.1:${srv.address().port}`;
async function shot(page,path){for(let a=0;a<3;a++){try{await page.screenshot({path,captureBeyondViewport:false});return;}catch(e){if(a===2)throw e;await new Promise(r=>setTimeout(r,2000));}}}
const B=await puppeteer.launch({executablePath:process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync),headless:true,protocolTimeout:25000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars']});
const errors=[];
async function page(url,width=1180,height=810){
  const p=await B.newPage();p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(`${r.status()} ${r.url()}`);});
  await p.setViewport({width,height});await p.goto(BASE+url,{waitUntil:'domcontentloaded'});await p.waitForFunction('window.__ready === true');return p;
}
const variants=[
  {name:'폐광 경비대',head:'cwSkeletonArmor',torso:'fmBreastplate',legs:'fmGreaves',arms:'plate',weapon:'cwAxeStone',shield:'fmTargetShield',extras:['zdLantern','fmScroll','zdKey']},
  {name:'고블린 약제사',head:'cwGoblinHead',torso:'cwGoblinBody',legs:'cwGoblinLeg',arms:'cwGoblinArm',weapon:'fmHammer',shield:'none',extras:['fmPouch','zdPotionRed','zdGem']},
  {name:'설산 탐사자',head:'cwYetiHead',torso:'cwYetiBody',legs:'cwYetiLeg',arms:'cwYetiArm',weapon:'cwPickaxeDiamond',shield:'none',extras:['fmBook','zdPotionBlue','fmLetter']},
  {name:'지하 서고의 마법사',head:'cwWizardHead',torso:'cwWizardBody',legs:'cwWizardLeg',arms:'cwWizardArm',weapon:'fmTorch',shield:'none',extras:['fmLedger','zdPotionPurple','zdGem']},
  {name:'무덤 방랑자',head:'cwSkeletonHead',torso:'cwSkeletonBody',legs:'cwSkeletonLeg',arms:'cwSkeletonArm',weapon:'cwSwordStone',shield:'fmTargetShield',extras:['zdScroll','zdPotionGreen']},
  {name:'잿빛 파수꾼',head:'cwDemonHead',torso:'cwDemonBody',legs:'cwDemonLeg',arms:'cwDemonArm',weapon:'fmAxe',shield:'none',extras:['zdSackCoins','zdLantern']},
  {name:'묘지 수문장',head:'cwZombieHead',torso:'cwZombieBody',legs:'cwZombieLeg',arms:'cwZombieArm',weapon:'cwShovelWood',shield:'none',extras:['fmBook','zdPotionRed']},
  {name:'거인 산적',head:'cwGiantHead',torso:'cwGiantBody',legs:'cwGiantLeg',arms:'cwGiantArm',weapon:'zaBattleAxe',shield:'zaShieldTower',extras:['zaHatViking','zdBannerRed','fmBucket']},
  {name:'치비 모험가',head:'hair',torso:'tunic',legs:'trousers',arms:'cloth',weapon:'zaKatana',shield:'zaShieldBuckler',extras:['zaHatStraw','zaCape','zaPotionFlask']},
  {name:'룬 갑옷 경비병',head:'zaPaladinHead',torso:'zlArmourChestplate',legs:'zaPaladinLeg',arms:'zaPaladinArm',weapon:'zlSwordRuneblade',shield:'zlShieldHeater',extras:['zlHelmetNasal','zlArrowBundle','zlFireFlask']},
  {name:'어인 창병',head:'zmFishfolkHead',torso:'zmFishfolkTorso',legs:'zmFishfolkLegs',arms:'zmFishfolkArms',weapon:'zlHalberd',shield:'none',extras:['zlAmuletFang']},
  {name:'모자 쓴 해골',head:'osSkull',torso:'osRibcage',legs:'osBoneLegs',arms:'osBoneArms',weapon:'osSword',shield:'osShield',extras:['osHat','osBreastplate']},
  {name:'바시티 탐험가',head:'jm07Head',torso:'jm07Torso',legs:'jm06Legs',arms:'jm07Arms',weapon:'none',shield:'none',extras:[]},
  {name:'긴 머리 탐험가',head:'jm01Head',torso:'jm01Torso',legs:'jm01Legs',arms:'jm01Arms',weapon:'none',shield:'none',extras:[]},
  {name:'공포 기사',head:'zmDreadKnightHead',torso:'zmDreadKnightTorso',legs:'zmDreadKnightLegs',arms:'zmDreadKnightArms',weapon:'zlSwordFlamberge',shield:'zlShieldTower',extras:[]},
  {name:'블록 로봇',head:'kbRobotHead',torso:'kbRobotTorso',arms:'plate',legs:'trousers',weapon:'none',shield:'none',extras:[]},
  {name:'왕관 쓴 왕',head:'qmKingHead',torso:'qmKingTorso',arms:'plate',legs:'fmGreaves',weapon:'mwSword',shield:'none',extras:[]},
  {name:'보라 모자 마녀',head:'qwWitchHead',torso:'qwWitchTorso',arms:'cloth',legs:'trousers',weapon:'none',shield:'none',extras:[]},
  {name:'슈퍼히어로 정비공',head:'ubMaleHead',torso:'qmWorkerTorso',arms:'leather',legs:'trousers',weapon:'none',shield:'none',extras:[]},
  {name:'십자 기사',head:'qkHelm3',torso:'qrWarriorTorso',arms:'plate',legs:'fmGreaves',weapon:'mwSword',shield:'none',extras:[]},
  {name:'뿔 투구 검사',head:'lsHorned',torso:'qoRangerTorsoM',arms:'leather',legs:'trousers',weapon:'mwSword',shield:'none',extras:[]},
  {name:'황무지 좀비',head:'qzBasicHead',torso:'qrRogueTorso',arms:'cwZombieArm',legs:'trousers',weapon:'none',shield:'none',extras:[]},
  {name:'사이버 방호 로봇',head:'qcRobotHead',torso:'qcRunnerTorso',arms:'plate',legs:'fmGreaves',weapon:'none',shield:'none',extras:[]},
];
const build=({name,...parts})=>normalizeSpec({...PRESETS.militia,name,parts:{...PRESETS.militia.parts,...parts}});
const clips=['idle','walk','run','jump','thrust','smash','charge','bow','cast','slash','uppercut','throw','whirlwind','shieldbash','kick','block','hit','die','greet','wave','cheer','dance','stagger','sleep'];
const checks=[];
const check=(name, detail)=>{checks.push([name, detail]);console.log('PASS',name,detail ?? '');};
try {
  const previousCodes=(await readFile(resolve(ROOT,'docs/voxel-example-codes.txt'),'utf8')).split(/\r?\n/).filter(s=>s.startsWith('eyJ'));
  assert.ok(previousCodes.length>0);
  for (const code of previousCodes) assert.equal(encodeSpec(decodeSpec(code)),code);
  check('기존 외형 코드 재인코딩 동일', `${previousCodes.length}종`);
  const ed=await page('/editor/');
  const demo=variants[0];
  for(const [slot,id] of Object.entries(demo).filter(([k])=>k!=='name'&&k!=='extras'&&k!=='arms')){
    const desired=await ed.evaluate((id)=>[...document.querySelectorAll('.library-select')].find(s=>[...s.options].some(o=>o.value===id))?.getAttribute('aria-label'),id);
    assert.ok(desired);await ed.select(`select[aria-label="${desired}"]`,id);
  }
  for(const id of ['zdPotionBlue','zdLantern','zdKey','fmScroll']) {
    const label={belt:'허리',back:'등',chest:'가슴'}[VOXEL_MODULES[id].socket];await ed.select(`select[aria-label="장식: ${label}"]`,id);
  }
  const fromEditor=await ed.evaluate(()=>window.__slots()[0]);
  assert.equal(fromEditor.parts.head,demo.head);assert.equal(fromEditor.parts.weapon,demo.weapon);assert.equal(fromEditor.parts.shield,demo.shield);
  assert.ok(fromEditor.parts.extras.includes('zdLantern'));assert.ok(!fromEditor.parts.extras.includes('zdPotionBlue'));
  check('제작기 UI 선택/장식 동위치 교체');
  await ed.evaluate(name=>window.__rename(0,name),demo.name);
  await ed.click('#btn-code-issue');const code=await ed.$eval('#code-box',x=>x.value);assert.equal(decodeSpec(code).name,demo.name);
  await ed.reload();await ed.waitForFunction('window.__ready === true');assert.equal(await ed.evaluate(()=>window.__getCode(0)),code);await ed.evaluate(()=>document.querySelector('#panel').scrollTop=0);
  await ed.screenshot({path:resolve(SHOTS,'studio-ui.png')});
  check('새 코드 발급 및 새로 고침 후 유지');
  await ed.close();
  const arena=await page('/examples/arena-reuse/');
  await arena.$eval('#code-box',(x,v)=>x.value=v,code);await arena.click('#btn-load');
  assert.equal(await arena.evaluate(()=>window.__getCode()),code);
  assert.deepEqual(await arena.evaluate(()=>window.__spec().parts),decodeSpec(code).parts);
  check('별도 연습장 UI에 붙여넣은 코드 및 파츠 일치');
  await arena.screenshot({path:resolve(SHOTS,'arena-code.png')});
  await arena.$eval('#code-box',x=>x.value='unreadable');await arena.click('#btn-load');
  assert.equal(await arena.evaluate(()=>window.__getCode()),code);assert.match(await arena.$eval('#status',x=>x.textContent),/실패/);
  check('깨진 코드 시 기존 캐릭터 유지 및 오류 표시');
  await arena.close();

  let studio=await page('/editor/?capture=1&mode=preview&slot=0&motion=idle&solo=1&face=0&cam=0.52,0.14,3.07,0.94',880,730);
  let ap=await page('/examples/arena-reuse/?capture=1&motion=idle&cam=0.87,0.14,3.07,0.94',880,730);
  const browserStats=await studio.evaluate(async ({ids,clips})=>{
    const {buildCharacter,CLIPS}=await import('/lib/voxchar.js');
    const {encodeSpec,decodeSpec,normalizeSpec,PRESETS,VOXEL_MODULES}=await import('/lib/spec.js');
    const {Vector3, Box3}=await import('/vendor/three.module.js');
    const counts={};let frames=0,vertices=0;const failures=[];
    for(const id of ids){
      const {slot}=VOXEL_MODULES[id], isExtra=slot==='extra';
      const spec=normalizeSpec({...PRESETS.militia,parts:{...PRESETS.militia.parts,...(isExtra?{extras:[id]}:{[slot]:id})}});
      const code=encodeSpec(spec);
      const rig=buildCharacter(normalizeSpec(decodeSpec(code)));
      let seen=0; let longest=0;
      rig.root.traverse(n=>{if(n.name.startsWith(`voxel-module:${id}:`)){
        seen++;const p=n.geometry.attributes.position;vertices+=p.count; if(!p.count||!n.material||!n.geometry.index.count||Array.from(p.array).some(f=>!Number.isFinite(f)))failures.push(id);
        longest=Math.max(longest,n.geometry.boundingSphere.radius*2);
      }});
      if(seen!==(['arms','legs'].includes(slot)?2:1)||longest<.035||longest>1.1)failures.push(`${id} geometry: ${seen} / ${longest}`);
      counts[slot]=(counts[slot]||0)+1;
      for(const m of clips){
        for(let k=0;k<=20;k++){
          CLIPS[m](rig,k/20);rig.root.updateMatrixWorld(true);frames++;
          const box=new Box3().setFromObject(rig.root), size=box.getSize(new Vector3());
          if(size.toArray().some(t=>!Number.isFinite(t)||t<=0||t>4))failures.push(`${id} ${m} ${k}`);
        }
      }
    }
    return {counts,frames,vertices,failures};
  },{ids:Object.keys(VOXEL_MODULES),clips});
  assert.deepEqual(browserStats.failures,[]);
  check(`등록된 각 파츠의 메시 및 ${clips.length}개 클립 21지점 검사`,`${Object.keys(VOXEL_MODULES).length}종 / ${browserStats.frames} 포즈`);

  // heavy pose evaluation can wedge the swiftshader renderer; reopen pages for clean screenshots
  await studio.close();await ap.close();
  studio=await page('/editor/?capture=1&mode=preview&slot=0&motion=idle&solo=1&face=0&cam=0.52,0.14,3.07,0.94',880,730);
  ap=await page('/examples/arena-reuse/?capture=1&motion=idle&cam=0.87,0.14,3.07,0.94',880,730);

  for(const [i,v] of variants.entries()){
    const spec=build(v),vCode=encodeSpec(spec);
    await studio.evaluate(c=>{window.__loadCode(0,c);window.__setPreview(0,'idle');window.__setTime(.24);},vCode);
    await ap.evaluate(c=>{window.__loadCode(c);window.__setMotion('idle');window.__setTime(.24);},vCode);
    assert.equal(await studio.evaluate(()=>window.__getCode(0)),await ap.evaluate(()=>window.__getCode()));
    for(const [m,t] of (i===0 ? [['walk',.29],['smash',.48],['hit',.46],['charge',.37],['thrust',.53]] : i>=15 ? [['walk',.27],['slash',.38]] : [])){
      await studio.evaluate(([m,t])=>{window.__setPreview(0,m);window.__setTime(t);},[m,t]);
      await ap.evaluate(([m,t])=>{window.__setMotion(m);window.__setTime(t);},[m,t]);
    }
    await studio.evaluate(()=>{window.__setPreview(0,'idle');window.__setTime(.24);});
    if(i>=9) await ap.evaluate(m=>{window.__setMotion(m);window.__setTime(.30);},i===9?'slash':'walk');
  }
  check(`조합 코드 ${variants.length}종에서 편집기와 연습장 동일, 8개 신규 조합의 걷기·베기 렌더`);
  const show=encodeSpec(build(variants[0]));
  await studio.evaluate(c=>{window.__loadCode(0,c);window.__setPreview(0,'walk');window.__setTime(.23);},show);
  if(process.env.VOXEL_ALL_SHOTS==='1') await shot(studio,resolve(SHOTS,'studio-walk.png'));
  await ap.evaluate(c=>{window.__loadCode(c);window.__setMotion('walk');window.__setTime(.23);},show);
  if(process.env.VOXEL_ALL_SHOTS==='1') await shot(ap,resolve(SHOTS,'arena-walk.png'));
  await ap.evaluate(()=>{window.__setCam(.92,.13,3.45,1.03);window.__setMotion('smash');window.__setTime(.54);});
  if(process.env.VOXEL_ALL_SHOTS==='1') await shot(ap,resolve(SHOTS,'arena-smash.png'));
  await ap.evaluate(()=>{window.__setCam(Math.PI+.87,.11,2.5,.87);window.__setMotion('idle');window.__setTime(.24);});
  if(process.env.VOXEL_ALL_SHOTS==='1') await shot(ap,resolve(SHOTS,'arena-rear.png'));
  await studio.close();await ap.close();
  assert.deepEqual(errors,[]);check('브라우저 JS/HTTP 오류 없음');
  await writeFile(resolve(SHOTS,'report.json'),JSON.stringify({checks,browserStats},null,2)+'\n');
  await writeFile(resolve(SHOTS,'example-codes.txt'),variants.map(v=>v.name+'\n'+encodeSpec(build(v))).join('\n\n')+'\n');
} finally {await B.close();srv.close();}
