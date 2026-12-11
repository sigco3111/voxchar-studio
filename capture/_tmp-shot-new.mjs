import http from 'node:http';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import puppeteer from 'puppeteer-core';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const repo=ROOT;
mkdirSync(resolve(ROOT,'capture/newshots'),{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.woff2':'font/woff2','.ogg':'audio/ogg'};
const srv=http.createServer(async (req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p.endsWith('/'))p+='index.html';p=resolve(repo,'.'+p);if(!p.startsWith(repo+sep))throw 0;const c=await readFile(p);res.writeHead(200,{'content-type':mime[extname(p)]||'application/octet-stream'});res.end(c);}catch{res.writeHead(404).end();}});
await new Promise(d=>srv.listen(0,'127.0.0.1',d));
const BASE=`http://127.0.0.1:${srv.address().port}`;
const {PRESETS,normalizeSpec,encodeSpec}=await import(resolve(repo,'lib/spec.js'));
const defs=[
 ['거인 산적',{head:'cwGiantHead',torso:'cwGiantBody',legs:'cwGiantLeg',arms:'cwGiantArm',weapon:'zaBattleAxe',shield:'zaShieldTower',extras:['zaHatViking','zdBannerRed','fmBucket']}],
 ['치비 모험가',{head:'hair',torso:'tunic',legs:'trousers',arms:'cloth',weapon:'zaKatana',shield:'zaShieldBuckler',extras:['zaHatStraw','zaCape','zaPotionFlask']}],
];
const wanted=defs.map(([n,parts])=>[n,encodeSpec(normalizeSpec({...PRESETS.militia,name:n,parts:{...PRESETS.militia.parts,...parts}}))]);
const B=await puppeteer.launch({executablePath:['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync),headless:true,protocolTimeout:120000,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars']});
const p=await B.newPage();await p.setViewport({width:880,height:730});
await p.goto(BASE+'/editor/?capture=1&mode=preview&slot=0&motion=idle&solo=1&face=0&cam=0.52,0.14,3.07,0.94',{waitUntil:'domcontentloaded'});
await p.waitForFunction('window.__ready === true');
for(const [name,code] of wanted){
  await p.evaluate(c=>{window.__loadCode(0,c);window.__setPreview(0,'idle');window.__setTime(.24);},code);
  await p.screenshot({path:resolve(ROOT,'capture/newshots',name+'-front.png'),captureBeyondViewport:false});
  await p.evaluate(()=>{window.__setCam(Math.PI+.87,.11,2.5,.87);window.__setTime(.24);});
  await p.screenshot({path:resolve(ROOT,'capture/newshots',name+'-rear.png'),captureBeyondViewport:false});
  await p.evaluate(()=>{window.__setCam(0.52,.14,3.07,.94);window.__setPreview(0,'walk');window.__setTime(.29);});
  await p.screenshot({path:resolve(ROOT,'capture/newshots',name+'-walk.png'),captureBeyondViewport:false});
  console.log('done',name);
}
await B.close();srv.close();
