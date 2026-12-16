import {PI,TAU,sin,cos,smooth,clamp} from './geometry.mjs'
import {lapLength} from './dynamics.mjs'
import {sector} from './course.mjs'
export const modeNames=['NORMAL','SPORT','TRACK']
export const rows=['Front compression','Front rebound','Rear compression','Rear rebound','Differential power','Differential coast','Stability','Traction control']
export const signed=v=>v>0?'+'+v:String(v)
export const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':')+'.'+String(Math.floor(100*(t%1))).padStart(2,'0')
export const setupText=(e,j)=>j<4?signed(e.damp[j]):j<6?signed(e.ptv[j-4]):j===6?['On','Dynamic','Off'][e.esc]:signed(e.tc)
export function instruments(canvas,e,ui){
 canvas.width=1536;canvas.height=1024
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 const blue='#44acff',white='#eff6ff',muted='#a3afbf',red='#ff3642',yellow='#ffbd3a',green='#62ffb0'
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const txt=(t,x,y,d,color=white,weight=600,align='center')=>{
 c.fillStyle=color;c.font=weight+' '+d+'px Inter, Arial, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(String(t),x,y)}
 const arc=(x,y,r,w,color,start=0,end=TAU)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,end);c.stroke()}
 const ticks=(x,y,r,n,a,b,skip=5)=>{
 for(let i=0;i<=n;i++){let p=a+(b-a)*i/n,j=i%skip===0;c.strokeStyle=i>n*.887?red:j?white:muted;c.lineWidth=j?6:2
 c.beginPath();c.moveTo(x+r*cos(p),y+r*sin(p));c.lineTo(x+(r-(j?23:10))*cos(p),y+(r-(j?23:10))*sin(p));c.stroke()}}
 const needle=(x,y,r,a,col)=>{c.save();c.translate(x,y);c.rotate(a)
 c.fillStyle=col;c.beginPath();c.moveTo(-26,-6);c.lineTo(r,-2);c.lineTo(r,2);c.lineTo(-26,6);c.fill();c.restore();arc(x,y,9,13,'#c7cbd4')}
 return ()=>{
  const bt=e.time-e.start,p=e.run?clamp(bt/1.26):1,rev=e.run&&bt<1.26?Math.max(e.rpm,9000*sin(PI*p)**2):e.rpm
  const mph=Math.round(e.speed),gear=e.gear||'N',blueBar=rev>=8530?blue:yellow
  rect(0,0,1536,1024,'#080d14')
  for(let x of [180,380,1156,1356]){
   arc(x,261,161,4,'#34404d',2.52,6.91);arc(x,261,150,2,'#192536',2.52,6.91)
  }
  let x=768,y=254,a=.723*PI,b=2.295*PI
  let grad=c.createRadialGradient(x+5,y+69,25,x,y,249);grad.addColorStop(0,'#14283c');grad.addColorStop(1,'#0a111c')
  c.fillStyle=grad;c.beginPath();c.arc(x,y,245,0,TAU);c.fill()
  arc(x,y,242,6,'#bbc7d5');arc(x,y,232,3,'#5e6774')
  ticks(x,y,224,45,a,b)
  for(let i=0;i<=9;i++){let theta=a+(b-a)*i/9;txt(i,x+176*cos(theta),y+176*sin(theta),42,i===9?red:white)}
  txt('1/min × 1000',x,165,23,muted)
  txt('GT3 RS',x,202,31,blue,700)
  needle(x,y,212,a+(b-a)*rev/9000,red)
  if(e.run){
   txt(gear,x,321,82,white,700);txt(mph,x,404,76);txt('km/h',x,457,22,muted)
   txt(modeNames[e.mode],331,159,36,blue)
   txt(mph,320,251,79);txt('km/h',318,317,25,muted)
   txt(Math.round(e.fuel)+' L',110,268,34);txt('FUEL',110,223,21,muted)
   txt(e.oil.toFixed(0)+'°',1171,194,41);txt('OIL  °C',1171,145,22,muted)
   txt(e.water.toFixed(0)+'°',1385,258,37);txt('H₂O  °C',1385,208,22,muted)
   txt(ui.track?clock(e.lap):(1.47+rev/3050).toFixed(1)+' bar',1171,301,37)
   txt(ui.track?'LAP '+(e.trip+1):'OIL PRESSURE',1171,258,20,muted)
   txt(Math.round(e.rpm)+' rpm',318,392,30,muted)
   for(let i=0;i<8;i++)for(let d of [-1,1])rect(752+(278+i*31)*d,69,25,24,rev>4700+i*511?blueBar:'#263341')
   if(e.lights)txt('◀D',223,94,34,green)
   if(e.drs)txt('DRS',360,94,32,green)
   if(e.time%1<.5)for(let s of [-1,1])if(e.hazard||e.ind===s)txt(s>0?'◀':'▶',768-s*337,242,54,green)
   if(ui.setup!=null){rect(1008,108,522,293,'#101d2d');txt(rows[ui.setup],1265,194,35);txt(setupText(e,ui.setup),1265,287,78,blue)}
   if(bt<.98){for(let s of [0,1020]){rect(s,85,518,347,'#070d14');txt('P O R S C H E',s+259,251,42,white)}}
  }else{
   txt('911',x,341,46,muted);txt('GT3 RS',301,246,47,white);txt('IGNITION OFF',1217,246,34,muted)
  }
  // Instrument pod and PCM use different UV regions of the same live atlas.
  x=1280;y=768
  arc(x,y,242,8,'#a8b8c8');ticks(x,y,226,60,-PI/2,1.5*PI)
  for(let i=0;i<12;i++){let a=TAU*i/12-PI/2;txt(i*5,x+173*cos(a),y+173*sin(a),29)}
  txt('SPORT CHRONO',x,y-74,25);txt(clock(e.watch),x,y+73,41,blue)
  needle(x,y,197,TAU*(e.watch%60)/60-PI/2,white)
  c.save();c.translate(0,512)
  rect(0,0,1024,512,'#0b1118')
  if(!e.run){txt('P O R S C H E',512,226,62);txt('911   GT3 RS',512,304,33,muted);c.restore();return}
  rect(0,0,1024,84,'#1b2430')
  ;['Vehicle','Chassis','Chrono','Lap'].forEach((t,i)=>{txt(t,128+i*256,44,37,ui.page===i?white:muted);if(ui.page===i)rect(i*256+42,78,172,5,blue)})
  if(ui.page===0){
   txt('911 GT3 RS',53,153,51,white,700,'left');txt(modeNames[e.mode],958,151,35,blue,700,'right')
   ;[['Drive mode',modeNames[e.mode]],['Sport exhaust',e.exhaust?'On':'Off'],['Front lift',e.lift?'Raised':'Normal']].forEach(([l,r],i)=>{
    rect(42,211+i*94,935,2,'#354050');txt(l,53,256+i*94,38,white,500,'left');txt(r+'  ›',958,256+i*94,37,blue,600,'right')})
  }else if(ui.page===1){
   if(e.mode!==2){txt('Chassis settings',512,220,53);txt('Select Track mode  ›',512,338,41,blue)}
   else{
    let j=ui.setup??0;txt('‹',90,188,77,blue);txt(rows[j],512,188,49);txt('›',936,188,77,blue)
    txt('−',194,336,90,blue);txt(setupText(e,j),512,336,83);txt('+',830,336,90,blue)
    txt('TRACK     /     '+(j+1)+'   OF   8',512,462,28,muted)
   }
  }else if(ui.page===2){
   txt('SPORT CHRONO',512,155,32,muted);txt(clock(e.watch),512,272,99)
   txt(e.ticking?'Pause':'Start',256,422,51,blue);txt('Reset',768,422,51,blue)
  }else{
   txt(sector(e.distance).toUpperCase()+'    /    LAP  '+(e.trip+1),512,153,34,muted);txt(clock(e.lap),512,262,89)
   rect(66,350,894,10,'#344453');rect(66,350,894*((e.distance%lapLength)/lapLength),10,blue)
   txt((e.distance%lapLength/1000).toFixed(3)+'  /  20.832 km',295,430,33);txt('BEST  '+(e.best?clock(e.best):'—'),772,430,32,muted)
  }
  c.restore()
 }
}
