import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {engine,Hz,dt,lapLength,change,step,ratios} from '../site/dynamics.mjs'
import {controller} from '../site/controller.mjs'
import {crank} from '../site/boxer.mjs'
import {build,transforms} from '../site/scene.mjs'
import {sector,bend,ribbon,bank,stations} from '../site/course.mjs'
import {camera,screen} from '../site/geometry.mjs'
import {pcm} from '../site/cockpit.mjs'
import {Voice} from '../site/sound.mjs'

const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)
function rig(){
 const e=engine(),ui={muted:true,lateral:0,gas:0,brake:0,guide:true,steer:0,page:0,setup:null}
 const c=controller(e,ui,{click(){},enabled:false},()=>{})
 const ticks=(n=240)=>{for(let i=0;i<n;i++)c.advance()}
 return {...c,e,ui,ticks}
}
const model=build()
test('Assembly has finite vertex data, valid index ranges, unique parts and true axle spacing',()=>{
 const {vertices:v,indices:f,parts:p}=model
 assert.equal(v.length%13,0);assert.ok(v.every(Number.isFinite))
 assert.ok(f.every(i=>i>=0&&i<v.length/13))
 assert.equal(new Set(p.map(x=>x.id)).size,p.length)
 assert.equal(p.reduce((n,x)=>n+x.count,0),f.length)
 assert.equal(p.filter(x=>x.piston).length,6)
 const w=p.filter(x=>x.wheel).map(x=>x.wheel)
 assert.equal(w.length,4);near(w[2][0]-w[0][0],2.457)
 near(w[1][2]-w[0][2],1.630);near(w[3][2]-w[2][2],1.582)
 assert.ok(p.some(x=>x.wing))
})
test('Interior targets are physical parts and the pedal rest stays still',()=>{
 const active=new Set(model.parts.filter(p=>p.group==='cab').map(p=>p.act))
 for(const k of 'start lights left right gas brake up down selector horn indL indR pasm ptv tc mode drs chrono page pcm hazard exhaust lift rotL rotR'.split(' '))assert.ok(active.has(k),k)
 const e=engine(),view=()=>new Map(transforms(model,{e,inside:true}).map(({p,matrix})=>[p.id,matrix]))
 const before=view()
 e.brake=1;e.left=.9;e.steer=.6;e.run=true
 const after=view()
 assert.ok(before.has('footrest'));assert.deepEqual(before.get('footrest'),after.get('footrest'))
 for(const id of ['key-brake','key-start','key-left','rim'])assert.notDeepEqual(before.get(id),after.get(id),id)
})
test('Every engine pose is finite, including airborne flow markers and exploded parts',()=>{
 for(const s of [{aero:true,time:3},{motor:true,angle:5,explode:1},{race:true,distance:56,drs:1},{inside:true,e:engine()}]){
  const list=transforms(model,s)
  assert.ok(list.length);assert.ok(list.every(v=>v.matrix.length===16&&v.matrix.every(Number.isFinite)))
 }
 for(let bank of [1,-1])for(let i=0;i<3;i++){
  const a=-i*2*Math.PI/3
  near(Math.abs(crank(a,i,bank).crown-crank(a+Math.PI,i,bank).crown),.0815)
 }
})
test('Ignition, warm-up, immediate door lockout and manual gear limits',()=>{
 const {act,ticks,e}=rig()
 assert.equal(change(e,1),false)
 act('start');ticks(480);near(e.rpm,950,20)
 for(const door of ['left','right']){
  act(door);act('up');ticks();act('selector');assert.equal(e.gear,0)
  act(door);ticks()
 }
 act('selector');ticks();assert.equal(e.gear,1)
 act('up');ticks();assert.ok(e.manual);assert.equal(e.gear,2)
 assert.equal(change(e,8),false);e.speed=180
 assert.equal(change(e,1),false)
 act('start');act('right');assert.ok(e.run);assert.equal(e.door[1],0)
 e.speed=0;act('start');ticks(720);near(e.rpm,0,1);assert.equal(e.gear,0)
})
test('Track mode, dial ranges, DRS and braking reset',()=>{
 const {act,ticks,e,ui,tune}=rig()
 act('start');ticks();act('pasm');assert.equal(ui.setup,null)
 act('mode');act('mode');act('pasm');assert.equal(ui.setup,0)
 for(let i=0;i<7;i++)tune(1)
 assert.equal(e.damp[0],4)
 act('ptv');tune(-1);assert.equal(e.ptv[0],-1)
 act('tc');tune(1);act('tc');tune(1);assert.equal(e.tc,1)
 act('drs');assert.equal(e.drs,0)
 e.speed=104;act('drs');ticks(120);assert.ok(e.flap>.95)
 act('brake');ticks(100);assert.ok(!e.drs&&e.flap<0&&e.speed<100)
})
test('Keyed lamps, indicators, horn, raised front and sport exhaust',()=>{
 const {e,act,ticks}=rig()
 act('start');act('indL');assert.equal(e.ind,1)
 act('indR');assert.equal(e.ind,-1)
 act('indR');assert.equal(e.ind,0)
 for(const k of ['lights','hazard','exhaust','lift']){act(k);assert.ok(e[k])}
 e.speed=51;ticks(1);assert.equal(e.lift,false)
 e.speed=0;act('horn');assert.ok(e.horn);act('start');assert.ok(!e.lights&&!e.horn)
})
test('Project touchscreen taps into four PCM pages, adjust chassis and time a second',()=>{
 const {e,ui,ticks,touch,act}=rig()
 globalThis.innerWidth=1366;globalThis.innerHeight=768
 const c=camera({at:pcm,az:1.55,el:.25,span:.265,lens:1.78},innerWidth/innerHeight)
 function tap(u,v){
  let [x,y]=screen(c,[pcm[0],pcm[1]+(.5-v)*.118,pcm[2]+(.5-u)*.262])
  touch(x*innerWidth,y*innerHeight,c)
 }
 tap(.39,.1);assert.equal(ui.page,0)
 act('start');tap(.39,.1);assert.equal(ui.page,1)
 tap(.55,.65);tap(.82,.66);assert.equal(e.damp[0],1)
 tap(.62,.1);tap(.28,.8);ticks();tap(.28,.8);ticks();near(e.watch,1)
 tap(.81,.8);near(e.watch,0)
 tap(.86,.07);assert.equal(ui.page,3);tap(.45,.7);assert.equal(ui.track,true)
 tap(.11,.1);assert.equal(ui.page,0)
})
test('Course wraps on the bridge and projects forward and reverse views without jumps',()=>{
 assert.equal(stations.length,32);assert.equal(sector(lapLength),sector(0))
 assert.equal(sector(-10),'Döttinger Höhe');assert.equal(sector(13074),'Karussell')
 assert.ok(bank(13074)>.3)
 for(let x=-17;x<lapLength;x+=161.3){
  near(bend(x),bend(x+lapLength))
  for(let sign of [1,-1]){
   const rows=ribbon(x,Math.floor(x/4)*4,sign)
   for(let j=-10;j<=49;j++)assert.ok(rows[j].every(Number.isFinite))
  }
 }
})
test('Full guided lap from a standing start, including seven speeds and timer rollover',t=>{
 assert.equal(Hz,240)
 const {act,e,advance,ticks}=rig()
 act('start');ticks(320);act('selector');act('gas')
 const seen=new Set(),sections=new Set()
 let max=0,time100=null,braked=false
 for(let i=0;i<Hz*650&&!e.trip;i++){
  advance();max=Math.max(max,e.speed);seen.add(e.gear)
  if(time100===null&&e.speed>=100)time100=i*dt
  if(e.brake>.09)braked=true
  if(i%24===0)sections.add(sector(e.distance))
  assert.ok(e.rpm<=9000&&e.rpm>=0&&e.speed>=0&&e.speed<=296)
 }
 assert.equal(seen.size,7);assert.equal(sections.size,stations.length)
 assert.ok(braked&&e.oil>90&&e.fuel<56)
 assert.equal(e.trip,1);assert.equal(e.lap,0);assert.ok(e.best>300&&e.best<600)
 assert.ok(e.distance>=lapLength&&e.distance<lapLength+.4)
 near(time100,3.2,.15);near(max,296,.5)
 t.diagnostic('0–100 in '+time100.toFixed(3)+' s, '+max+' km/h, simulated lap '+e.best.toFixed(3)+' s')
})
test('Sample-rate voice responds to startup, high load, a shift and overrun',()=>{
 const a=new Voice(48000)
 let peak=0,sum=0
 for(const [rpm,load,cut] of [[1100,.03,0],[8600,.97,0],[6820,.13,.09],[5900,.01,0]]){
  a.target({rpm,load,cut,speed:57,run:true,exhaust:true})
  for(let j=0;j<12000;j++){let v=a.sample();sum+=v*v;peak=Math.max(peak,Math.abs(v))}
 }
 assert.ok(Number.isFinite(sum)&&sum>10&&peak>.1&&peak<=1)
})
test('Film manifest resolves to a fast-start MP4 and the static site depends on local assets',()=>{
 const list=JSON.parse(fs.readFileSync('site/film/list.json'))
 const movie=Buffer.concat(list.map((p,i)=>{
  assert.equal(p,'film/p'+String(i).padStart(3,'0'))
  return fs.readFileSync('site/'+p)
 }))
 assert.equal(movie.toString('ascii',4,8),'ftyp')
 assert.ok(movie.indexOf('moov')>0&&movie.indexOf('moov')<movie.indexOf('mdat'))
 for(const p of ['livery.png','canopy.webp','inter-400.ttf','inter-700.ttf','OFL.txt'])assert.ok(fs.statSync('site/'+p).size>500)
})

