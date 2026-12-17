import {build,transforms} from '../site/scene.mjs'
import {camera,PI,T,RY,RZ,RX,M,mm,add,cos,sin,smooth,lerp} from '../site/geometry.mjs'
import {take,fps,cross,trackEnd,match} from './timing.mjs'
import fs from 'node:fs'
const where='work/race/',model=build(false),trace=take()
fs.mkdirSync(where,{recursive:true})
fs.writeFileSync(where+'carV',model.vertices)
fs.writeFileSync(where+'carI',model.indices)
fs.writeFileSync(where+'trace.json',JSON.stringify(trace.map(({rpm,gear,speed,load,cut,brake,distance,run})=>[rpm,gear,speed,load,cut,brake,distance,+run])))
const origin=trace[cross*240].distance-49
const road=s=>1.51*sin(s/57-.21)+.59*sin(s/39+.9)
function cameraAt(i){
 let t=i/fps,car=trace[cross*240+i*4],s=car.distance-origin,y=road(s)*smooth(t,0,.92),lens,at,az,el,span,shift,shutter=.505,section
 const c=(n,p,a,b,h,l,dx=0,dy=0)=>{section=n;at=p;az=a;el=b;span=h;lens=l;shift=[dx,dy]}
 let j=smooth(t,.01,.68)
 if(t<4.8){
   let u=t/4.8,k=smooth(t,.02,3.98)
   c(0,lerp(match.at,[.034,.671,0],k),match.az-.61*(.7*u*u+.3*u)+.021*sin(2.12*t)*j,
     match.el+.154*k+.046*sin(t*1.52)*j,match.span+1.246*k+.169*sin(t*1.06),match.lens-.293*k,-.079*k,match.shift[1]+.085*k)
 }else if(t<7.6){
   let u=(t-4.8)/2.8
   c(1,[-.112-.103*u,.61,0],-.087-.967*u,.045+.147*u,3.364-.638*u,2.1+.643*u,-.009+.078*u,-.041+.008*u)
   shutter=.656
 }else if(t<9.5){
   let u=(t-7.6)/1.9
   c(2,[-1.31,.731,-.851],1.853+.094*u,.161-.055*u,1.874,.885,.027,-.078)
 }else{
   let u=(t-9.5)/3
   const gap=1.74+1.612*Math.log(1+Math.exp((u-.223)*49.5))+.61*u
   c(3,[0,.626,0],PI/2+.24/(.5+gap),.025+.132/(1+.24*gap),2.24+gap/6.56,6.53,0,-.077)
   shutter=.475
 }
 let q=j*(t>9.5?.24:t>=7.6?1.26:.73)
 let p=sin(43*t+.8*sin(t*19))+.58*cos(t*71)+.38*sin(t*101)
 el+=q*(.00085*p+.0017*sin(t*5.4));az+=q*(.0005*sin(t*78)+.0023*cos(t*4.86))
 at=add(at,[.005*p*q,.0029*q*p,.005*q*sin(24*t)])
 let cam=camera({at,az,el,span,shift,lens},16/9)
 const vp=cam.vp,near=cam.near=Math.max(.086,cam.near)
 for(let i=0;i<4;i++)vp[4*i+2]=vp[4*i+3]*(1450+near)/(1450-near)-(i===3?2*1450*near/(1450-near):0)
 return {t,s,y,shutter,cam,lens,fps,vel:car.speed/3.6,gear:car.gear,rpm:car.rpm,pos:car.distance,section}
}
const fd=fs.openSync(where+'frames','w')
let prev
for(let f=0;f<(trackEnd-cross)*fps;f++){
 const v=cameraAt(f),{t,s,y,shutter,vel}=v,e=trace[cross*240+f*4],old=prev?.section===v.section?prev:{...v,s:v.s-v.vel/fps}
 v.prev=M(old.cam.vp,T(old.s-s,0,y-old.y));v.frame=f
 const yaw=(road(s+1)-road(s-1))*.5*smooth(t,0,.42),j=smooth(t,0,.37)
 const chassis=M(RY(yaw),T(0,j*(.003*sin(t*27)+.0015*sin(t*83)),0),RZ((e.brake*.02-e.load*.007+.0015*cos(30*t))*j),RX(j*.017*sin(s/59-1.4)))
 v.items=transforms(model,{race:true,distance:e.distance,drs:e.flap}).map(({p,matrix})=>[p.start,p.count,p.wheel?shutter*vel/(fps*p.wheel[1]):0,0,mm(p.wheel||p.group==='brake'?RY(yaw):chassis,matrix)])
 fs.writeSync(fd,JSON.stringify(v)+'\n');prev=v
}
fs.closeSync(fd)
