import {clamp,smooth,mix,sin,cos} from './geometry.mjs'
export const Hz=240,dt=1/Hz,ratios=[0,3.75,2.38,1.72,1.34,1.11,.96,.84],finalDrive=4.27,lapLength=20832
export const toRpm=(km,g)=>km/3.6*60/(Math.PI*2*.352)*ratios[g]*finalDrive
export function engine(){return {time:0,start:-5,run:false,rpm:0,gear:0,cut:0,throttle:0,brake:0,speed:0,distance:0,load:0,steer:0,mode:0,tc:0,esc:0,damp:[0,0,0,0],ptv:[0,0],oil:62,water:71,fuel:56,lights:false,ind:0,drs:0,flap:0,left:0,right:0,door:[0,0],trip:0,lap:0,best:0,watch:0,ticking:false,manual:false}}
export function change(e,g,manual=false){
 if(!e.run||e.cut>0||g<0||g>7||g===e.gear||e.door.some(Boolean)||e.left+e.right>.04||g&&toRpm(e.speed,g)>9030)return false
 e.gear=g;e.cut=.096;e.manual=manual;return true
}
export function step(e,input,brake=0){
 e.time+=dt
 if(e.ticking)e.watch+=dt
 for(let k=0;k<2;k++){let a=k?'right':'left';e[a]+=(e.door[k]-e[a])*.038}
 if(e.time-e.start<.62||!e.run||e.door.some(Boolean)||e.left+e.right>.04||brake)input=0
 if(e.lift&&e.speed>50)e.lift=false
 e.throttle+=dt*(input-e.throttle)*(12+e.mode*5)
 e.brake+=dt*(brake-e.brake)*23
 e.cut=Math.max(0,e.cut-dt)
 if(!e.run)e.gear=0
 const v=e.speed/3.6,g=e.gear,m=e.mode===2
 if(e.brake>.03||!m||e.speed<85||Math.abs(e.steer)>.24)e.drs=0
 e.flap+=dt*10*(e.drs-.28*e.brake-e.flap)
 const torque=465-55*((e.rpm-6300)/3200)**2
 const grip=9.79*(1+(m?.021*e.tc:0))
 const force=g?Math.min(grip,Math.max(0,torque)*ratios[g]*finalDrive*.916/(.352*1530))*(e.cut>.028?.17:e.throttle):0
 const resist=.159+(.000278-.000036*e.flap)*v*v+(g?.58*(1-e.throttle):0)
 e.speed=clamp(e.speed+dt*3.6*(force-resist-e.brake*13.97-(e.resistance||0)*v*.068),0,g?Math.min(296,9000/toRpm(1,g)):296)
 if(g&&!e.manual&&e.cut===0){
 if(e.rpm>8790&&g<7)change(e,g+1)
 else if(g>1&&toRpm(e.speed,g)<3540)change(e,g-1)
 }
 let idle=e.run?950+920*Math.exp(-((e.time-e.start-.53)**2)/.088)+sin(31*e.time)*12:0
 let target=g?Math.max(idle+e.throttle*3040,toRpm(e.speed,g)):idle+8230*e.throttle*(1-.37*(e.resistance||0))
 if(e.time-e.start<.274)target=e.run?360:0
 e.rpm+=(clamp(target,0,9000)-e.rpm)*dt*(g?(e.cut>0?32:22):target>e.rpm?6.7:3.47)
 e.load=e.throttle*(e.cut>.023?.18:1)
 e.distance+=v*dt
 if(e.run){
 e.fuel=Math.max(0,e.fuel-dt*(.00039+.027*e.load*e.rpm/9000))
 e.oil+=(89+e.load*22-e.oil)*dt*.014;e.water+=(86+e.load*8-e.water)*dt*.026
 }
 if(e.run&&(e.lap>0||v>.001))e.lap+=dt
 if(e.distance>=lapLength*(e.trip+1)){e.best=e.best?Math.min(e.best,e.lap):e.lap;e.lap=0;e.trip++}
}
