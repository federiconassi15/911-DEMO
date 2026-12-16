import {engine,step,change,dt} from '../site/dynamics.mjs'
import {build,transforms} from '../site/scene.mjs'
import {camera,PI,T,RY,RZ,RX,M,mm,add,cos,sin,ease,smooth,mix,lerp} from '../site/geometry.mjs'
import fs from 'node:fs'
const where='work/race/',model=build(false),fps=Number(process.argv[2]||30),duration=36
fs.writeFileSync(where+'carV',model.vertices);fs.writeFileSync(where+'carI',model.indices)
let e=engine(),trace=[]
for(let i=0;i<duration*240;i++){
 const t=i/240-18
 if(i===240*6){e.run=true;e.start=e.time;e.mode=2}
 if(i===240*16)change(e,1)
 let throttle=t<-2?.59*smooth(t,-10.51,-10.26)*(1-smooth(t,-10.21,-10.09))+.9*smooth(t,-8.71,-8.26)*(1-smooth(t,-8.17,-7.77))+.824*smooth(t,-4.75,-4.31)*(1-smooth(t,-3.97,-3.58)):1
 let brake=.81*smooth(t,6.12,6.34)*(1-smooth(t,7.49,7.72))+.49*smooth(t,11.06,11.4)*(1-smooth(t,11.76,12.07))
 if(i===240*21||i===240*31)e.drs=1
 trace.push({...e});step(e,throttle,brake)
}
fs.writeFileSync(where+'trace.json',JSON.stringify(trace.map(({rpm,gear,speed,load,cut,brake,distance,run})=>[rpm,gear,speed,load,cut,brake,distance,+run])))
let origin=trace[18*240].distance
const road=s=>1.78*sin(s/57-.21)+.76*sin(s/39+.9)
function cameraAt(i){
 let t=i/fps-18,car=trace[Math.round(i*240/fps)],s=car.distance-origin,y=road(s)*smooth(t,-.6,2.36),lens,at,az,el,span,shift,shutter=.54,section
 const c=(n,p,a,b,h,l,dx=0,dy=0)=>{section=n;at=p;az=a;el=b;span=h;lens=l;shift=[dx,dy]}
 if(t<-14.5){
 let u=(t+18)/3.5
 c(0,[-1.987+.09*u,.647,.644-.08*u],-1.09-.32*u,.49-.362*u,.468+.246*u,2.09,.151-.36*u,-.05)
 }else if(t<-11.36){
 let u=(t+14.5)/3.14
 c(1,[1.986,.978+.14*u,.289-.44*u],1.036+.66*u,.29+.108*u,1.279-.242*u,2.73)
 }else if(t<-9.03){
 let u=(t+11.36)/2.33
 c(2,[-1.27+.322*u,.4,.806],-.41+.695*u,.038+.187*u,.804+.206*u,2.91)
 }else if(t<-6.8){
 let u=(t+9.03)/2.23
 c(3,[-.03,.633,0],-1.24+.51*u,.581-.42*u,3.164+.073*u,2.37,0,-.015)
 }else if(t<4.96){
 const u=Math.min(1,(t+6.8)/6.64),k=ease(u,.046,1.0),j=smooth(t,-.15,4.96)
 c(4,lerp([-.045,.659,0],[.602,.715,0],k-j*.92),mix(-.635,PI/2,u*.265+.735*smooth(u))-.71*j+.012*sin(t*2.7)*j,
 .128+.24*sin(u*PI)*Math.max(0,1-smooth(u,.57,.97))-.064*k+.219*j,3.32+.31*sin(u*PI)-.82*k+.975*j,2.54-.83*k+.213*j,0,-.04-.005*k+.026*j)
 if(t>-.16){az=PI/2-.746*j+.012*sin(t*2.7)*j;span=2.50+.975*j;el=.064+.156*j;at=[.602-.61*j,.715-.065*j,0];lens=1.71+.216*j}
 }else if(t<8.03){
 let u=(t-4.96)/3.07
 c(5,[-.32+.277*u,.544,0],-.163-1.091*u,.059+.08*u,3.39-.78*u,2.23+.46*u,.046-u*.065,-.015)
 }else if(t<10.7){
 let u=(t-8.03)/2.67
 c(6,[-1.32+.17*u,.56,.873],.405+.226*u,.119+.118*u,1.19+.23*u,1.9,-.009,-.071)
 }else if(t<14.06){
 let u=(t-10.7)/3.36
 c(7,[.01,.636,0],-1.59-.904*u,.11+.46*u,2.68+1.02*u,2.37,.036,-.006)
 }else{
 let u=(t-14.06)/3.94
 c(8,[.293,.502,0],PI/2+.496*(1-smooth(u,0,.473)),.078+.231*u,2.61+.84*u+4.19*smooth(u,.245,1.09),1.852+.894*u,0,-.108+.09*u)
 }
 let j=smooth(t,-.81,1.3),p=sin(43*t+.8*sin(t*19))+.58*cos(t*71)+.38*sin(t*77)
 el+=j*(.00084*p+.0017*sin(t*5.4));az+=j*(.0005*sin(t*78)+.0023*cos(t*4.86))
 at=add(at,[.005*p*j,.0029*j*p,.005*j*sin(24*t)])
 let cam=camera({at,az,el,span,shift,lens},16/9)
 const vp=cam.vp,near=cam.near=Math.max(.086,cam.near)
 for(let i=0;i<4;i++)vp[4*i+2]=vp[4*i+3]*(1450+near)/(1450-near)-(i===3?2*1450*near/(1450-near):0)
 return {t,s,y,shutter,cam,lens,fps,vel:car.speed/3.6,gear:car.gear,rpm:car.rpm,pos:car.distance,section}
}
console.log('Floor crossing',origin,'m')
const fd=fs.openSync(where+'frames','w')
let prev
for(let f=0;f<duration*fps;f++){
 const v=cameraAt(f),{t,s,y,shutter,vel}=v,e=trace[Math.round(f*240/fps)],old=prev?.section===v.section?prev:{...v,s:v.s-v.vel/fps}
 v.prev=M(old.cam.vp,T(old.s-s,0,y-old.y));v.frame=f
 const yaw=(road(s+1)-road(s-1))*.5*smooth(t,-.39,1.61),j=smooth(t,-2,.59)
 const chassis=M(RY(yaw),T(0,j*(.003*sin(t*27)+.0015*sin(t*83)),0),RZ((e.brake*.02-e.load*.007+j*.0015*cos(30*t))*smooth(t,-2,-1)),RX(j*.017*sin(s/59-1.4)))
 v.items=transforms(model,{race:true,distance:e.distance,drs:e.flap}).map(({p,matrix})=>[p.start,p.count,p.wheel?shutter*vel/(fps*p.wheel[1]):0,0,mm(p.wheel||p.group==='brake'?RY(yaw):chassis,matrix)])
 fs.writeSync(fd,JSON.stringify(v)+'\n');prev=v
}
fs.closeSync(fd)
