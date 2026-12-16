import {PI,TAU,sin,cos,sqrt,mix,smooth,clamp,spline,both,add,mul,X,Y,Z,O,T,RX,RY,RZ,M} from './geometry.mjs'
export const axles=[[-1.30,.350,.815,.275,.254],[1.157,.367,.791,.335,.267]]
const sp=(t,p)=>Math.sign(t)*Math.pow(Math.abs(t),p)
const stroke=(g,f,w,c='black',n=36)=>g.hose(Array.from({length:n+1},(_,i)=>f(i/n)),w,c,6,1)
const gauss=(x,w)=>Math.exp(-((x/w)**2))
function arch(x){
 let a=.152
 for(let [p,r] of axles){
  const u=Math.abs(x-p),d=r+.028
  if(u<d)a=Math.max(a,r+sqrt(d*d-u*u))
  else a=Math.max(a,mix(r,.152,smooth(u,d,d+.014)))
 }
 return a
}
// Stations from the leading edge of the splitter to the tail.
const sections=[[-2.25,.618,.455,.45],[-2.16,.773,.54,.56],[-1.92,.88,.604,.718],[-1.59,.929,.654,.801],[-1.31,.932,.691,.818],[-1,.91,.736,.812],[-.78,.888,.789,.809],[-.48,.866,.823,.814],[0,.855,.834,.817],[.52,.887,.831,.84],[.86,.932,.837,.865],[1.17,.95,.843,.885],[1.505,.941,.844,.881],[1.79,.923,.842,.857],[2.015,.885,.814,.811],[2.174,.787,.759,.758],[2.224,.569,.709,.706]]
function st(x){
 let i=0
 while(i<sections.length-2&&sections[i+1][0]<x)i++
 let a=sections[i],b=sections[i+1],u=clamp((x-a[0])/(b[0]-a[0])),l=sections[Math.max(0,i-1)],r=sections[Math.min(sections.length-1,i+2)]
 return a.map((v,j)=>mix(v,b[j],u*u*(3-2*u))+(b[0]-a[0])*u*(1-u)*((1-u)*(b[j]-l[j])/(b[0]-l[0])-u*(r[j]-v)/(r[0]-a[0])))
}
const belt=(x,y)=>{let [,w,,top]=st(x);return w-.038*((y-.52)/.36)**2-.026*gauss(y-.39,.14)*gauss(x,.62)+.009*gauss(y-.313,.054)}
const wall=(x,t,s)=>{let y=mix(arch(x),st(x)[3]-.051,t);return [x,y,belt(x,y)*s]}
function bonnet(x,t,s){
 const [,w,h,top]=st(x),b=belt(x,top-.051)
 let z=t*(b-.054),y=mix(h,top,smooth(t,.48,.965))+.012*sin(t*PI)-.015*gauss(t-.62,.074)*gauss(x+1.6,.59)
 return [x,y,z*s]
}
function crown(g,a,b,s,n=40){
 g.patch(n,30,(u,v)=>bonnet(mix(a,b,u),v,s),'white')
 g.patch(n,9,(u,v)=>{let x=mix(a,b,u),[,w,h,t]=st(x),p=belt(x,t-.051),ang=v*PI/2
 return [x,t-.051*(1-cos(ang)),s*(p-.054+.054*sin(ang))]},'white')
}
const roofPath=[[-.852,.777,.728],[-.75,.838,.722],[-.51,1.014,.686],[-.24,1.194,.639],[-.064,1.27,.608],[.15,1.313,.584],[.45,1.322,.577],[.76,1.301,.59],[1.005,1.239,.625],[1.317,1.091,.672],[1.67,.931,.702],[1.92,.817,.739]]
function roof(t,k){
 let [x,y,w]=spline(roofPath,t/11)
 return [x+.066*k*k*(1-smooth(t,2,4))-.075*k*k*smooth(t,7,10),y-(.022+.051*sin(PI*t/11))*k*k,w*k]
}
function pane(t,v,s){
 let [x,y,w]=roof(t,s)
 const low=st(x)[3]+.006
 return [x, mix(low,Math.max(low+.002,y),v),s*mix(.755,Math.abs(w),v)+s*.011*sin(PI*v)]
}
function glasshouse(g){
 for(let [a,b,c] of [[0,1.06,'enamel'],[1.06,4.2,'plexi'],[4.2,7.33,'carbon'],[7.33,10.22,'plexi'],[10.22,11,'enamel']]){
  g.part('canopy'+a,'Double-curvature glazing','','body',{glass:c==='plexi'})
  g.patch(48,38,(u,v)=>roof(mix(a,b,u),2*v-1),c)
  for(let t of [a,b])stroke(g,u=>roof(t,2*u-1),.008)
 }
 g.part('pillars','Roof rails and C pillars','','body')
 for(let s of both){
  g.patch(54,5,(u,v)=>roof(mix(.32,10.9,u),s*(1-v*.063)),'white')
  stroke(g,u=>roof(mix(.32,10.83,u),s),.026,'white',56)
  stroke(g,u=>roof(mix(4.14,8.64,u),.856*s),.012,'carbon')
  for(let [a,b,c] of [[0,1.13,'white'],[6.15,6.45,'enamel'],[8.26,11,'white']])
    g.patch(24,12,(u,v)=>pane(mix(a,b,u),v,s),c)
  g.patch(40,8,(u,v)=>{let x=mix(-.824,1.91,u),p=st(x);return [x,p[3]-.022*v+.01,s*mix(.745,belt(x,p[3]-.051)-.02,v)]},'white')
  stroke(g,u=>pane(mix(1,8.27,u),0,s),.013,'enamel')
  stroke(g,u=>pane(mix(1,8.27,u),1,s),.016,'enamel')
  stroke(g,u=>pane(8.27,u,s),.02,'black',12)
 }
 for(let s of both)for(let [a,b] of [[1.13,6.15],[6.45,8.26]]){
  g.part('sideGlass'+s+a,'Frameless glazing','','body',{glass:true,door:a===1.13?s:0})
  g.patch(38,14,(u,v)=>pane(mix(a,b,u),v,s),'plexi')
 }
}
function wheel(g,x,r,z,width,bead,s,ax){
 const side=s*z,o=[x,r,side],outer=side+s*(width/2-.012),n=[0,0,s]
 g.part('wheel'+ax+s,ax?'21″ rear centre lock':'20″ front centre lock','Forged Y spokes and a single central fastener.','wheels',{wheel:o})
 g.group(M(T(...o),RY(s<0?PI:0)),()=>{
  const h=width/2,a=bead
  let f=[[-h+.018,a],[-h+.005,a+.01],[-h,a+.034],[-h+.002,r-.035],[-h+.009,r-.013],[-h+.019,r-.004],[-h+.033,r]]
  for(let t of [-.56,-.1,.37,.62]){let u=t*h;f.push([u-.006,r],[u-.003,r-.007],[u+.003,r-.007],[u+.006,r])}
  g.lathe(O,Z,[...f,...f.slice(0,7).reverse().map(([d,b])=>[-d,b])],'tyre',88)
  for(let t of [a+.009,a+.019,r-.029])g.ring([0,0,h-.001],Z,t,.0015,'rubber',72,4)
  g.lathe(O,Z,[[-h+.02,a-.014],[-h+.016,a+.006],[h-.01,a+.007],[h-.004,a+.001],[h-.005,a-.006],[h-.018,a-.012],[-h+.02,a-.014]],'blue',84)
  for(let [slot,off] of [[5,0],[6,PI]])g.decal(slot,null,null,null,(u,v)=>{
   let a=(u-.5)*1.31+off,b=r-.034-v*.021;return [sin(a)*b,cos(a)*b,h+.001]},42,2)
  for(let j=0;j<10;j++)g.group(RZ(j*TAU/10),()=>{
    for(let k of both)g.group(RY(PI/2),()=>{
     g.patch(10,9,(u,v)=>[-h+.012+.05*(1-v)**3+.014*sp(cos(u*TAU),.62),.051+(a-.057)*v,k*(.007+.041*v**1.7)+(.011-.004*v)*sp(sin(u*TAU),.62)],'blue',true)
    })
  })
  g.lathe(O,Z,[[h-.082,0],[h-.082,.086],[h-.051,.075],[h-.035,.056],[h-.03,.044],[h-.03,0]],'blue',50)
  g.cylinder([0,0,h-.033],[0,0,h-.012],.042,'black',12)
  g.ring([0,0,h-.012],Z,.029,.003,'alloy')
  g.cylinder([0,0,h-.012],[0,0,h-.008],.016,'steel')
  for(let j=0;j<5;j++)g.group(RZ(j*TAU/5),()=>g.cylinder([0,.057,h-.04],[0,.057,h-.036],.008,'dark',8))
 })
 g.part('brakes'+ax+s,'Cross-drilled rotors','408 mm front discs and 380 mm rear discs.','brake')
 let b=[x,r,outer-s*.084],rr=ax?.19:.204
 g.lathe(b,n,[[-.032,.053],[-.032,rr],[0,rr],[0,.09],[.023,.081],[.023,0]],'ceramic',68)
 for(let j=0;j<30;j++)for(let i=0;i<4;i++){let a=j*TAU/30+i*.036,l=rr-.014-i*.021
 g.patch(6,1,(u,v)=>[x+sin(a)*l+cos(u*TAU)*.0037*v,r+cos(a)*l+sin(u*TAU)*.0037*v,b[2]+s*.001],'dark',true)}
 g.box([x+(ax?-1:1)*.153,r,b[2]],[.082,.222,.082],'yellow',.031)
}
function face(g){
 g.part('facade','Central radiator','The centre heat exchanger leaves room for active elements on either side.','body')
 g.shell([[-2.285,.101,.15,.546],[-2.236,.106,.157,.742],[-2.096,.103,.17,.89],[-1.82,.096,.156,.9]],'carbon',.35)
 g.shell([[-2.258,.37,.446,.575],[-2.193,.401,.52,.728],[-2.054,.454,.557,.814],[-1.928,.51,.625,.842]],'white',.67)
 const bend=(z,y)=>-2.281+.197*(z/.91)**3+.06*(y-.145)
 g.patch(40,6,(u,v)=>{let z=(u-.5)*1.73,y=.147+v*.32;return[bend(Math.abs(z),y)+.026,y,z]},'dark')
 for(let s of both){
  g.shell([[-2.252,.146,.41,.026,.495*s],[-2.169,.149,.456,.063,.53*s],[-1.94,.137,.52,.109,.58*s]],'white',.61,18)
  g.shell([[-2.144,.14,.399,.018,.785*s],[-2.064,.125,.51,.052,.826*s],[-1.96,.122,.594,.066,.839*s],[-1.71,.123,.45,.054,.849*s]],'white',.55,18)
  for(let j=0;j<=27;j++){
   let z=.027*j
   g.cylinder([bend(z,.157)+.021,.151,s*z],[bend(z,.402)+.021,.413,s*z],.0017,'iron',4,.0017,false)
  }
  for(let i=0;i<11;i++){let y=.162+i*.022;stroke(g,u=>[bend(.79*u,y)+.018,y,s*.79*u],.0016,'iron',14)}
  for(let y of [.196,.292,.373])stroke(g,u=>[bend(.545+.244*u,y)-.004,y,s*(.545+.244*u)],.012,'carbon',5)
  stroke(g,u=>[bend(.479*u,.377),.377+.008*u,s*.479*u],.015,'white')
  g.shell([[-2.165,.124,.167,.017,s*.805],[-2.067,.109,.221,.018,s*.894],[-1.92,.098,.29,.012,s*.924],[-1.805,.092,.464,.008,s*.926]],'carbon',.46,12)
  g.part('headlamp'+s,'Four-point LED optics','','body')
  // Tilt the projector faces into the rising front fenders.
  const light=M(T(-1.988,.665,.672*s),RY(s*.161),RZ(-.75))
  g.group(light,()=>{
   const oval=(t,k,x)=>[x+.015*cos(t*TAU),.17*k*cos(t*TAU),.148*k*sin(t*TAU)]
   g.patch(64,14,(u,v)=>oval(u,v*1.14,-.045+.072*v**6),'white',true)
   g.patch(64,12,(u,v)=>oval(u,1.005+v*.159,-.048+.173*v*v),'white',true)
   g.patch(64,12,(u,v)=>oval(u,v,-.082+.032*v*v),'enamel',true)
   for(let [r,c,w] of [[1,'rubber',.007],[.95,'chrome',.004],[.858,'iron',.007]])stroke(g,u=>oval(u,r,-.084+.032*r*r),w,c,58)
   for(let l of both)for(let k of both){
     let p=[-.088,k*.062,l*.062]
     g.ring(p,X,.028,.004,'steel',18,5)
     g.cylinder(p,add(p,[-.006,0,0]),.023,'glass',18)
   }
   g.ring([-.094,0,0],X,.042,.005,'chrome')
   g.cylinder([-.085,0,0],[-.098,0,0],.039,'glass',30)
   g.ring([-.099,0,0],X,.023,.002,'steel')
   g.cylinder([-.098,0,0],[-.103,0,0],.021,'plexi',30)
   g.part('lights'+s,'Daytime running lamps','','body',{lamp:'lights'})
   for(let l of both)for(let k of both)g.box([-.107+k*.001,k*.094,l*.061],[.013,.018,.054],'led',.005)
   g.part('signal'+s,'Indicator','','body',{lamp:s})
   stroke(g,u=>oval(.40+.2*u,.875,-.067),.005,'amber',16)
  })
  g.part('flow'+s,'Front arch outlets','Louvres relieve pressure over the tyres.','body')
  const surf=(x,z,h)=>add(bonnet(x,z,s),[0,h,0])
  g.patch(36,8,(u,v)=>surf(-1.586+u*.591,.818+.148*v,.009),'carbon')
  for(let i=0;i<8;i++)g.patch(5,5,(u,v)=>surf(-1.565+i*.071+u*.049,.822+.137*v,.011+.022*(1-u)),'enamel')
  g.patch(34,12,(u,v)=>surf(-1.804+.799*u,.046+v*.56,.009),'carbon')
  g.patch(34,12,(u,v)=>surf(-1.677+.47*u+.097*v,.076+v*(.44-.075*u),.015+.043*(1-u)*sin(PI*v)),'black')
  for(let k of [0,1])stroke(g,u=>surf(-1.678+.473*u+.097*k,.076+k*(.44-.075*u),.02+.025*(1-u)),.009,'carbon')
  stroke(g,u=>surf(-2.154+1.319*u,.541+.176*u,.006),.003,'iron')
  g.patch(18,4,(u,v)=>surf(-1.333+.498*u,.66+.033*v,.011+u*.038*v),'carbon')
 }
 g.part('nose','Bonnet badge','','body')
 g.group(M(T(-2.093,.575,0),RZ(.32)),()=>{g.box(O,[.077,.012,.057],'gold',.005);g.box([0,.007,0],[.055,.005,.041],'enamel');for(let s of both)g.box([s*.014,.011,s*.01],[.018,.003,.013],'ruby')})
}
function tail(g){
 g.part('tail','Rear valance','Central twin outlets and strakes behind the rear axle.','body')
 g.shell([[1.58,.151,.702,.882],[1.986,.163,.754,.906],[2.166,.18,.724,.789],[2.22,.238,.634,.672],[2.25,.34,.534,.453]],'white',.55)
 g.shell([[1.62,.092,.197,.858],[2.067,.12,.299,.871],[2.249,.217,.316,.617],[2.276,.216,.291,.336]],'carbon',.44)
 const back=(z,y)=>2.264-.152*(Math.abs(z)/.89)**5-.048*(y-.503)
 for(let [a,b,c] of [[.267,.391,'dark'],[.566,.741,'enamel'],[.664,.689,'ruby'],[.674,.682,'tail'],[.731,.741,'enamel']])
 g.patch(70,4,(u,v)=>{let z=1.724*(u-.5),y=mix(a,b,v)-.036*(z/.89)**2;return [back(z,y)+(c==='tail'?.009:c==='ruby'?.005:0),y,z]},c)
 g.decal(1,null,null,null,(u,v)=>{let z=.623*(.5-u),y=.648-.032*v;return[back(z,y)+.011,y,z]},24,1)
 g.decal(0,[2.27,.491,0],[0,0,-.309],[0,.059,0])
 for(let s of both){
  stroke(g,u=>{let z=.58+.302*u;return[back(z,.65)+.016,.656-.047*u,s*z]},.007,'tail')
  g.box([2.15,.428,.757*s],[.03,.024,.195],'ruby',.01)
  g.lathe([2.181,.245,s*.086],X,[[0,.054],[.11,.062],[.113,.059],[.104,.053],[0,.048]],'chrome',40)
  g.cylinder([2.186,.245,s*.086],[2.282,.245,s*.086],.05,'dark',36)
  for(let i=0;i<4;i++)g.shell([[1.73,.079,.153,.008,s*(.218+i*.149)],[2.092,.106,.239,.01,s*(.218+i*.149)],[2.264-.02*i,.185,.266,.007,s*(.218+i*.149)]],'enamel',.5,10)
  for(let j=0;j<7;j++)stroke(g,u=>[1.708+j*.042,.91-.012*j-.022*u,s*u*.558],.013,'carbon')
 }
 for(let s of both){
  g.patch(24,7,(v,u)=>{let z=s*(.841+.065*u),y=mix(.536,.706,v);return[back(z,y)-.044*u,y,z]},'enamel')
  g.hose([[2.255,.737,0],[2.25,.737,s*.31],[2.233,.73,s*.535],[2.184,.72,s*.726],[2.101,.709,s*.847],[1.99,.701,s*.901]],.013,'enamel')
 }
 g.part('uprights','Swan-neck supports','The pylons attach from above, keeping the lower surface clear.','body')
 for(let s of both){
  let spine=[[1.66,.866],[1.856,.999],[1.852,1.292],[1.925,1.369],[2.047,1.354],[2.061,1.292],[1.998,1.282],[1.948,1.256],[2.007,.925],[1.926,.815]]
  g.patch(32,5,(u,v)=>{let [x,y]=spline(spine.slice(0,5),u),[b,c]=spline(spine.slice(5).reverse(),u);return [mix(x,b,v),mix(y,c,v),s*.456]},'carbon')
  stroke(g,u=>{let [x,y]=spline(spine,u);return[x,y,s*.456]},.018,'carbon',52)
  g.cylinder([1.839,.924,.452*s],[1.969,1.255,.452*s],.021,'iron')
  g.shell([[1.831,1.202,1.277,.011,s*.914],[1.908,1.135,1.337,.014,s*.914],[2.102,1.129,1.391,.014,s*.914],[2.259,1.148,1.403,.011,s*.914]],'carbon',.28,24)
  g.decal(3,[2.09,1.259,.93*s],[s*.221,0,0],[0,.094,0])
  g.cylinder([2.068,1.277,s*.911],[2.068,1.277,s*.935],.012,'steel')
 }
 const foil=(x,y,w,h,t)=>g.patch(48,44,(u,v)=>[x+w*(.5-.5*cos(u*TAU))+.04*(2*v-1)**2,y+t*(.5-.5*cos(u*TAU))+h*sin(TAU*u)-.015*sin(PI*u)**2,.9*(2*v-1)],'carbon',true)
 foil(1.813,1.244,.241,.021,.037)
 g.part('wing','DRS upper element','Changes incidence above the fixed main plane.','body',{wing:true})
 foil(2.043,1.281,.181,.013,.092)
 g.decal(1,null,null,null,(u,v)=>[2.043+.181*(.86-.70*v)+.02548*(2*u-1)**2,1.281+.077*(.86-.70*v)+.026*sqrt((.86-.70*v)*(.14+.70*v))+.0015,1.409*(u-.5)],40,6)
}
export function body(g){
 g.part('skin','911 GT3 RS','992.1 • 2023','body')
 for(let s of both){
  crown(g,-2.25,-.802,s,95);crown(g,1.81,2.224,s,24)
  g.patch(64,12,(u,v)=>{let x=mix(-.802,1.81,u);return bonnet(x,.84+v*.16,s)},'white')
  g.patch(64,10,(u,v)=>{let x=mix(-.802,1.81,u),t=st(x)[3],a=v*PI/2;return[x,t-.051*(1-cos(a)),s*(belt(x,t-.051)-.054+.054*sin(a))]},'white')
  for(let [x,r] of axles){
   stroke(g,u=>{let d=x+(r+.028)*cos(PI*u),y=r+(r+.028)*sin(PI*u);return[d,y,s*(belt(d,y)-.004)]},.012,'carbon',68)
   g.patch(54,5,(u,v)=>{let a=u*PI,x1=x+(r+.026)*cos(a),y=r+(r+.026)*sin(a);return [x1,y,s*mix(.552,belt(x1,y),v)]},'dark')
  }
 }
 g.box([0,.127,0],[3.62,.07,1.31],'carbon',.032)
 for(let s of both){
  g.part('quarter'+s,'Widebody arches','','body')
  for(let [a,b] of [[-2.127,-.79],[.692,2.175]])g.patch(228,24,(u,v)=>wall(mix(a,b,u),v,s),'white')
  g.shell([[-.955,.084,.173,.075,.828*s],[-.62,.105,.169,.074,.831*s],[.447,.096,.176,.071,.849*s],[.775,.071,.22,.074,.857*s]],'carbon',.55,20)
  g.part('door'+s,s>0?'Driver door':'Passenger door','','body',{door:s,act:s>0?'left':'right'})
  g.patch(80,24,(u,v)=>wall(mix(-.79,.692,u),v,s),'white')
  g.patch(48,10,(u,v)=>{let x=mix(-.786,.69,u);return[x,.175+v*.637,s*(.744+.016*sin(PI*v))]},'leather')
  for(let x of [-.79,.692]){
   stroke(g,v=>wall(x,v,s),.0035,'black')
   g.patch(24,5,(u,v)=>{let [a,b,c]=wall(x,u,s);return[a,b,mix(c,.748*s,v)]},'leather')
  }
  const dec=(x,y)=>[x,y,(belt(x,y)+.004)*s]
  g.decal(0,null,null,null,(u,v)=>dec((u-.5)*s*.897-.047,.354-.116*v),42,6)
  for(let [a,b] of [[-.789,-.51],[.415,.692]])g.patch(16,3,(u,v)=>dec(mix(a,b,u),.232+v*.103),'stripe')
  g.patch(44,2,(u,v)=>dec(mix(-.79,.692,u),.209+v*.01),'stripe')
  g.box(dec(.45,.734),[.171,.028,.013],'enamel',.006)
  g.box(add(dec(.45,.738),[0,0,.007*s]),[.158,.02,.012],'white',.005)
  g.hose([[-.592,.828,.759*s],[-.531,.875,.87*s],[-.541,.928,.912*s]],.021,'carbon')
  g.shell([[-.656,.94,.978,.032,s*.917],[-.604,.911,1.013,.089,s*.925],[-.515,.915,1.012,.094,s*.921],[-.471,.927,1.003,.075,s*.923]],'carbon',.7,30)
  g.box([-.47,.963,.923*s],[.012,.069,.154],'steel',.006)
  g.patch(54,4,(u,v)=>{let x=mix(-.789,.688,u);return [x,st(x)[3]-.053+v*.061,s*mix(belt(x,st(x)[3]-.053),.754,v)]},'white')
  g.part('blades'+s,'Aero blades','Wheelhouse discharge is separated from the body.','body')
  for(let [a,b,h,z] of [[-.919,-.718,.682,.918],[.53,.772,.649,.929],[1.565,1.884,.639,.946]]){
   g.patch(16,18,(u,v)=>[mix(a,b,u)+.072*v*v,.107+v*(h-.107),s*(z-.084*u-.029*v)],'dark')
   g.patch(14,32,(u,v)=>[mix(b,a,.54*u+.33*v)+.051*v*v,.099+(h-.087)*v,s*(z+.014*sin(u*PI)-.045*v)],'carbon')
   stroke(g,v=>[b-(b-a)*.33*v+.051*v*v,.099+(h-.087)*v,s*(z-.045*v)],.007,'enamel')
  }
 }
 glasshouse(g);face(g);tail(g)
 axles.forEach(([x,r,z,w,b],ax)=>{for(let s of both)wheel(g,x,r,z,w,b,s,ax)})
 g.part('shadow','Contact patch','','shade')
 for(let [x,z,w,d] of [[0,0,3.45,1.698],[0,0,2.941,1.245],[0,0,2.66,1.1],...axles.flatMap(([x,r,z])=>both.flatMap(s=>[[x,z*s,.72,.388],[x,z*s,.322,.24]]))])g.patch(1,1,(u,v)=>[x+(u-.5)*w*2,.002,z+(v-.5)*d*2],'shadow')
}
