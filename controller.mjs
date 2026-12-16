import {clamp,sin,cos,smooth,PI,TAU,mix,add,mul,sub,screen} from './geometry.mjs'
import {step,dt,change} from './dynamics.mjs'
import {bend} from './course.mjs'
import {rows,setupText,modeNames} from './instruments.mjs'
import {pcm} from './cockpit.mjs'
export function controller(e,u,audio,note){
 function tune(sign){
  let j=u.setup??0
  if(e.mode!==2)return note('Select Track with the red dial first')
  if(j<4)e.damp[j]=clamp(e.damp[j]+sign,-4,4)
  else if(j<6)e.ptv[j-4]=clamp(e.ptv[j-4]+sign,-4,4)
  else if(j===6){e.esc=(e.esc+3+sign)%3;e.tc=clamp(e.tc,-2*e.esc,2*e.esc)}
  else if(!e.esc)return note('Switch stability to Dynamic or Off first')
  else e.tc=clamp(e.tc+sign,-2*e.esc,2*e.esc)
  note(rows[j]+'  ·  '+setupText(e,j))
 }
 function touch(x,y,cam){
  let dir=add(mul(cam.n,-1),add(mul(cam.r,(x/innerWidth-.5)*cam.aspect*cam.span/cam.d),mul(cam.u,(.5-y/innerHeight)*cam.span/cam.d)))
  let w=add(cam.eye,mul(dir,(pcm[0]-cam.eye[0])/dir[0]))
  let a=clamp(.5-(w[2]-pcm[2])/.262,0,.999),b=.5-(w[1]-pcm[1])/.118
  if(!e.run)return note('Turn the ignition to wake the display')
  if(b<.175){u.page=Math.floor(4*a);u.setup=u.page===1&&e.mode===2?u.setup??0:null;return}
  if(!u.page&&b>.39)return act(b<.59?'mode':b<.77?'exhaust':'lift')
  if(u.page===1){
   if(e.mode!==2){e.mode=2;u.setup=0;note('Track  ·  Chassis unlocked');return}
   if(b<.51)u.setup=((u.setup??0)+(a<.5?7:1))%8
   else tune(a<.5?-1:1)
  }else if(u.page===2){if(a<.5)act('chrono');else{e.ticking=false;e.watch=0;note('Stopwatch reset')}}
  else if(u.page===3)u.track=true
 }
 function act(k,sign=1){
  u.dirty=true;u.update=true
  if(k!=='gas'&&k!=='horn'&&k!=='brake')audio.click(k==='left'||k==='right'?176:k==='start'?289:k==='up'||k==='down'?841:624)
  if(k==='left'||k==='right'){
   if(e.speed>.1)return note('Stop before opening a door')
   let i=+(k==='right');e.door[i]=1-e.door[i];note((i?'Passenger':'Driver')+' door '+(e.door[i]?'open':'closed'));return
  }
  if(k==='start'){
   if(e.speed>.25)return note('Come to a stop before turning off the engine')
   e.run=!e.run;e.start=e.time;e.gear=0;e.drs=0;e.manual=false
   if(e.run&&!audio.enabled&&!u.muted)audio.enable(true).then(u.soundUI)
   if(!e.run){e.ind=0;e.horn=false;e.lights=false;u.setup=null}
   return note(e.run?'Ignition on  ·  Neutral':'Ignition off')
  }
  if(k==='chrono'){e.ticking=!e.ticking;u.page=2;return note(e.ticking?'Chrono running':'Chrono paused')}
  if(k==='hazard'){e.hazard=!e.hazard;return note('Hazards '+(e.hazard?'on':'off'))}
  if(k==='horn'){e.horn=true;if(!audio.enabled&&!u.muted)audio.enable(true).then(u.soundUI);return}
  if(k==='brake'){u.brake=1;e.drs=0;return}
  if(!e.run)return note('Turn the left-hand ignition first  ·  I')
  switch(k){
   case 'gas':u.gas=1;break
   case 'selector':
    if(e.door.some(Boolean)||e.left+e.right>.04)return note('Close both doors first')
    if(e.manual&&e.gear){e.manual=false;note('Automatic shifting')}
    else if(e.gear&&e.speed>.3){e.manual=true;note('Manual  ·  Use the paddles')}
    else if(change(e,e.gear?0:1))note(e.gear?'Drive  ·  Hold Accelerate or W':'Neutral')
    break
   case 'up':case 'down':
    if(!change(e,e.gear+(k==='up'?1:-1),true))return note('Shift unavailable')
    note(e.gear?'Manual  ·  Gear '+e.gear:'Neutral')
    break
   case 'mode':e.mode=(e.mode+3+sign)%3;u.setup=null;if(e.mode!==2){e.drs=0;u.page=0}
    note(modeNames[e.mode]+(e.mode===2?'  ·  Chassis unlocked':''));break
   case 'pasm':case 'ptv':case 'tc':{
    if(e.mode!==2)return note('Select Track with the red drive mode dial')
    let j={pasm:0,ptv:4,tc:6}[k],count=j?2:4
    if(u.setup!=null&&u.setup>=j&&u.setup<j+count){if(sign<0)tune(-1);else u.setup=j+(u.setup+1-j)%count}
    else u.setup=j
    u.page=1;note(rows[u.setup]+'  ·  '+setupText(e,u.setup)+'  ·  Use + / −')
    break}
   case 'rotL':case 'rotR':if(u.setup!=null)tune(k==='rotL'?-1:1);else{u.page=(u.page+(k==='rotL'?3:1))%4;note(['Vehicle','Chassis','Chrono','Lap'][u.page])}break
   case 'drs':if(!e.drs&&(e.mode!==2||e.speed<85||Math.abs(e.steer)>.24||e.brake>.03))return note('DRS  ·  Track mode, straight, above 85 km/h')
    e.drs=1-e.drs;note(e.drs?'DRS open':'DRS closed');break
   case 'lights':case 'lift':case 'exhaust':
    if(k==='lift'&&e.speed>50)return note('Front lift unavailable at speed')
    e[k]=!e[k];note(({lights:'Headlamps',lift:'Front lift',exhaust:'Sport exhaust'})[k]+(e[k]?' on':' off'));break
   case 'indL':case 'indR':{let v=k==='indL'?1:-1;e.ind=e.ind===v?0:v;e.hazard=false;note(e.ind?(e.ind===1?'Left indicator':'Right indicator'):'Indicators off');break}
   case 'page':u.track=!u.track;u.setup=null;note(u.track?'Track screen':'Road screen');break
  }
 }
 function advance(){
  let was=e.gear,blink=e.time%1<.5
  const road=bend(e.distance+8),speed=e.speed/3.6
  const grip=e.mode===2?e.damp.reduce((a,b)=>a+b)/4:0
  const sensitivity=1+.022*(e.mode===2?e.ptv[e.throttle>.17?0:1]:0)
  e.steer+=dt*(8+grip*.31)*(clamp(-road*28+u.steer*.61,-.94,.94)*sensitivity-e.steer)
  u.lateral=clamp(u.lateral+dt*(u.steer*speed*.105-.85*u.lateral),-2.95,2.95)
  let safe=Math.sqrt((11.3+grip*.14)/Math.max(.0001,Math.abs(bend(e.distance+speed*.68)),Math.abs(bend(e.distance+speed*1.35))*.87))*3.6
  let assist=u.guide&&e.gear&&!e.manual?clamp((e.speed-safe)/26)*.51:0
  step(e,u.gas,Math.max(u.brake,assist))
  if(e.speed>50)e.lift=false
  if(was!==e.gear&&e.gear)audio.click(730)
  if(blink!==(e.time%1<.5)&&(e.hazard||e.ind))audio.click(blink?833:590)
 }
 return {act,touch,advance,tune}
}
