import {count,packed} from './visibility.mjs'
import {boxer,motorPose,traces} from './boxer.mjs'
import {Mesh,T,I,M,spline,RZ,RX,RY,pivot,mm,clamp,sin,cos} from './geometry.mjs'
import {cockpit,hub,tilt,ignition} from './cockpit.mjs'
import {body} from './body.mjs'
export function build(baked=true){
 let g=new Mesh()
 body(g)
 if(baked&&g.vertices.length===count*13){
  const occ=atob(packed),v=g.vertices
  for(let i=0,k=0;i<count;i++,k+=13){
   let f=(occ.charCodeAt(i>>1)>>(4*(i&1))&15)/15
   if([4,5,6,7].includes(v[k+10]))continue
   const factor=.506+.494*f**.71
   for(let j=6;j<9;j++)v[k+j]*=factor
  }
 }
 cockpit(g)
 boxer(g);traces(g)
 return g.finish()
}
export function transforms(mesh,s={}){
 let a=[]
 for(let p of mesh.parts){
  if(p.group==='air'){
   if(!s.aero)continue
   let matrix=p.pulse?T(...spline(p.pulse,((s.time||0)*.62+1+p.offset)%1)):I
   a.push({p,matrix,alpha:p.pulse?1:.64,hot:0});continue
  }
  if(p.group==='engine'){
   if(!s.source&&!s.motor)continue
   if((s.cut&&p.outer)||(s.solo&&s.solo!==p.id)||s.hide?.has(p.id))continue
   a.push({p,matrix:motorPose(p,s),alpha:1,hot:p.id===s.select||p.id===s.hover?1:0});continue
  }
  if(s.motor)continue
  if(s.race&&p.group==='cab')continue
  if(s.inside&&!s.travel&&s.cpu&&['wing','uprights','quarter-1','quarter1','nose'].includes(p.id)&&s.view!=='cage'&&s.forward)continue
  if(s.inside&&!s.travel&&['wheels','brake','shade'].includes(p.group))continue
  if(s.inside&&!s.travel&&/^(facade|signal|lights|blades|headlamp|flow|tail|shadow)/.test(p.id))continue
  const e=s.e||s
  let matrix=I,alpha=1,hot=0
  if(p.dial){
   let count=({mode:e.mode,tc:e.tc+e.esc,pasm:e.damp?.reduce((a,b)=>a+b,0),ptv:e.ptv?.reduce((a,b)=>a+b,0)})[p.act]||0
   matrix=M(pivot(hub,RZ(tilt)),pivot([hub[0]+p.dial[0],hub[1]+p.dial[1],hub[2]+p.dial[2]],RX(-count*.31)),pivot(hub,RZ(-tilt)))
  }
  if(p.wheelInput)matrix=mm(pivot(hub,M(RZ(tilt),RX(e.steer||0),RZ(-tilt))),matrix)
  if(p.act==='start')matrix=pivot(ignition,RX(e.run?-.86:0))
  if(p.act==='lights')matrix=pivot(p.center,RX(e.lights?-.78:0))
  if(p.act==='selector')matrix=pivot([-.199,.475,0],RZ(e.gear?-.26:0))
  if(p.act==='gas'||p.act==='brake')matrix=pivot([-.668,.265,.242],RZ((p.act==='gas'?e.throttle:e.brake)*.4||0))
  if(p.act==='indL'||p.act==='indR')matrix=T(0,(e.ind||0)*.021,0)
  if(p.act&&p.act===s.pressed)matrix=mm(T(p.act==='up'||p.act==='down'?.014:-.004,0,0),matrix)
  if(p.act&&p.act===s.hover)hot=1
  if(p.act==='lift'&&e.lift||p.act==='exhaust'&&e.exhaust||p.act==='drs'&&e.drs||p.act==='hazard'&&e.hazard)hot=1
  if(p.lamp==='lights'&&s.e&&!e.lights&&!e.run)alpha=.72
  if(p.lamp&&p.lamp!=='lights'&&s.e&&(!e.hazard&&e.ind!==p.lamp||e.time%1>.5))continue
  if(p.door)matrix=pivot([-.79,.48,.785*p.door],RY(-p.door*(p.door>0?e.left||0:e.right||0)))
  if(p.wing)matrix=pivot([2.07,1.282,0],RZ(-.465*(s.drs??e.flap??0)))
  if(p.wheel)matrix=pivot(p.wheel,RZ((e.distance||0)/p.wheel[1]))
  if(!s.e&&p.lamp&&p.lamp!=='lights'&&s.ind!==p.lamp)continue
  if(p.glass){if(s.inside)continue;alpha=.675}
  if(p.group==='shade'){if(s.inside||s.race)continue;alpha=.74}
  if(s.e?.lift&&p.group==='body')matrix=mm(pivot([1.157,.366,0],RZ(-.018)),matrix)
  a.push({p,matrix,alpha,hot})
 }
 return a.sort((a,b)=>b.alpha-a.alpha)
}
