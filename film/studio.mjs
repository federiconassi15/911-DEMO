// The studio and track share a physical rear-rig pose and one engine trace.
import fs from 'node:fs'
import {build,transforms} from '../site/scene.mjs'
import * as shader from '../site/shaders.mjs'
import {PI,lerp,sub,mul,sin,cos,ease,smooth,mix,clamp,camera,T,mm} from '../site/geometry.mjs'
import {take,fps,cross,match} from './timing.mjs'
const path='work/studio',m=build(),trace=take()
fs.mkdirSync(path,{recursive:true})
for(const key of ['vertices','indices'])fs.writeFileSync(path+'/'+key,m[key])
const fragment=shader.fragment.replace('fragColor=vec4(clamp(c,.013,1.),data.x);',
 'if(data.w < 5.) c=mix(c,vec3(.973,.972,.965),smoothstep(data.w-.85,data.w+1.15,world.x));fragColor=vec4(clamp(c,.013,1.),data.x);')
fs.writeFileSync(path+'/shaders.json',JSON.stringify({...shader,fragment}))
const fd=fs.openSync(path+'/frames','w')
function expose(frame){
 const t=frame/fps,e=trace[frame*4],s={e:{...e,distance:0},angle:e.angle}
 let cam,dof=0,lift=0,release=0,sweep=9
 const shot=(at,az,el,span,lens=2.61,dx=0,dy=0)=>{cam={at,az,el,span,lens,shift:[dx,dy]}}
 const u=(a,b)=>clamp((t-a)/(b-a)),E=(a,b)=>ease(t,a,b),S=(a,b)=>smooth(t,a,b)
 const focus=[1.49,.445,0]
 if(t<2.6){
  const k=u(0,2.6)
  shot([-1,.654,0],-PI/2,.095+.092*k,2.73-.317*k,3.55,0,-.208)
  sweep=-3.52+7.61*(.62*S(0,1.9)+.38*u(0,1.9))
 }else if(t<6.5){
  const k=u(2.6,6.5)
  shot([-.114,.638,0],-1.153+.588*k,.318-.146*k,3.526-.328*k,2.79,0,-.162)
 }else if(t<9.5){
  const k=u(6.5,9.5)
  shot([2.054,1.248,.754-.225*k],.414+.859*k,.293-.041*k,.526-.144*k,2.774)
  s.drs=.9*E(7.18,7.88)*(1-E(8.63,9.33));dof=7
 }else if(t<12){
  const k=u(9.5,12),az=1.417+.284*k,el=.317-.092*k,lens=.861+.252*k
  let eye=[.163-.069*k,.918-.043*k,.323+.083*k]
  shot(sub(eye,mul([sin(az)*cos(el),sin(el),cos(az)*cos(el)],.54)),az,el,.54/lens,lens)
  s.inside=true;dof=3.5
 }else if(t<15.5){
  const k=u(12,15.5),q=S(13.13,15.26)
  release=E(12.88,14.85)
  shot([-1.30,.35,.92],.193+.67*k,.091+.21*k,.994-.407*q,2.775,-.11+.194*k,.026)
  dof=3
 }else if(t<22.5||t>=65&&t<72.1){
  const k=t<22.5?u(15.5,22.5):1-u(65,72.1)
  lift=ease(k,.211,.829);s.source=true
  let q=smooth(k,.092,1)
  shot(lerp([.075,.637,0],focus,q),.615+1.318*k,.169+.307*sin(PI*.893*k),3.49-2.352*q,2.56,.252*q,-.041+.043*q)
 }else if(t<26.54){
  const k=u(22.5,26.54)
  shot(focus,1.934+.928*k,.369-.073*k,1.143-.143*k,2.57,.344,0)
  s.motor=true
 }else if(t<33){
  const k=u(26.54,33)
  s.motor=true;s.explode=E(26.64,31.72)
  shot(focus,2.862+1.819*k,.296+.614*S(26.54,31.79),1+.738*s.explode,2.57,.344*(1-S(26.54,29.88)),.018)
 }else if(t<36){
  const k=u(33,36)
  s.motor=true;s.explode=1-E(32.97,35.9)
  shot([1.727,.443,.066],1.263+.737*k,.304-.209*k,.403-.137*k,2.31)
  dof=4
 }else if(t<43.5){
  const k=u(36,43.5),j=S(40.43,43.54)
  s.motor=true;s.cut=true;s.explode=0;s.angle=4*PI*u(36,40.73)+5.16*Math.max(0,t-40.73)
  shot([1.49,.431,0],-.119+.361*k+.893*j,1.195-.207*k-.441*j,.932-.35*j,2.32,0,.131*(1-j));dof=2*j
 }else if(t<50||t>=52.6&&t<65){
  let k=u(43.5,65),v=S(43.5,45.59)
  s.motor=true;s.cut=t>=56.34&&t<61.4;s.bench=S(43.5,44.82)
  const movement=.00094*sin(49*t)*S(47,47.5)
  let a=.325+1.885*k
  shot([1.51,.445-.102*v+movement,0],a,.48-.215*k,.9+.316*v,2.584,.347*v*(1-S(63,65))+.252*S(63,65),-.019)
  if(s.cut)shot([1.512,.426+movement,0],-.68+1.92*u(56.34,61.4),.892,1.086,2.312,.364,.023)
  if(t>63){
   let j=E(63,65);s.bench=1-j
   shot(lerp(cam.at,focus,j),mix(a,1.933,j),mix(cam.el,.32,j),mix(cam.span,1.138,j),2.56,cam.shift[0],-.019+.021*j)
  }
 }else if(t<52.6){
  let k=u(50,52.6);s.pedal=true
  shot([-.668,.329,.242],.801+.4*k,.306-.172*k,.303,2.42,.321,0)
 }else{
  let k=E(72.1,cross)
  shot(lerp([.075,.637,0],match.at,k),mix(.615,match.az,k),mix(.169,match.el,k),mix(3.49,match.span,k),mix(2.56,match.lens,k),0,mix(-.041,match.shift[1],k))
 }
 const c=camera(cam,16/9),items=[]
 for(let {p,alpha,hot,matrix} of transforms(m,s)){
  if(t>=50&&t<52.6&&p.act!=='gas'&&p.id!=='footplate')continue
  if(p.id==='wheel01'&&release>0)matrix=mm(T(-.849*release,.089*release,1.923*release),matrix)
  if(lift>0&&p.group!=='engine'){
   if(p.group==='shade')alpha*=1-smooth(lift,0,.45)
   else if(p.group==='wheels'||p.group==='brake')matrix=mm(T(0,0,Math.sign(p.center[2])*4.53*lift),matrix)
   else matrix=mm(T(0,3.28*lift,0),matrix)
   if(lift>.973||alpha<.004)continue
  }
  if(s.motor&&s.cut&&/^(feed|headers|liner|sump)/.test(p.id))continue
  items.push([p.start,p.count,alpha,hot,matrix])
 }
 let phase=4*PI*u(36,40.73),torque=Math.max(0,465-55*((e.rpm-6300)/3200)**2)*e.load
 const signals={phase,stroke:Math.floor(phase/PI),throttle:e.throttle,rpm:e.rpm,gear:e.gear,speed:e.speed,torque,kw:torque*e.rpm/9549}
 fs.writeSync(fd,JSON.stringify({frame,c,items,time:t,signals,dof,sweep})+'\n')
}
if(process.argv[2]==='check'){
 for(const t of [.86,2.1,2.68,5.67,7.2,9.2,10.38,12.4,13.69,15.28,16,18.42,19.7,21.6,24,27.7,30.6,32.4,33.2,35.7,36.3,39.2,42.85,44.5,47.88,51.58,54.15,57.22,60.9,62.55,66.2,68.12,69.58,71.88,73.25,74.48])expose(Math.round(t*fps))
}else for(let i=Number(process.argv[3]||0);i<Number(process.argv[4]||cross*fps);i+=Number(process.argv[2]||1))expose(i)
fs.closeSync(fd)
