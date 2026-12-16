import {PI,TAU,rad,camera,screen,mul,add,sub,lerp,clamp,smooth,mix,pt,ease,sin,cos,spline} from './geometry.mjs'
import {build,transforms} from './scene.mjs'
import {display} from './display.mjs'
import {engine,dt} from './dynamics.mjs'
import {audioRig} from './sound.mjs'
import {software} from './software.mjs'
import {instruments,modeNames} from './instruments.mjs'
import {keyNames} from './cockpit.mjs'
import {sector} from './course.mjs'
import {route} from './road.mjs'
import {controller} from './controller.mjs'
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)]
const text=(id,t)=>{const a=$(id);if(a.textContent!==String(t))a.textContent=t}
const show=(id,on)=>{$(id).hidden=!on},press=(id,on)=>$(id).setAttribute('aria-pressed',String(on))
const view=$('view'),reduce=matchMedia('(prefers-reduced-motion: reduce)'),sound=audioRig()
const e=engine(),panel=document.createElement('canvas'),s={e,panel,motor:false,cut:true,angle:0,explode:0,hide:new Set(),time:0},ui={page:0,setup:null,track:false,dirty:true,update:true,gas:0,brake:0,steer:0,lateral:0,muted:false,guide:true,soundUI:()=>press('audio',sound.enabled)}
let mode=0,scene,model,vis=[],cam,lastTime=0,acc=0,timer,zoom=1,heading=0,tilt=0,goTime=0,transition,seatStart,seatTime=0
let viewFrom,lastPose,seat='driver',quiet=reduce.matches,turn=!quiet,spread=0,open=0,stream=true,lastDraw=0,lastGauge=0,lastUI=0,freeze=false
let lastWheel=-500,roll=0,gap=0,ready=false,focus=null,drag=null,hints=false,markerList=[],over=null
const controls=new Map(),paint=instruments(panel,e,ui)
const portrait=()=>innerWidth<=760&&innerHeight>530||innerWidth/innerHeight<=.8
const frame=()=>new Promise(requestAnimationFrame)
function notify(msg){clearTimeout(timer);text('status',msg);timer=setTimeout(()=>text('status',''),1890)}
const control=controller(e,ui,sound,notify)
function dirt(){ui.dirty=true}
function stopHold(){
 ui.gas=ui.brake=ui.steer=0;e.horn=false;s.pressed=null
 all('.pressed').forEach(b=>b.classList.remove('pressed'));dirt()
}
function hold(k,b,sign=1){
 s.pressed=k;control.act(k,sign);b?.classList.add('pressed')
 if(!['gas','brake','horn'].includes(k))setTimeout(()=>{if(s.pressed===k)s.pressed=null;b?.classList.remove('pressed');dirt()},165)
}
const angle=(a,b)=>a+Math.atan2(sin(b-a),cos(b-a))
function reset(){heading=tilt=0;zoom=1;focus=null;dirt()}
function frames(eye,az,el,lens,d=.54){
 return {at:sub(eye,mul([sin(az)*cos(el),sin(el),cos(az)*cos(el)],d)),az,el,lens,span:d/lens,shift:[0,0]}
}
const places={
 driver:[[.191,.964,.366],1.571,.292,.831],
 wheel:[[.075,.901,.366],1.571,.415,.862],
 ignition:[[-.104,.855,.558],1.786,.48,1.36],
 gauges:[[-.242,.845,.366],1.571,.367,.719],
 pcm:[[-.06,.799,.004],1.555,.25,1.78],
 pedals:[[.064,.515,.347],1.56,.248,1.29],
 gear:[[.084,.869,.075],1.792,.819,1.026],
 passenger:[[.182,1.028,-.362],2.026,.274,.669],
 cage:[[.019,1.019,.043],-1.42,.23,.525]
}
function fromSeat(which,az=0,el=0,z=1){
 let [eye,a,b,l]=places[which],ratio=innerWidth/innerHeight
 if(portrait())l=Math.min(l,ratio*({driver:1.04,wheel:.794,pcm:1.19,gauges:.47,ignition:1.53,gear:1.2,pedals:1.35}[which]||.72))
 let shake=which==='driver'&&!quiet&&!scene.cpu?e.speed*.000021:0
 return frames(add(eye,[0,shake*sin(e.time*26),0]),a+az,clamp(b+el+shake*.45*sin(e.time*31),-1.48,1.48),l*z)
}
function look(k){
 if(!places[k]||transition)return
 seatStart=lastPose;seatTime=performance.now();seat=k;$('seat').value=k;reset()
}
function exterior(k){
 const a=innerWidth/innerHeight,m=portrait(),short=innerHeight<=530
 const stage=(at,az,el,height,width,lens,dx,dy)=>({at,az,el,span:Math.max(height,width/a)*zoom,lens,shift:[dx,dy]})
 let def=stage([-.04,.66,0],-.683+heading,clamp(.188+tilt,-.025,1.39),short?3.865:3.54,m?5.23:6.19,2.52,0,m?.024:short?-.034:-.064)
 if(focus&&k===0)def=stage(...focus.slice(0,1),focus[1]+heading,clamp(focus[2]+tilt,-.05,1.3),focus[3],focus[4],2.41,0,-.065)
 if(k===1)def=stage([.209,.722,0],.624+heading,clamp(.202+tilt,-.05,1.33),3.12,m?6.79:9.19,2.62,m?0:.257,m?-.056:0)
 if(k===2)def=stage([1.51,.445,0],-.689+heading,clamp(.658+tilt,-1.34,1.495),1.094+.366*s.explode,m?1.435+.502*s.explode:2.17+.864*s.explode,2.63,m?0:.286,m?-.116:.016)
 return def
}
function blend(a,b,t){
 if(!a)return b
 return {at:lerp(a.at,b.at,t),az:mix(a.az,angle(a.az,b.az),t),el:mix(a.el,b.el,t),span:mix(a.span,b.span,t),lens:mix(a.lens,b.lens,t),shift:lerp(a.shift,b.shift,t)}
}
function cabinFlight(orig,k){
 let aspect=innerWidth/innerHeight,a=camera(orig,aspect),z=fromSeat('driver'),b=camera(z,aspect)
 let path=[a.eye,[.078,1.317,2.707],[.052,1.119,1.376],[.152,1.039,.797],b.eye]
 const u=ease(k,0,.92),eye=spline(path,u,.64)
 const aa=mix(orig.az,angle(orig.az,0),smooth(k,0,.452)),az=mix(aa,angle(aa,z.az),smooth(k,.43,.936))
 const lens=mix(mix(orig.lens,.651,smooth(k,0,.418)),z.lens,smooth(k,.51,1))
 const q=frames(eye,az,mix(orig.el,z.el,u),lens,mix(a.d,.54,u))
 q.shift=lerp(orig.shift,[0,0],smooth(k,0,.4))
 return q
}
const ids=['home','aero','motor','cab']
function switchUI(j){
 mode=j;document.body.dataset.mode=j
 ids.forEach((v,i)=>show(v,j===i))
 all('nav button').forEach((el,i)=>{el.classList.toggle('selected',j===i);if(j===i)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')})
 text('num','0'+(j+1));$('hover').hidden=true
}
function go(k){
 if(!ready||transition)return
 k=clamp(k,0,3)
 if(k===mode){reset();if(k===3)look('driver');return}
 if(mode===3&&(e.gear||e.speed>0)){e.speed=0;e.gear=0;e.cut=0;e.drs=0;e.manual=false}
 stopHold();reset();let a=mode
 seat='driver';$('seat').value=seat;seatStart=null;setHints(false);text('status','');s.hover=null
 goTime=performance.now();viewFrom=lastPose||exterior(a);transition={from:a,to:k,duration:quiet?1:k===3||a===3?2270:1020}
 if(k===3||a===3){e.door[0]=1;e.door[1]=0}
 if(a!==3&&k!==3&&a!==2&&k!==2)switchUI(k)
 $('hover').hidden=true;dirt()
}
function position(t){
 let active=mode,ret
 if(transition){
  const {from:a,to:b,duration}=transition,k=clamp((t-goTime)/duration),motor=a===2||b===2
  let wipe=0
  if(a===3||b===3){
   let into=b===3,v=into?k:1-k
   if(motor)wipe=1-smooth(v,.01,.208)
   e.door[0]=+(v<.79);e.left=smooth(v,.035,.275)*(1-smooth(v,.759,.97))
   if(quiet)e.left=0
   let f=into&&!motor?viewFrom:exterior(into?0:b===2?0:b)
   ret=cabinFlight(f,v)
   if(!into)ret=blend(viewFrom,ret,smooth(k,0,.25))
   if(motor&&v<.049)ret=exterior(2)
   active=v>=.48?3:motor&&v<.049?2:into?a:b
   if(into&&k>.02)show(ids[a],false)
   if(!into&&k>.02)show('cab',false)
   if(k>.86&&mode!==b)switchUI(b)
  }else if(motor){
   wipe=1-smooth(Math.abs(k-.5),.027,.262)
   active=k<.5?a:b
   if(k>=.5&&mode!==b)switchUI(b)
   if(k<.5){ret={...viewFrom,span:viewFrom.span*(1-.39*ease(k,0,.6))}}
   else{let q=exterior(b);ret={...q,span:q.span*(.688+.312*ease(k,.4,1))}}
  }else{ret=blend(viewFrom,exterior(b),ease(k))}
  $('wipe').style.opacity=wipe
  if(k>=1){switchUI(b);active=b;transition=null;$('wipe').style.opacity=0;e.door[0]=0;ui.update=true}
 }else if(active===3){
  ret=fromSeat(seat,heading,tilt,zoom)
  if(seatStart){
   let k=quiet?1:clamp((t-seatTime)/722)
   ret=blend(seatStart,ret,ease(k));if(k===1)seatStart=null
  }
 }else ret=exterior(active)
 s.inside=active===3;s.travel=!!transition;s.motor=active===2;s.aero=active===1&&stream;s.drs=active===1?open:e.flap
 lastPose=ret
 return camera(ret,innerWidth/innerHeight)
}
function select(id){
 let p=model.parts.find(p=>p.id===id)
 s.select=p?.id||null;s.solo=null;press('solo',false)
 $('parts').value=p?.id||'';show('parttools',!!p||!!s.hide.size)
 $('solo').disabled=$('hide').disabled=!p
 text('engineText',p?p.info:'Opposed pistons share a 102 mm bore and an 81.5 mm stroke. Rotate the crank through one complete four-stroke cycle.');dirt()
}
function setHints(on){
 hints=on;$('markers').replaceChildren();markerList=[]
 text('hint',hints?'Hide points':'Find controls')
 if(on){
 for(let p of model.parts.filter(o=>o.act&&o.group==='cab')){
  let b=document.createElement('button');b.title=keyNames[p.act];b.setAttribute('aria-label',b.title)
  b.onpointerdown=v=>{if(p.act==='pcm')look('pcm');else hold(p.act,b);v.preventDefault()}
  b.onclick=v=>{if(!v.detail){if(p.act==='pcm')look('pcm');else{hold(p.act,b);setTimeout(stopHold,330)}}}
  b.onpointerenter=v=>tooltip(b.title,v);b.onpointerleave=()=>show('hover',false)
  $('markers').append(b);markerList.push([b,p])
 }
 }
 dirt()
}
function pins(){
 if(!hints)return
 for(let [b,p] of markerList){
  let item=vis.find(q=>q.p===p)
  if(!item){b.hidden=true;continue}
  let po=pt(item.matrix,p.center),[x,y]=screen(cam,po)
  let d=sub(cam.eye,po).reduce((a,v,i)=>a+v*cam.n[i],0)
  b.hidden=d<.02||x<.02||x>.98||y<.145||y>.84
  b.style.left=x*100+'%';b.style.top=y*100+'%'
 }
}
function tooltip(t,v){
 if(!t){show('hover',false);return}
 text('hover',t);show('hover',true);$('hover').style.left=clamp(v.clientX+13,5,innerWidth-159)+'px';$('hover').style.top=Math.max(10,v.clientY-39)+'px'
}
function zoomBy(v){zoom=clamp(zoom*v,mode===3?.65:.48,mode===3?2.45:1.75);dirt()}
function pick(v){
 let p=scene.pick(v.clientX,v.clientY)
 if(mode!==3||p?.act)return p
 let d=v.pointerType==='touch'?22:10
 for(let {p:q,matrix} of vis)if(q.act){
  let point=pt(matrix,q.center)
  if(sub(cam.eye,point).reduce((a,x,i)=>a+x*cam.n[i],0)<.032)continue
  let [x,y]=screen(cam,point),r=Math.hypot(x*innerWidth-v.clientX,y*innerHeight-v.clientY)
  if(r<d){d=r;p=q}
 }
 return p
}
function hit(p,v){
 if(!p||transition)return
 if(mode===2){select(p.id);return}
 if(mode===3){
  if(p.act==='pcm'){
   if(seat!=='pcm')look('pcm');else{control.touch(v.clientX,v.clientY,cam);sound.click(691);dirt();ui.update=true}
  }else if(p.act&&!['gas','brake','horn'].includes(p.act))hold(p.act,null,v.shiftKey?-1:1)
  else if(p.id==='rim')look('wheel')
  else if(p.id==='dials')look('gauges')
  else if(p.id==='bucket-1')look('passenger')
  return
 }
 if(p.wing||p.id==='uprights'){if(mode===1)$('wing').click();else go(1);return}
 if(p.door||p.id.startsWith('canopy')){go(3);return}
 if(mode===1){
 text('aeroText',p.info||'The front splitter, arch outlets and rear wing work together to manage pressure above and below the car. Air paths are illustrative.');return
 }
 if(p.wheel||p.group==='brake'){
  let o=p.wheel||p.center;reset();focus=[o,o[2]>0?-.135:Math.PI-.135,.086,1.47,1.753]
  notify(p.wheel?p.title:'Cross-drilled rotors');dirt()
 }else if(p.info)notify(p.info)
}
view.onpointerdown=v=>{
 if(!ready||transition)return
 view.setPointerCapture(v.pointerId);controls.set(v.pointerId,[v.clientX,v.clientY])
 if(controls.size===2){let [a,b]=[...controls.values()];gap=Math.hypot(a[0]-b[0],a[1]-b[1]);drag=null;return}
 let p=pick(v);drag={x:v.clientX,y:v.clientY,a:heading,b:tilt,p,move:false}
 if(mode===3&&['gas','brake','horn'].includes(p?.act))hold(p.act)
 show('hover',false)
}
view.onpointermove=v=>{
 if(!scene||transition)return
 if(!controls.has(v.pointerId)){
  if(v.pointerType==='mouse'&&performance.now()-(over||0)>78){
   over=performance.now();let p=pick(v),act=p?.act
   tooltip(mode===3?keyNames[act]:mode===2?p?.title:p?.wing?'Active rear wing':p?.door?'Enter cockpit':p?.wheel?p.title:'',v)
   let h=mode===3?act:null;if(h!==s.hover){s.hover=h;dirt()}
  }return
 }
 controls.set(v.pointerId,[v.clientX,v.clientY])
 if(controls.size>1){
 let [a,b]=[...controls.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])
 if(gap>0&&d>0)zoomBy(mode===3?d/gap:gap/d);gap=d;return
 }
 if(!drag||['gas','brake','horn'].includes(drag.p?.act))return
 if(mode===3&&drag.p?.id==='rim'&&e.gear){ui.steer=clamp((drag.x-v.clientX)/82,-1,1);drag.move=true;return}
 if(mode===3&&drag.p?.dial&&Math.abs(v.clientX-drag.x)>16){
   let sign=Math.sign(v.clientX-drag.x)
   if(drag.p.act==='mode')hold('mode',null,sign)
   else{
    let key=drag.p.act,j={pasm:0,ptv:4,tc:6}[key]
    if(e.mode!==2)control.act(key)
    else{if(ui.setup==null||ui.setup<j||ui.setup>=j+(j===0?4:2))ui.setup=j;ui.page=1;control.tune(sign);sound.click(760);ui.update=true}
   }
   drag.move=true;drag.x=v.clientX;dirt();return
 }
 if(mode===3&&drag.p?.dial&&drag.move)return
 let dx=v.clientX-drag.x,dy=v.clientY-drag.y
 if(Math.hypot(dx,dy)>6)drag.move=true
 if(drag.move){
  heading=drag.a-dx/innerWidth*(mode===3?2.7:5.72)
  tilt=clamp(drag.b+dy/innerHeight*(mode===3?1.95:2.66)*(mode===3?-1:1),-1.62,1.64);dirt()
 }
}
view.onpointerup=v=>{
 if(drag&&!drag.move)hit(drag.p,v)
 if(drag?.move&&mode<3&&v.pointerType==='touch'&&Math.abs(v.clientX-drag.x)<42&&Math.abs(v.clientY-drag.y)>.19*innerHeight){heading=drag.a;tilt=drag.b;go(mode+(v.clientY<drag.y?1:-1))}
 drag=null;controls.delete(v.pointerId)
}
view.onpointerleave=()=>{show('hover',false);s.hover=null;dirt()}
view.onpointercancel=()=>{controls.clear();drag=null;stopHold()}
window.addEventListener('pointerup',v=>{
 if(v.target===view&&$('rev').classList.contains('pressed')){ui.steer=0;e.horn=false;return}
 if(v.target===view&&s.pressed!=='gas'&&s.pressed!=='brake'&&s.pressed!=='horn'){ui.steer=0;dirt();return}
 stopHold()
})
window.addEventListener('pointercancel',stopHold)
window.addEventListener('blur',()=>{stopHold();controls.clear();drag=null})
window.addEventListener('resize',()=>{dirt();ui.update=true})
window.addEventListener('wheel',v=>{
 if($('modal').open||$('cinema').open||!ready||v.target.tagName==='SELECT')return
 v.preventDefault()
 if(v.ctrlKey||v.shiftKey||mode===3||focus){zoomBy(Math.exp(clamp(v.deltaY,-122,122)*.0019*(mode===3?-1:1)));return}
 if(transition)return
 if(performance.now()-lastWheel>350)roll=0
 lastWheel=performance.now();roll+=v.deltaY*(v.deltaMode===1?26:1)
 if(Math.abs(roll)>44){go(mode+(roll>0?1:-1));roll=0}
},{passive:false})
all('[data-go]').forEach(x=>x.onclick=()=>go(+x.dataset.go))
all('[data-act]').forEach(b=>{
 b.onpointerdown=v=>{v.preventDefault();b.setPointerCapture(v.pointerId);hold(b.dataset.act,b)}
 b.onclick=v=>{if(v.detail===0){hold(b.dataset.act,b);setTimeout(stopHold,320)}}
})
$('plus').onclick=()=>zoomBy(.818);$('minus').onclick=()=>zoomBy(1.23)
$('reset').onclick=reset
$('parts').onchange=v=>select(v.target.value)
$('solo').onclick=()=>{s.solo=s.solo?null:s.select;press('solo',!!s.solo);dirt()}
$('hide').onclick=()=>{s.hide.add(s.select);select(null)}
$('restore').onclick=()=>{s.hide.clear();select(null)}
$('wing').onclick=()=>{open=1-open;press('wing',!!open);text('aeroText',open?'The top plane flattens to reduce drag. The two downforce figures describe the standard high-downforce configuration.':'The upper plane returns to its high-downforce angle. Air paths illustrate the flow over the roof and rear wing.');dirt()}
$('air').onclick=()=>{stream=!stream;press('air',stream);dirt()}
$('force').onclick=()=>{let high=$('pressure').textContent==='409';text('pressure',high?'860':'409');text('pressureAt',high?'at 285 km/h':'at 200 km/h');text('force',high?'200 km/h':'285 km/h')}
$('cut').onclick=()=>{s.cut=!s.cut;press('cut',s.cut);dirt()}
$('explode').onclick=()=>{spread=1-spread;press('explode',!!spread);dirt()}
$('turn').onclick=()=>{turn=!turn;text('turn',turn?'Pause':'Animate');dirt()}
$('crank').oninput=v=>{turn=false;text('turn','Animate');s.angle=v.target.value*rad;dirt()}
$('seat').onchange=v=>look(v.target.value)
$('hint').onclick=()=>setHints(!hints)
$('quality').onchange=v=>{scene.quality(v.target.value);dirt()}
$('reduce').checked=quiet
$('reduce').onchange=v=>{quiet=v.target.checked;turn=!quiet;text('turn',turn?'Pause':'Animate');dirt()}
$('volume').oninput=v=>sound.volume(v.target.value/100)
$('audio').onclick=async()=>{ui.muted=sound.enabled;await sound.enable(!sound.enabled);ui.soundUI();if(sound.enabled)sound.click(542)}
function dialog(guide){
 show('specs',!guide);show('help',guide);$('modal').showModal();stopHold()
}
$('guide').onclick=()=>dialog(true);$('spec').onclick=()=>dialog(false)
all('dialog').forEach(a=>{a.querySelector('.close').onclick=()=>a.close();a.onpointerdown=v=>{if(v.target===a&&!(v.clientX>=a.getBoundingClientRect().left&&v.clientX<a.getBoundingClientRect().right&&v.clientY>=a.getBoundingClientRect().top&&v.clientY<a.getBoundingClientRect().bottom))a.close()}})
const video=document.querySelector('video')
let filmSource
async function getFilm(){
 const manifest=await fetch('./film/list.json').then(r=>r.json())
 let count=0
 const buffers=await Promise.all(manifest.map(async path=>{
  const r=await fetch(path);if(!r.ok)throw Error('Film response '+r.status)
  const b=await r.arrayBuffer();text('loading','Loading film  /  '+Math.round(++count/manifest.length*100)+'%');return b
 }))
 return URL.createObjectURL(new Blob(buffers,{type:'video/mp4'}))
}
$('film').onclick=async()=>{
 stopHold();sound.pause();$('cinema').showModal();freeze=true
 try{
  if(!video.src){filmSource??=getFilm();video.src=await filmSource}
  text('loading','');if($('cinema').open)await video.play().catch(()=>{})
 }catch{filmSource=null;text('loading','Unable to load film. Close and retry.')}
}
$('cinema').onclose=()=>{video.pause();sound.resume();freeze=false;lastTime=performance.now();dirt()}
const keys={w:'gas',arrowup:'gas',s:'brake',arrowdown:'brake',q:'down',e:'up',i:'start',m:'mode',h:'horn',l:'lights',z:'indL',x:'indR',b:'drs',t:'chrono',' ':'gas',enter:'selector'}
window.addEventListener('keydown',v=>{
 if($('modal').open||$('cinema').open||v.metaKey||v.ctrlKey||v.altKey||!ready||v.repeat||transition)return
 let k=v.key.toLowerCase()
 if(v.target.matches('input')||v.target.matches('select')&&/^(arrow| |enter)/.test(k)||v.target.matches('button')&&(k===' '||k==='enter'))return
 if('1234'.includes(k)&&k.length===1)return go(+k-1)
 if(k==='escape')return mode?go(0):reset()
 if(k==='r')return mode===3?look('driver'):reset()
 if(k==='?'||k==='/')return dialog(true)
 if(k==='pageup'||k==='pagedown')return go(mode+(k==='pageup'?-1:1))
 if(mode===3){
  if(k==='c'){let a=Object.keys(places);return look(a[(a.indexOf(seat)+1)%a.length])}
  if(k==='f')return setHints(!hints)
  if(['a','d','arrowleft','arrowright'].includes(k)){ui.steer=k==='a'||k==='arrowleft'?1:-1;return}
 }
 if(k==='+'||k==='-'||k==='='){if(mode===3&&ui.setup!=null){control.tune(k==='-'?-1:1);ui.update=true;dirt()}else zoomBy(k==='-'?1.169:.851);return}
 if((mode===3||mode===2&&['gas','start'].includes(keys[k]))&&keys[k]){v.preventDefault();hold(keys[k])}
})
window.addEventListener('keyup',v=>{
 let k=v.key.toLowerCase()
 if(['a','d','arrowleft','arrowright'].includes(k))ui.steer=0
 if(keys[k]==='gas')ui.gas=0
 if(keys[k]==='brake')ui.brake=0
 if(k==='h')e.horn=false
 if(s.pressed===keys[k]){s.pressed=null;dirt()}
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopHold();sound.pause()}else{lastTime=performance.now();if(!freeze)sound.resume();dirt()}
})
function info(t){
 text('reading',Math.round(e.rpm).toLocaleString('en-US')+' rpm')
 text('crankLabel',Math.round(s.angle/rad)+'°')
 $('crank').value=Math.round(s.angle/rad)
 text('key',e.run?'Switch off':'Turn ignition')
 text('pdk',e.gear?(e.manual?'M':'D')+' · '+e.gear:'PDK · N')
 press('key',e.run);press('motorKey',e.run);text('motorKey',e.run?'Switch off':'Ignition');press('hint',hints)
 press('cut',s.cut)
 if(mode===3){
  let msg=''
  if(hints)msg='Tap a blue point to operate the control'
  else if(!e.run&&seat==='driver')msg='Turn the ignition to the left of the wheel'
  else if(e.run&&!e.gear&&seat==='driver')msg='Select PDK · N for Drive, then hold Accelerate'
  else if(e.gear&&seat==='driver')msg=sector(e.distance)+'    /    '+Math.round(e.speed)+' km/h    /    '+Math.round(e.rpm)+' rpm'
  else if(seat==='pcm'&&!e.run)msg='Turn the ignition to use PCM'
  else if(seat==='wheel')msg='Red dial · Drive mode      Blue · Chassis      Yellow · ESC / TC'
  text('instruct',msg)
 }
}
let count=0,budget=0,lit=-1,high=false
function tick(t){
 requestAnimationFrame(tick)
 if(!ready||freeze||document.hidden)return
 let delta=clamp((t-lastTime)/1000,0,.85);lastTime=t;acc+=delta
 while(acc>=dt){control.advance();acc-=dt}
 if(sound.enabled)sound.tick(e)
 let moving=transition||seatStart||e.speed>0||ui.gas||Math.abs(e.left-e.door[0])>.001||Math.abs(e.right-e.door[1])>.001
 if(mode===2&&turn){s.angle=(s.angle+delta*(e.run?e.rpm/60*TAU/163:1.76))%(4*PI);moving=true}
 if(mode===1&&!quiet&&stream){s.time=e.time;moving=true}
 if(Math.abs(spread-s.explode)>.0005){s.explode=mix(s.explode,spread,quiet?1:1-Math.exp(-delta*6));moving=true}
 let to=mode===1?open:e.flap
 if(Math.abs(s.preview-to)>.0005){s.preview=mix(s.preview,to,quiet?1:1-Math.exp(-delta*9));moving=true}
 if(t-lastUI>78||ui.dirty){lastUI=t;info(t)}
 if(mode===3&&(e.run||e.ticking||e.rpm>5)&&t-lastGauge>(scene.cpu?79:32))ui.update=true
 if(e.hazard||e.ind){let j=Math.floor(e.time*2);if(j!==lit){lit=j;ui.dirty=true}}
 if(!ui.dirty&&!moving&&!ui.update&&!drag){
  if(high||t-lastDraw<185)return
  high=true
 }else high=false
 if(!ui.dirty&&moving&&scene.cpu&&t-lastDraw<33)return
 cam=position(t)
 if(mode===1)s.drs=s.preview
 s.cpu=!!scene.cpu;s.view=seat;s.forward=cam.n[0]>.62;s.steer=e.steer
 if(ui.update){paint();lastGauge=t}
 if(s.inside){land(cam,e,ui);if(scene.cpu&&e.speed&&!quiet){let bounce=sin(e.time*26)*e.speed/180;view.style.transform='translateY('+bounce+'px)'}}
 if(!s.inside||!e.speed)view.style.transform=''
 s.still=high;s.update=ui.update
 vis=scene.render(cam,s)
 pins();ui.dirty=ui.update=false
 if(moving){count++;budget+=delta;if(budget>1.3){scene.adapt(count/budget);count=budget=0}}
 lastDraw=t
}
let land
const asset=url=>new Promise((yes,no)=>{const i=new Image();i.onload=()=>yes(i);i.onerror=()=>no(Error('Asset unavailable'));i.src=url})
async function start(){
 const [atlas,trees]=await Promise.all([asset('./livery.png'),asset('./canopy.webp')])
 land=route($('road'),trees)
 await frame()
 model=build()
 for(let p of model.parts.filter(o=>o.group==='engine')){
 let extra=p.id.endsWith('-1')?'right':p.id.endsWith('1')?'left':''
 if(p.piston)extra=''
 if(p.rod||p.liner||p.id.startsWith('throw'))extra='Cyl. '+(Number(p.id.match(/\d/)[0])+(p.id.endsWith('-1')?4:1))
 $('parts').add(new Option(p.title+(extra?'   ·   '+extra:''),p.id))
}
 try{scene=display(view,model,atlas)}catch(err){console.warn('CPU renderer',err.message);scene=software(view,model,atlas)}
 s.preview=0
 text('device',(scene.cpu?'Software renderer':'WebGL 2')+'  ·  '+(model.indices.length/3).toLocaleString('en-US')+' triangles  ·  240 Hz simulation')
 text('turn',turn?'Pause':'Animate');text('status','')
 ready=true;lastTime=performance.now();tick(lastTime)
 const anchor=location.hash.slice(1)
 if(['aero','motor','cab'].includes(anchor))go(ids.indexOf(anchor))
}
start().catch(error=>{console.error(error);text('status','Unable to assemble the car. Reload to try again.')})