test('The cutaway follows six charges, four half-speed cams and twelve valve pairs',()=>{
 const cut=angle=>transforms(model,{motor:true,section:true,cut:true,angle})
 const a=cut(0),b=cut(2*Math.PI),c=cut(4*Math.PI)
 const select=(items,attr)=>items.filter(x=>x.p[attr])
 assert.equal(select(a,'charge').length,6)
 assert.equal(select(a,'cam').length,4)
 assert.equal(select(a,'valve').length,12)
 assert.ok(!a.some(x=>x.p.outer))
 for(const p of select(a,'cam')){
  const matrix=items=>items.find(x=>x.p.id===p.p.id).matrix
  near(matrix(a)[5],-matrix(b)[5])
  matrix(a).forEach((v,i)=>near(v,matrix(c)[i]))
 }
 for(const p of select(a,'charge'))assert.ok(!b.some(x=>x.p.id===p.p.id))
})
test('Separating the case leaves the crank in place and the two inspection filters are independent',()=>{
 const split=(explode,subset)=>transforms(model,{motor:true,section:true,explode,subset})
 const y=(id,x)=>split(x).find(o=>o.p.id===id).matrix[13]
 near(y('case',1)-y('case',0),.388)
 near(y('shaft',1),y('shaft',0))
 assert.equal(split(0,'valves').length,16)
 assert.equal(split(0,'rotor').filter(x=>x.p.piston).length,6)
 assert.equal(split(0,'valves').filter(x=>x.p.piston).length,0)
})
test('The pedal has its own moving geometry, the stand retracts and bench load affects engine speed',()=>{
 const run=resistance=>{
  const e=Object.assign(engine(),{run:true,resistance})
  for(let i=0;i<720;i++)step(e,1)
  return e
 }
 const e=run(.17)
 assert.ok(e.rpm>7500&&e.rpm<9001)
 assert.ok(run(.75).rpm<e.rpm)
 const pedal=e=>transforms(model,{pedalOnly:true,pedal:true,e})
 assert.equal(pedal(e).length,2)
 const gas=e=>pedal(e).find(x=>x.p.act==='gas').matrix
 assert.notDeepEqual(gas(engine()),gas(e))
 assert.ok(transforms(model,{motor:true,bench:1}).some(x=>x.p.id==='stand'))
 assert.ok(!transforms(model,{source:true,bench:0}).some(x=>x.p.id==='stand'))
})
test('Film telemetry and rear rig span a 90-second edit with four gears in the take',async()=>{
 const {take,fps,cross,trackEnd,end,match}=await import('../film/timing.mjs')
 const tr=take()
 assert.equal(tr.length,Hz*90)
 assert.deepEqual([fps*cross,fps*(trackEnd-cross),fps*(end-trackEnd)],[4470,750,180])
 assert.equal(tr[46*Hz].run,false)
 assert.ok(tr[48*Hz].run&&tr[51.9*Hz].rpm>7000)
 assert.ok(tr[60*Hz].gear>=3&&tr[cross*Hz].speed>100)
 near(match.az,Math.PI/2)
 const rig=camera(match,16/9)
 assert.ok(rig.eye[0]>2.5)
 near(rig.eye[2],0)
 assert.deepEqual([...new Set(tr.map(x=>x.gear))].sort(),[0,1,2,3,4])
 assert.equal(ratios.length-1,7)
})
