import {PI,TAU,rad,camera,screen,mul,add,sub,lerp,clamp,smooth,mix,pt,ease,sin,cos,spline} from './geometry.mjs'
import {build,transforms} from './scene.mjs'
import {display} from './display.mjs'
import {engine,dt,step,change} from './dynamics.mjs'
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
let gap=0,ready=false,focus=null,drag=null,hints=false,markerList=[],over=null
const controls=new Map(),paint=instruments(panel,e,ui)
const portrait=()=>innerWidth<=760&&innerHeight>530||innerWidth/innerHeight<=.8
const frame=()=>new Promise(requestAnimationFrame)
function notify(msg){clearTimeout(timer);text('notice',msg);timer=setTimeout(()=>text('notice',''),1890)}
const control=controller(e,ui,sound,notify)
function dirt(){ui.dirty=true}
function stopHold(){
 pressTime=0;ui.gas=ui.brake=ui.steer=0;e.horn=false;s.pressed=null
 all('.pressed').forEach(b=>b.classList.remove('pressed'));dirt()
}
function hold(k,b,sign=1){
 s.pressed=k;control.act(k,sign);b?.classList.add('pressed')
 if(!['gas','brake','horn'].includes(k))setTimeout(()=>{if(s.pressed===k)s.pressed=null;b?.classList.remove('pressed');dirt()},165)
}
const angle=(a,b)=>a+Math.atan2(sin(b-a),cos(b-a))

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
let section='engine',spin=!quiet,drift=0,pan=[0,0,0],liftTarget=0,ignition=false,slow=false,flow=false
let labels=false,part=null,pressTime=0,grip=0,snapshot,stamp=0,mid=null,gear=1
const bench=()=>mode===2&&(section==='bench'||section==='drive')
const ids=['home','car','engine','cab']
const displaySound=()=>{
 press('audio',sound.enabled)
 let msg=sound.enabled?'Sound on':'Sound off'
 $('audio').querySelector('span').textContent=msg;$('audio').setAttribute('aria-label',msg)
 $('waves').setAttribute('d',sound.enabled?'M15 8q4 4 0 8m3-11q7 7 0 14':'m16 9 6 6m0-6-6 6')
}
ui.soundUI=displaySound
s.cut=false;s.lift=0;s.section=true;s.bench=0
function auto(v){
 spin=v;dirt()
 $('playIcon').setAttribute('d',spin?'M9 5v14m6-14v14':'M8 5l11 7-11 7Z')
 $('autoplay').setAttribute('aria-label',spin?'Pause orbit':'Play orbit')
}
function reset(){
 heading=tilt=drift=0;pan=[0,0,0];zoom=1;focus=null;part=null;s.select=null;stream=false;open=0
 $('angleView').value='default';$('parts').value='';show('detail',false);show('aero',false)
 document.body.classList.remove('closeup');dirt()
}
function restore(){
 reset();s.solo=s.subset=null;s.hide.clear();bodywork(false);show('show',false)
 all('[data-solo]').forEach(x=>x.setAttribute('aria-pressed','false'))
}
function bodywork(on){
 liftTarget=+on;press('bodywork',on);text('bodywork',on?'Fit bodywork':'Lift bodywork');dirt()
}
function tween(){snapshot=lastPose;stamp=performance.now();dirt()}
function exterior(k){
 const a=innerWidth/innerHeight,m=portrait(),short=innerHeight<=530,mobile=m||short
 const stage=(at,az,el,height,width,lens,dx,dy)=>({at:add(at,pan),az:az+heading+(k===0?.735*sin(drift):drift),el:clamp(el+tilt,k===2?-1.42:.015,1.52),span:Math.max(height,width/a)*zoom,lens,shift:[dx,dy]})
 let def=stage([-.091,.65+.71*s.lift,0],-.79,.225,short?3.972:3.413,m?5.39:6.11,2.81,mobile?0:.071,m?-.002:short?-.032:-.058)
 if(k===1){
  def=stage([.038,.667+.76*s.lift,0],-.735,.238,3.636+1.24*s.lift,m?5.61:6.88,2.76,mobile?0:.08,m?.029:-.041)
  if(focus)def=stage(...focus,2.64,mobile?0:.043,-.021)
  if($('angleView').value==='air')def=stage([.22,.728,0],.53,.237,3.47,m?6.58:8.55,2.825,m?0:-.16,m?-.082:0)
 }
 if(k===2){
  const cut=s.cut,ex=s.explode,rig=s.bench
  const w=(cut?1.313:1.55)+1.037*ex+.371*rig
  const h=(cut?1.016:1.25)+.713*ex+.148*rig
  def=stage([1.51,.448-.09*rig,0],cut?-.488:1.114,cut?.973:.451,h*(mobile?1.28:1),w*(m?.91-.11*rig:1.22),2.73,mobile?0:.054,m?bench()?.095:.051:short?.038:.015)
 }
 if(part&&k===mode){
  const item=vis.find(t=>t.p===part)
  const center=item?pt(item.matrix,part.center):part.center
  const left=center[2]>=0,face=part.id==='facade'||part.id==='nose'
  let n=k===2?Math.max(.253,part.size*1.893):Math.max(.517,part.size*1.347)
  let az=k===2?(left?.673:2.616):face?-1.41:part.wing?.997:left?-.37:-2.769
  def=stage(center,az,k===2?.479:.233,n,n*1.219,2.56,m?0:-.104,m?.148:-.051)
 }
 return def
}
function populate(){
 const parts=$('parts');parts.replaceChildren(new Option(mode===2?'Select engine part':'Select car part',''))
 for(let p of model.parts){
  if(mode===2?p.group!=='engine'||p.charge:!['body','wheels','brake'].includes(p.group)||!p.info)continue
  let extra=''
  if(p.rod||p.liner||p.id.startsWith('throw'))extra='Cyl. '+(Number(p.id.match(/\d/)[0])+(p.id.endsWith('-1')?4:1))
  else if(p.valve)extra='Cyl. '+(p.valve[2]+(p.valve[0]<0?4:1))
  else if(p.cam)extra=p.cam[0]>0?'Left':'Right'
  else if(p.group==='brake')extra=(p.id.includes('brakes0')?'Front':'Rear')+(p.center[2]>0?' L':' R')
  else if(!p.piston&&Math.abs(p.center[2])>.044&&!p.door)extra=p.center[2]>0?'Left':'Right'
  parts.add(new Option(p.title+(extra?'  ·  '+extra:''),p.id))
 }
}
function tags(on){
 labels=on;press('tags',on);$('labels').replaceChildren();dirt()
 if(!on)return
 let keys=mode!==2?['facade','headlamp1','wheel01','flow1','uprights','wing','tail','wheel11']:s.cut?['shaft','piston01','rod1-1','cam1:1','cam-1:-1','piston2-1']:['feed1','case','head-1','headers1','shaft','sump']
 for(const id of keys){
  const p=model.parts.find(o=>o.id===id)
  if(!p)continue
  let b=document.createElement('button');b.className='tag';b.textContent=p.title;b.dataset.part=id;b.onclick=()=>select(id)
  $('labels').append(b)
 }
}
function pinTags(){
 if(!labels)return
 const bounds=[]
 for(const b of $('labels').children){
  const item=vis.find(t=>t.p.id===b.dataset.part)
  b.hidden=true
  if(!item)continue
  const [x,y]=screen(cam,pt(item.matrix,item.p.center))
  const a=clamp(x*innerWidth,10,innerWidth-161),v=y*innerHeight
  if(v<85||v>innerHeight-97||x<-.2||x>1.17)continue
  let top=v
  for(let i=0;i<6&&bounds.some(([u,j])=>Math.abs(a-u)<162&&Math.abs(top-j)<32);i++)top=v+(i%2?1:-1)*Math.ceil((i+1)/2)*33
  if(top<79||top>innerHeight-94)continue
  b.hidden=false;b.style.left=a+'px';b.style.top=top+'px';bounds.push([a,top])
 }
}
function select(id){
 if(!id){tween();s.solo=null;reset();show('show',!!s.hide.size||!!s.subset);return}
 let p=model.parts.find(p=>p.id===id)
 if(!p||p.charge||p.group==='stand'||p.group==='shade'||p.group==='air'||mode===1&&p.group==='cab')return
 if(p.group==='engine'&&mode!==2){go(2);return}
 if(mode===2&&s.cut&&(p.outer||/^(feed|headers|liner|sump)/.test(id)))setSection('engine')
 tween();auto(false);tags(false);reset()
 s.hide.delete(p.id);if(s.solo!==id)s.solo=null
 s.subset=null;all('[data-solo]').forEach(x=>x.setAttribute('aria-pressed','false'))
 if(p.group==='brake')s.hide.add(p.id.replace('brakes','wheel'))
 if(mode===2&&section==='engine'&&(p.piston||p.cam||p.valve||p.rod||p.spin||p.liner)){
  for(const a of model.parts)if(a.outer||/^(feed|headers|sump)/.test(a.id))s.hide.add(a.id)
 }
 show('show',!!s.hide.size||!!s.solo)
 part=p;s.select=p.id;$('parts').value=p.id
 text('partgroup',mode===2?'Power unit   /   992.1':'911 GT3 RS   /   '+p.group)
 text('partname',p.title);text('info',p.info||'Part of the 911 GT3 RS body assembly.');show('detail',true)
 text('isolate',s.solo===id?'Restore':'Isolate');sound.click(685);dirt()
}
function panels(){
 const busy=!!transition,home=mode===0,car=mode===1,unit=mode===2,rig=bench(),cab=mode===3
 document.body.dataset.mode=cab?'cab':unit?section:ids[mode]
 for(const id of ['intro','actions','caption'])show(id,home&&!busy)
 show('cab',cab&&!busy);show('workspace',!home&&!cab&&!busy);show('tools',!busy&&!cab)
 show('back',busy||!home&&!cab);show('track',busy&&transition.motor);show('film',!busy&&home)
 text('back',busy?'←  Cancel':car?'←  Exhibition':'←  Return to car')
 show('nameplate',!rig);show('partsbar',!rig);show('focusbar',!rig&&unit);show('modes',unit)
 show('exterior',car);show('angles',car);show('apart',section==='explode'&&unit);show('cycle',section==='cut'&&unit)
 show('bench',rig);show('shifts',section==='drive');show('roadStats',section==='drive')
 text('subtitle',car?'2023   /   Chassis':'2023   /   Power unit')
 text('title',car?'911 GT3 RS':'4.0-litre flat-six')
 for(const b of all('#modes button')){
  const on=b.dataset.mode===section;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
 }
 if(!busy&&!cab&&!home)populate()
 if(!quiet&&!busy)for(let id of ['intro','actions','workspace'])if(!$(id).hidden)$(id).animate?.([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.8,.25,1)'})
}
function powerOff(){
 e.speed=e.distance=e.gear=e.cut=e.rpm=e.throttle=e.load=e.drs=e.flap=e.steer=0;e.run=e.manual=ignition=false;e.start=-5
 e.door=[0,0];e.left=e.right=0;e.lift=e.hazard=e.horn=false;e.ind=0;ui.update=true
}
function setSection(next){
 tween();stopHold();restore();auto(false);tags(false);sound.click(451)
 const rig=['bench','drive'].includes(next)
 if(!rig&&bench())powerOff()
 if(next!=='drive'||section!=='drive'){e.gear=e.speed=e.cut=0;gear=1;e.manual=false}
 section=next
 if(next==='drive'&&e.run)change(e,gear,true)
 spread=next==='explode'?Number($('distance').value)/100:0
 s.cut=next==='cut'||rig&&flow;turn=!quiet;text('turn',turn?'Pause':'Play')
 panels();dirt()
}
function go(k){
 if(!ready||transition)return
 k=clamp(k,0,3)
 if(k===mode){if(k===2)setSection('engine');else if(k===3)look('driver');else{tween();restore();auto(!quiet&&!k)}return}
 const a=mode
 stopHold();powerOff();restore();auto(false);tags(false);snapshot=null
 seat='driver';$('seat').value=seat;seatStart=null;setHints(false);text('notice','');s.hover=null
 goTime=performance.now();viewFrom=lastPose||exterior(a)
 let motor=(k===2||a===2)&&a!==3&&k!==3
 transition={from:a,to:k,duration:quiet?1:k===3||a===3?2270:motor?4850:531,motor}
 section='engine';s.cut=flow=slow=false;spread=0;turn=!quiet
 if(k===3||a===3)e.door[0]=1
 sound.click(motor?451:305);show('hover',false);panels();dirt()
}
function position(t){
 let active=mode,ret
 s.source=false;s.extract=0
 if(transition){
  const {from:a,to:b,duration,motor}=transition,k=clamp((t-goTime)/duration)
  if(a===3||b===3){
   const into=b===3,v=into?k:1-k
   e.door[0]=+(v<.79);e.left=smooth(v,.035,.275)*(1-smooth(v,.759,.97))
   if(quiet)e.left=0
   ret=cabinFlight(into?viewFrom:exterior(b===2?0:b),v)
   if(!into)ret=blend(viewFrom,ret,smooth(k,0,.25))
   active=v>=.48?3:into?a:b
  }else if(motor){
   let into=b===2,x=into?k:1-k
   const start=into?viewFrom:exterior(b)
   let midshot={...exterior(1),at:[.175,.677,0],az:.617,el:.32,span:Math.max(3.43,6.14*innerHeight/innerWidth)}
   ret=blend(blend(start,midshot,ease(x,0,.43)),exterior(2),ease(x,.32,.985))
   if(!into)ret=blend(viewFrom,ret,smooth(k,0,.3))
   s.extract=ease(x,.214,.794);s.lift=s.extract*2.12;s.source=true
   active=x>.82?2:1
   text('tracking',into?(x<.3?'Releasing bodywork':x<.68?'Lifting the body':'Positioning the flat-six'):(x>.4?'Returning the engine':'Closing the bodywork'))
   $('travel').style.transform='scaleX('+k+')'
  }else ret=blend(viewFrom,exterior(b),ease(k))
  if(k>=1){
   mode=active=b;transition=null;s.lift=0;s.source=false;s.extract=0;e.door[0]=0;e.left=0;ui.update=true
   auto(!quiet&&mode===0);panels();sound.click(718)
  }
 }else if(active===3){
  ret=fromSeat(seat,heading,tilt,zoom)
  if(seatStart){
   let k=quiet?1:clamp((t-seatTime)/722)
   ret=blend(seatStart,ret,ease(k));if(k===1)seatStart=null
  }
 }else{
  ret=exterior(active)
  if(snapshot){let k=quiet?1:clamp((t-stamp)/595);ret=blend(snapshot,ret,ease(k));if(k===1)snapshot=null}
  s.source=mode===1&&s.lift>.001
 }
 s.exhibit=active===1;s.inside=active===3;s.travel=!!transition;s.motor=active===2;s.aero=active===1&&stream&&!transition;s.drs=active===1?s.preview:e.flap
 lastPose=ret
 return camera(ret,innerWidth/innerHeight)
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
function zoomBy(v){zoom=clamp(zoom*v,mode===3?.65:.207,mode===3?2.45:2.37);dirt()}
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
 if(mode===1||mode===2){if(!bench())select(p.id);return}
 if(mode===3){
  if(p.act==='pcm'){
   if(seat!=='pcm')look('pcm');else{control.touch(v.clientX,v.clientY,cam);sound.click(691);dirt();ui.update=true}
  }else if(p.act&&!['gas','brake','horn'].includes(p.act))hold(p.act,null,v.shiftKey?-1:1)
  else if(p.id==='rim')look('wheel')
  else if(p.id==='dials')look('gauges')
  else if(p.id==='bucket-1')look('passenger')
  return
 }
 if(mode===0)go(1)
}
function panBy(dx,dy,orig=pan){
 if(!cam||mode===3)return
 pan=add(orig,mul(add(mul(cam.r,-dx),mul(cam.u,dy)),cam.span/innerHeight));dirt()
}
view.onpointerdown=v=>{
 if(!ready||transition)return
 if(spin){
  heading+=mode===0?.735*sin(drift):drift;drift=0;auto(false)
 }
 view.setPointerCapture(v.pointerId);controls.set(v.pointerId,[v.clientX,v.clientY])
 if(controls.size===2){let [a,b]=[...controls.values()];mid=lerp(a,b,.5);gap=Math.hypot(a[0]-b[0],a[1]-b[1]);drag=null;return}
 let p=pick(v);drag={x:v.clientX,y:v.clientY,a:heading,b:tilt,p,pan:v.shiftKey||v.button===2,origin:pan,move:false}
 if(mode===3&&['gas','brake','horn'].includes(p?.act))hold(p.act)
 show('hover',false)
}
view.onpointermove=v=>{
 if(!scene||transition)return
 if(!controls.has(v.pointerId)){
  if(v.pointerType==='mouse'&&performance.now()-(over||0)>78){
   over=performance.now();let p=pick(v),act=p?.act
   tooltip(mode===3?keyNames[act]:(mode===1||mode===2)&&!bench()&&p?.group!=='shade'?p?.title:'',v)
   let h=mode===3?act:null;if(h!==s.hover){s.hover=h;dirt()}
  }return
 }
 controls.set(v.pointerId,[v.clientX,v.clientY])
 if(controls.size>1){
 let [a,b]=[...controls.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])
 const m=lerp(a,b,.5);if(mid)panBy(m[0]-mid[0],m[1]-mid[1]);mid=m
 if(gap>0&&d>0)zoomBy(mode===3?d/gap:gap/d);gap=d;return
 }
 if(!drag||mode===3&&['gas','brake','horn'].includes(drag.p?.act))return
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
  if(drag.pan&&mode!==3)return panBy(dx,dy,drag.origin)
  heading=drag.a-dx/innerWidth*(mode===3?2.7:5.72)
  tilt=clamp(drag.b+dy/innerHeight*(mode===3?1.95:2.66)*(mode===3?-1:1),-1.62,1.64);dirt()
 }
}
view.onpointerup=v=>{
 if(drag&&!drag.move)hit(drag.p,v)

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
 if($('guide').open||$('cinema').open||!ready||v.target.tagName==='SELECT')return
 v.preventDefault()
 if(!transition)zoomBy(Math.exp(clamp(v.deltaY*(v.deltaMode===1?23:1),-122,122)*.0019*(mode===3?-1:1)))
},{passive:false})
all('[data-go]').forEach(x=>x.onclick=()=>go(+x.dataset.go))
all('[data-act]').forEach(b=>{
 b.onpointerdown=v=>{v.preventDefault();b.setPointerCapture(v.pointerId);hold(b.dataset.act,b)}
 b.onclick=v=>{if(v.detail===0){hold(b.dataset.act,b);setTimeout(stopHold,320)}}
})
$('home').onclick=()=>go(0)
$('explore').onclick=$('extract').onclick=()=>go(2)
$('inspect').onclick=()=>go(1)
$('enter').onclick=()=>go(3)
$('back').onclick=()=>{
 if(transition){
  const prev=transition
  transition=null;mode=prev.from;powerOff();s.lift=0;s.source=false;s.extract=0;s.bench=0;restore();panels();auto(!quiet&&!mode);return
 }
 go(mode===2?1:0)
}
$('reset').onclick=()=>{tween();restore();auto(false)}
$('autoplay').onclick=()=>auto(!spin)
$('parts').onchange=v=>select(v.target.value)
$('isolate').onclick=()=>{s.solo=s.solo?null:s.select;show('show',!!s.solo||!!s.hide.size);text('isolate',s.solo?'Restore':'Isolate');dirt()}
$('hide').onclick=()=>{s.hide.add(s.select);s.solo=null;select(null);show('show',true)}
$('show').onclick=()=>{tween();restore();tags(false)}
$('close').onclick=()=>{s.solo=null;show('show',!!s.hide.size);select(null)}
$('tags').onclick=()=>{if(!labels){tween();restore();auto(false)}tags(!labels)}
$('bodywork').onclick=()=>{const on=!liftTarget;tween();restore();auto(false);bodywork(on);sound.click(357)}
$('angleView').onchange=v=>{
 const k=v.target.value
 const poses={
  profile:[[0,.634,0],0,.067,3.35,5.654],
  front:[[-.905,.626,0],-PI/2,.132,2.536,3.496],
  rear:[[1.911,1.175,0],.973,.221,1.498,3.196],
  overhead:[[0,.724,0],0,PI/2,3.55,5.856],
  brake:[[-1.3,.35,.92],.42,.185,.887,1.181],
  motor:[[1.49,.497,0],1.317,.364,1.34,1.637]
 }
 tween();restore();auto(false);tags(false)
 if(k==='cockpit')return go(3)
 $('angleView').value=k;focus=poses[k]
 if(k==='brake'){s.hide.add('wheel01');show('show',true)}
 if(k==='motor')bodywork(true)
 stream=k==='air';show('aero',stream);press('air',stream);press('wing',false)
 if(stream)text('aeroText','The upper wing changes its angle to reduce drag. The lines trace airflow over the roof.')
}
$('wing').onclick=()=>{
 open=1-open;press('wing',!!open)
 text('aeroText',open?'DRS flattens the upper element. The figures show downforce with DRS closed.':'In the high-downforce position, the upper element tilts back into the airflow.')
 sound.click(383);dirt()
}
$('air').onclick=()=>{stream=!stream;press('air',stream);dirt()}
$('force').onclick=()=>{let high=$('pressure').textContent==='409';text('pressure',high?'860':'409');text('pressureAt',high?'at 285 km/h':'at 200 km/h');text('force',high?'200 km/h':'285 km/h')}
all('#modes button').forEach(b=>b.onclick=()=>setSection(b.dataset.mode))
all('[data-solo]').forEach(b=>b.onclick=()=>{
 const next=s.subset===b.dataset.solo?null:b.dataset.solo
 tween();restore();tags(false);auto(false);s.subset=next
 b.setAttribute('aria-pressed',String(!!next));show('show',!!next)
})
$('distance').oninput=v=>{spread=+v.target.value/100;text('percentage',v.target.value+'%');dirt()}
$('turn').onclick=()=>{turn=!turn;text('turn',turn?'Pause':'Play');dirt()}
$('angle').oninput=v=>{turn=false;text('turn','Play');s.angle=v.target.value*rad;dirt()}
$('seat').onchange=v=>look(v.target.value)
$('hint').onclick=()=>setHints(!hints)
$('quality').onchange=v=>{scene.quality(v.target.value);dirt()}
$('reduce').checked=quiet
$('reduce').onchange=v=>{quiet=v.target.checked;turn=!quiet;auto(!quiet&&!mode);text('turn',turn?'Pause':'Play');dirt()}
$('perf').onchange=v=>{show('fps',v.target.checked);dirt()}
$('volume').oninput=v=>sound.volume(v.target.value/100)
$('audio').onclick=async()=>{ui.muted=sound.enabled;await sound.enable(!sound.enabled);ui.soundUI();if(sound.enabled)sound.click(542)}
function dialog(guide){
 show('specs',!guide);show('help',guide);if(!$('guide').open)$('guide').showModal();$('guide').scrollTop=0;stopHold()
}
$('about').onclick=$('returnGuide').onclick=()=>dialog(true);$('spec').onclick=()=>dialog(false)
function shift(d){
 if(section!=='drive'||!bench())return
 if(!e.run){notify('Switch on ignition and press Start');return}
 if(!change(e,e.gear+d,true))notify('Shift unavailable')
 else{gear=e.gear;sound.click(267)}
 dirt()
}
function runBench(){
 if(!ignition)return notify('Switch on ignition first')
 if(e.run){powerOff();ignition=true;stopHold()}
 else{
  e.run=true;e.start=e.time;e.manual=true
  if(section==='drive')change(e,1,true)
  if(!sound.enabled&&!ui.muted)sound.enable(true).then(displaySound)
 }
 sound.click(278);dirt()
}
$('ignition').onclick=()=>{
 if(ignition){powerOff();stopHold()}else ignition=true
 sound.click(636);dirt()
}
$('start').onclick=runBench
$('minus').onclick=()=>shift(-1);$('plus').onclick=()=>shift(1)
$('inset').onclick=()=>{tween();s.cut=flow=!flow;dirt()}
$('slow').onclick=()=>{slow=!slow;dirt()}
$('loadset').oninput=v=>{text('dynoLoad',v.target.value+'%');e.resistance=+v.target.value/100;dirt()}
$('pedal').onpointerdown=v=>{
 if(!e.run)return notify('Switch on ignition and press Start')
 v.preventDefault();$('pedal').setPointerCapture(v.pointerId);pressTime=performance.now();grip=v.clientY;ui.gas=.17
}
$('pedal').onpointermove=v=>{
 if(!$('pedal').hasPointerCapture(v.pointerId)||Math.abs(v.clientY-grip)<4)return
 pressTime=0;ui.gas=clamp(.17+(v.clientY-grip)/($('pedal').clientHeight*.61))
}
$('pedal').onlostpointercapture=()=>{pressTime=0;ui.gas=0}
$('pedal').onclick=v=>{if(!v.detail&&e.run){ui.gas=.885;setTimeout(stopHold,460)}}
for(let i=0;i<=54;i++){
 const a=(-130+260*i/54)*rad,l=i%3?103:96
 let b=document.createElementNS('http://www.w3.org/2000/svg','path')
 b.setAttribute('d','M'+(120+sin(a)*l)+' '+(114-cos(a)*l)+'L'+(120+sin(a)*112)+' '+(114-cos(a)*112))
 if(i>50)b.setAttribute('stroke','#1355d8')
 $('ticks').append(b)
}
function updateBench(){
 const rpm=e.rpm,pct=Math.round(e.throttle*100)+'%',torque=Math.max(0,465-55*((rpm-6300)/3200)**2)*e.load
 press('ignition',ignition);press('inset',flow);press('slow',slow)
 $('start').disabled=!ignition;text('start',e.run?'Stop':'Start')
 text('status',e.run?(e.time-e.start<.625?'Cranking':e.rpm>8950?'Limiter':e.cut?'Shifting':e.throttle>.01?'Running':'Idle'):ignition?'Ready':'Ignition off')
 $('minus').disabled=!e.run||e.gear<2;$('plus').disabled=!e.run||e.gear>=7
 text('gear',e.gear||'N');text('speed',e.gear?Math.round(e.speed):'—')
 text('revCount',Math.round(rpm).toLocaleString('en-US'))
 text('loadValue',pct);text('power',Math.round(torque*rpm/9549));text('torque',Math.round(torque))
 text('oil',Math.round(e.oil));text('temp',Math.round(e.water));text('percent',pct)
 $('needle').style.transform='rotate('+(-130+260*rpm/9000)+'deg)'
 $('arc').style.strokeDasharray=(100*rpm/9000)+' 100'
}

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
 if($('guide').open||$('cinema').open||v.metaKey||v.ctrlKey||v.altKey||!ready||v.repeat||transition)return
 let k=v.key.toLowerCase()
 if(v.target.matches('input')||v.target.matches('select')&&/^(arrow| |enter)/.test(k)||v.target.matches('button')&&(k===' '||k==='enter'))return
 if('1234'.includes(k)&&k.length===1)return go(+k-1)
 if(k==='escape')return part?$('close').click():mode?$('back').click():reset()
 if(k==='r')return mode===3?look('driver'):$('reset').click()
 if(k==='?'||k==='/')return dialog(true)
 if(bench()){
  if(k==='w'||k==='arrowup'||k===' '){v.preventDefault();if(e.run)ui.gas=1;else notify('Switch on ignition and press Start');return}
  if(k==='i')return $('ignition').click()
  if(k==='e'||k==='q')return shift(k==='e'?1:-1)
  if(k==='s'||k==='arrowdown'){v.preventDefault();ui.brake=1;return}
 }
 if(mode!==3&&k.startsWith('arrow')){
  v.preventDefault();auto(false);heading+=(k==='arrowleft'?.118:k==='arrowright'?-.118:0)
  tilt+=(k==='arrowdown'?-.092:k==='arrowup'?.092:0);dirt();return
 }
 if(k==='pageup'||k==='pagedown')return go(mode+(k==='pageup'?-1:1))
 if(mode===3){
  if(k==='c'){let a=Object.keys(places);return look(a[(a.indexOf(seat)+1)%a.length])}
  if(k==='f')return setHints(!hints)
  if(['a','d','arrowleft','arrowright'].includes(k)){ui.steer=k==='a'||k==='arrowleft'?1:-1;return}
 }
 if(k==='+'||k==='-'||k==='='){if(mode===3&&ui.setup!=null){control.tune(k==='-'?-1:1);ui.update=true;dirt()}else zoomBy(k==='-'?1.169:.851);return}
 if(mode===3&&keys[k]){v.preventDefault();hold(keys[k])}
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
 if(bench())updateBench()
 if(mode===2&&section==='cut'){
  const degrees=s.angle/rad
  $('angle').value=Math.round(degrees)
  text('phase',['Power','Exhaust','Intake','Compression'][Math.floor(degrees/180)%4])
  $('angle').setAttribute('aria-valuetext',Math.round(degrees)+'° '+$('phase').textContent)
 }
 text('key',e.run?'Switch off':'Turn ignition')
 text('pdk',e.gear?(e.manual?'M':'D')+' · '+e.gear:'PDK · N')
 press('key',e.run);press('hint',hints)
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
 if(pressTime)ui.gas=clamp(.17+(t-pressTime)/890)
 const rig=bench()&&!transition
 while(acc>=dt){
  if(rig){
   e.resistance=+$('loadset').value/100
   step(e,ui.gas,ui.brake)
   s.angle=(s.angle+e.rpm*dt*TAU/(60*(slow?170:1)))%(4*PI)
  }else if(mode===3||transition?.to===3){delete e.resistance;control.advance()}
  else e.time+=dt
  acc-=dt
 }
 if(sound.enabled)sound.tick(e)
 let moving=transition||snapshot||seatStart||spin||rig||!$('fps').hidden||e.speed>0||ui.gas||Math.abs(e.left-e.door[0])>.001||Math.abs(e.right-e.door[1])>.001
 if(spin&&!transition)drift+=delta*(mode===2?.138:.064)
 if(!transition&&Math.abs(liftTarget-s.lift)>.0005){s.lift=mix(s.lift,liftTarget,quiet?1:1-Math.exp(-delta*5.2));moving=true}
 if(Math.abs(+rig-s.bench)>.0004){s.bench=mix(s.bench,+rig,quiet?1:1-Math.exp(-delta*7));moving=true}
 if(!rig&&(s.bench<.001||transition&&mode!==2))s.bench=0
 if(mode===2&&section==='cut'&&turn){s.angle=(s.angle+delta*1.65)%(4*PI);moving=true}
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
 s.pedalRect=rig?$('pedal').getBoundingClientRect():null
 document.body.classList.toggle('closeup',!transition&&mode!==3&&(!!part||zoom<.726||!!focus))
 s.cpu=!!scene.cpu;s.view=seat;s.forward=cam.n[0]>.62;s.steer=e.steer
 if(ui.update){paint();lastGauge=t}
 if(s.inside){land(cam,e,ui);if(scene.cpu&&e.speed&&!quiet){let bounce=sin(e.time*26)*e.speed/180;view.style.transform='translateY('+bounce+'px)'}}
 if(!s.inside||!e.speed)view.style.transform=''
 s.still=high;s.update=ui.update
 vis=scene.render(cam,s)
 pinTags();pins();ui.dirty=ui.update=false
 if(moving){count++;budget+=delta;if(budget>1.3){text('fps',Math.round(count/budget)+' fps');scene.adapt(count/budget);count=budget=0}}
 lastDraw=t
}
let land
const asset=url=>new Promise((yes,no)=>{const i=new Image();i.onload=()=>yes(i);i.onerror=()=>no(Error('Asset unavailable'));i.src=url})
async function start(){
 $('progress').value=1;const [atlas,trees]=await Promise.all([asset('./livery.png'),asset('./canopy.webp')])
 $('progress').value=2;land=route($('road'),trees)
 await frame()
 model=build()
 $('progress').value=4
 try{scene=display(view,model,atlas)}catch(err){console.warn('CPU renderer',err.message);scene=software(view,model,atlas)}
 s.preview=0
 text('device',(scene.cpu?'Software renderer':'WebGL 2')+'  ·  '+(model.indices.length/3).toLocaleString('en-US')+' triangles  ·  240 Hz simulation')
 $('progress').value=5
 ready=true;auto(!quiet);panels();lastTime=performance.now();tick(lastTime)
 $('load').style.opacity=0;$('load').style.pointerEvents='none'
 setTimeout(()=>show('load',false),425)
 const anchor=location.hash.slice(1)
 if(['aero','car','motor','engine','cab'].includes(anchor))go(anchor==='aero'||anchor==='car'?1:anchor==='cab'?3:2)
}
start().catch(error=>{console.error(error);text('stage','Unable to assemble the car. Reload to try again.');show('retry',true)})
