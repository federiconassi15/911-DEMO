import {PI,TAU,sin,cos,sqrt,mix,smooth,clamp,spline,both,add,mul,X,Y,Z,O,T,RX,RY,RZ,M} from './geometry.mjs'
export const axles=[[-1.30,.350,.815,.275,.254],[1.157,.367,.791,.335,.267]]
const sp=(t,p)=>Math.sign(t)*Math.pow(Math.abs(t),p)
const stroke=(g,f,w,c='black',n=36)=>g.hose(Array.from({length:n+1},(_,i)=>f(i/n)),w,c,6,1)
const gauss=(x,w)=>Math.exp(-((x/w)**2))
// Hermite sections are spaced in metres. The same skin functions supply the
// bumper returns, openings, arch reveals and the door cuts at either side.
const stations=[
 // x     half-width  centre    fender crown  roll-off
 [-2.28,.721,.425,.443,.068],[-2.17,.805,.491,.555,.090],
 [-2.03,.857,.545,.663,.109],[-1.85,.900,.586,.751,.125],
 [-1.67,.927,.619,.803,.116],[-1.43,.952,.657,.839,.082],
 [-1.257,.956,.689,.844,.081],[-1.06,.941,.729,.842,.091],
 [-.806,.908,.782,.828,.102],[-.562,.887,.808,.817,.108],
 [-.237,.870,.814,.808,.119],[.131,.869,.818,.817,.115],
 [.386,.889,.815,.834,.108],[.61,.918,.827,.861,.101],
 [.85,.951,.839,.895,.092],[1.14,.962,.842,.918,.089],
 [1.435,.956,.849,.918,.103],[1.67,.933,.86,.898,.128],
 [1.861,.903,.858,.870,.136],[2.028,.867,.856,.846,.138],
 [2.171,.811,.838,.811,.110],[2.28,.684,.778,.751,.078]
]
function sample(list,x){
 let i=0
 while(i<list.length-2&&list[i+1][0]<x)i++
 const a=list[i],b=list[i+1],l=list[Math.max(0,i-1)],r=list[Math.min(list.length-1,i+2)]
 const len=b[0]-a[0],u=clamp((x-a[0])/len)
 return a.map((v,j)=>mix(v,b[j],u*u*(3-2*u))+len*u*(1-u)*((1-u)*(b[j]-l[j])/(b[0]-l[0])-u*(r[j]-v)/(r[0]-a[0])))
}
const st=x=>sample(stations,x)
const fore=-2.249,aft=2.238
function line(q,t){
 const front=smooth(q,-1.22,fore),rear=smooth(q,1.22,aft)
 const x=q+front*(.142*t*t+.241*t**5)-rear*(.202*t*t+.188*t**6)
 let [,w,h,hi,roll]=st(x)
 const k=clamp((t-.735)/.265),z=w*(t<=.735?1.086*t:.79821+.20179*sin(k*PI/2))
 const arch=smooth(t,.406,.805),blade=gauss(t-.53,.055)*gauss(x+1.40,.73)
 let y=mix(h,hi,arch)+.013*sin(t*PI)**2-.007*blade
 y-=roll*(1-cos(k*PI/2))
 // Gently tuck the leading edge into a single curved front fascia.
 y-=.115*gauss(q-fore,.143)*smooth(t,.33,.92)
 // Radius on the upper bumper edge and a continuous rolled lamp seat.
 y-=.032*gauss(q-aft,.028)+.018*gauss(q-fore,.032)
 if(x< -1.6&&z>.386){
  const u=(x+1.954)*.192-(y-.693)*.04+(z-.659)*.982
  const v=(x+1.954)*.767+(y-.693)*.63-(z-.659)*.146
  const d=-(x+1.954)*.619+(y-.693)*.751+(z-.659)*.193
  const r=Math.hypot(u/.149,v/.181)
  y+=smooth(r,1.28,.97)*clamp((-.009-d)/.751,-.018,.032)
 }
 return [x,y,z]
}
const signZ=([x,y,z],s)=>[x,y,z*s]
const cap=(x,t,s,h=0)=>add(signZ(line(x,t),s),[0,h,0])
const shoulder=q=>line(q,1)
function qAt(x){
 let a=fore,b=aft
 for(let i=0;i<19;i++){let c=(a+b)/2;if(shoulder(c)[0]<x)a=c;else b=c}
 return (a+b)/2
}
const atX=(x,t,s,h=0)=>{
 let a=fore,b=aft
 for(let i=0;i<17;i++){let c=(a+b)/2;if(line(c,t)[0]<x)a=c;else b=c}
 return cap((a+b)/2,t,s,h)
}
const frontBase=shoulder(fore)[0],tailBase=shoulder(aft)[0]
function arch(x){
 for(let [a,r] of axles){
  const u=Math.abs(x-a),d=r+.021
  if(u<d)return r+sqrt(d*d-u*u)
  if(u<d+.012)return mix(r,.144,smooth(u,d,d+.012))
 }
 return .144
}
function form(x,high,y){
 const t=clamp((high-y)/(high-.144))
 let front=gauss(x+1.3,.52),rear=gauss(x-1.157,.57)
 let door=gauss(x+.099,.756)
 let recess=gauss(x-.554,.254)*gauss(y-.445,.166)
 let swage=.012*gauss(y-.259-.031*gauss(x-.44,.4),.065)*door
 const crease=.009*gauss(y-.613,.105)*door
 let tuck=.054+.022*door-.048*front-.031*rear
 let curv=.025*sin(PI*t)*door+.041*recess+crease+.51*swage
 return -tuck*smooth(t,.01,1.12)-curv*smooth(t,0,.24)
}
function side(x,y,s,h=0){
 const [,w,h0,hi,roll]=st(x)
 let top=hi-roll
 if(x<-1.825||x>1.82)top=shoulder(qAt(x))[1]
 return [x,y,s*(w+form(x,top,y)+h)]
}
const sideTop=x=>shoulder(qAt(x))[1]
const edge=(q,t,y,s,h=0)=>{
 let [x,hi,z]=line(q,t)
 const v=clamp((hi-y)/(hi-.144)),f=q<0?-1:1
 let dx=(q<0?.007:.012)*(1-t**4)*(1-gauss(hi-y,.036))+(q<0?.024*sin(v*PI)-.020*v:.017*sin(v*PI)-.087*v**3)*(1-t**6)
 return [x+f*(dx+h*(1-t**5)),y,s*(z+t*form(x,hi,y)+h*t**5)]
}
function skin(g,s){
 const segments=[[fore,-.77,76,0],[-.77,.67,51,.748],[.67,1.68,42,.732],[1.68,aft,45,0]]
 for(let [a,b,n,start] of segments){
  const patch=(lo,hi,m)=>g.patch(n,m,(u,v)=>cap(mix(a,b,u),mix(lo,hi,v),s),'white')
  if(!start)patch(0,.732,42)
  patch(.732,1,29)
 }
 for(let q of [fore,aft])g.patch(92,24,(u,v)=>{
  const top=line(q,u)[1];return edge(q,u,mix(.144,top,v),s)
 },'white')
}
function wall(g,s,a,b,door=false){
 const n=door?85:150
 const samples=Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
 if(!door)for(let [x,r] of axles)if(x>a&&x<b){
  for(let k of both)for(let d of [0,.001,.002,.003,.005,.008,.01,.012,-.0002,-.0006,-.0012,-.002,-.004])samples.push(x+k*(r+.021+d))
 }
 const col=samples.sort((a,b)=>a-b).map(x=>[x,arch(x),sideTop(x)])
 g.patch(col.length-1,33,(u,v,i)=>{const [x,lo,hi]=col[i];return side(x,mix(lo,hi,v),s)},'white')
}
function archTrim(g,x,r,s){
 const rim=(u,d)=>{
  let a=mix(-.045,PI+.045,u)
  return [x+(r+.021+d)*cos(a),r+(r+.021+d)*sin(a)]
 }
 g.patch(94,8,(u,v)=>{
  let [a,y]=rim(u,v*.018)
  return side(a,y,s,.003+.002*sin(v*PI))
 },'white')
 g.patch(94,8,(u,v)=>{
  let [a,y]=rim(u,-.003)
  return [a,y,mix(side(a,y,s,.002)[2],s*.549,v)]
 },'rubber')
 stroke(g,u=>{let [a,y]=rim(u,-.002);return side(a,y,s,.004)},.005,'black',82)
 for(let k of both)g.patch(16,6,(u,v)=>{
  let a=x+k*(r+.024),y=mix(.142,r,u)
  return [a,y,mix(.562*s,side(a,y,s)[2],v)]
 },'rubber')
}
// The 911 flyline is continuous from the windscreen to the lower rear edge.
const canopy=[
 [-.912,.742,.715],[-.756,.838,.711],[-.49,1.027,.67],[-.228,1.195,.625],[-.014,1.278,.605],
 [.202,1.315,.588],[.4,1.322,.589],[.637,1.31,.599],[.876,1.271,.617],
 [1.086,1.212,.635],[1.303,1.126,.648],[1.563,1.004,.666],[1.782,.899,.691],[1.938,.823,.69]
]
function roof(x,k){
 let [,y,w]=sample(canopy,x),d=k*k
 return [x+(.132*smooth(x,-.108,-.877)-.153*smooth(x,.56,1.825))*d,
 y-(.033*d+.045*d*d)*(.36+.64*gauss(x-.484,.929)),w*k]
}
function pane(x,t,s){
 let [a,y,z]=roof(x,s)
 let base=st(a)[3]-.002
 let b=mix(.754,.692,smooth(a,.45,1.725))
 return [a,mix(base,Math.max(base+.001,y),t),mix(s*b,z,t)+s*.017*sin(t*PI)]
}
function glasshouse(g){
 for(let [a,b,c] of [[-.912,-.73,'enamel'],[-.73,-.081,'plexi'],[-.081,.932,'carbon'],[.932,1.718,'plexi'],[1.718,1.938,'carbon']]){
  g.part('canopy'+a,'Double-curvature glazing','','body',{glass:c==='plexi'})
  g.patch(49,44,(u,v)=>roof(mix(a,b,u),2*v-1),c)
  for(let t of [a,b])stroke(g,u=>roof(t,2*u-1),.006,'black',56)
 }
 g.part('pillars','Roof rails and C pillars','','body')
 for(let s of both){
  for(let [a,b] of [[-.83,-.075],[-.075,.94],[.94,1.835]]){
   g.patch(45,8,(u,v)=>{
    let x=mix(a,b,u),p=roof(x,s*(1-v*(.052+.157*smooth(x,.835,1.68))))
    p[1]+=.005+.005*v
    return p
   },'white')
  }
  stroke(g,u=>{const p=roof(mix(-.82,1.756,u),s);p[1]+=.005;return p},.024,'white',84)
  stroke(g,u=>add(roof(mix(-.086,1.218,u),s*.844),[0,.01,0]),.009,'carbon')
  for(let [a,b,c] of [[-.814,-.684,'white'],[.592,.647,'enamel']])g.patch(14,11,(u,v)=>pane(mix(a,b,u),v,s),c)
  const end=t=>1.357-.326*t**1.92+.03*sin(t*PI)
  // Curved trailing edge of the rear side light and flared, blended C pillar.
  g.patch(46,27,(u,v)=>{
   let x=mix(end(v),1.914,u)
   let p=pane(x,v,s)
   p[2]+=s*.072*sin(u*PI)*sin(v*PI)
   return p
  },'white')
  stroke(g,u=>pane(mix(-.695,end(0),u),0,s),.016,'enamel',75)
  stroke(g,u=>pane(mix(-.681,end(1),u),.951,s),.011,'black',76)
  stroke(g,u=>pane(end(u),u,s),.018,'enamel',25)
  for(let [a,b] of [[-.785,.65],[.65,1.911]]){
   g.patch(54,12,(u,v)=>{
    const x=mix(a,b,u),p=pane(x,0,s),q=atX(p[0],.826,s,.001)
    let o=p.map((t,i)=>mix(t,q[i],v));o[1]+=.005*sin(v*PI)
    return o
   },'white')
  }
  for(let front of [true,false]){
   g.part('sideGlass'+s+(front?1:2),'Frameless glazing','','body',{glass:true,door:front?s:0})
   g.patch(40,19,(u,v)=>pane(front?mix(-.689,.598,u):mix(.64,end(v),u),v*.954,s),'plexi')
  }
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
 g.group(M(T(...b),RY(s<0?PI:0)),()=>{
  g.lathe(O,Z,[[.001,.053],[.006,.102],[.012,.094],[.024,.08],[.031,.076],[.031,.043],[.054,.042],[.054,.025],[.013,.026]],'iron',52)
  g.ring([0,0,.033],Z,.061,.003,'alloy',52,6)
  g.ring([0,0,.006],Z,.097,.003,'enamel',52,5)
  for(let j=0;j<10;j++){const a=j*PI*.2
   g.cylinder([.084*cos(a),.084*sin(a),.012],[.084*cos(a),.084*sin(a),.026],.005,'alloy',8)
  }
  for(let j=0;j<6;j++){
   const k=(j-2.5)*.021
   g.ring([0,0,.002],Z,rr-.028+k*.37,.0005,'steel',56,3)
  }
  const a=(ax?-1:1)*s
  g.patch(32,23,(t,v)=>{let y=(v-.5)*.253
   return [a*(.181-.049*(2*v-1)**2+.028*sp(cos(t*TAU),.57)),y,-.014+.046*sp(sin(t*TAU),.48)]},'yellow',true)
  g.box([a*.153,0,-.013],[.057,.229,.082],'yellow',.026)
  for(let d of both)g.cylinder([a*.163,.071*d,.026],[a*.163,.071*d,.036],.008,'iron',10)
  g.decal(22,[a*.181,0,.036],[0,.128,0],[-.016,0,0])
 })
}
// Face panels follow the curving bumper in plan. Border radii are defined
// in the tangent plane so the openings stay round as they wrap around.
function rounded(g,fn,cx,cy,w,h,power,angle,r,mat,lip,grid=false){
 const coords=(t,k=1)=>{
  let z=sp(sin(TAU*t),power),y=sp(cos(TAU*t),power)
  return [cx+w*z*(1+angle*y)*k, cy+h*y*k]
 }
 g.patch(76,8,(u,v)=>fn(...coords(u,v),r+.004*v**3),mat,true)
 if(lip){
  g.patch(76,6,(u,v)=>fn(...coords(u,1.016-.034*v),r+.004+.009*sin(PI*v)),lip,true)
  stroke(g,u=>fn(...coords(u,.94),r+.006),.0035,'iron',80)
 }
 if(!grid)return
 const span=y=>w*Math.max(0,1-Math.abs(y)**(2/power))**(power*.5)*(1+angle*y)
 for(let y=-h+.018;y<h-.007;y+=.0175){
  const n=span(y/h)*.988
  stroke(g,t=>fn(cx+mix(-n,n,t),cy+y,r+.0055),.0014,'iron',26)
 }
 for(let z=-w+.009;z<w;z+=.016){
  let lo=1,hi=-1
  for(let i=0;i<75;i++){let k=i/37-1;if(Math.abs(z)<span(k)){lo=Math.min(k,lo);hi=Math.max(k,hi)}}
  if(lo<hi)stroke(g,t=>fn(cx+z,cy+mix(lo,hi,t)*h,r+.005),.001,'rim',6)
 }
}
function optics(g,s){
 g.part('headlamp'+s,'Four-point LED optics','Elliptical headlamp housings meet the crowns of the front wings.','body')
 // U goes across the bowl and V climbs the fender.
 const pos=(u,v,d=0)=>[-1.954+.767*v+.192*u-.619*d,.693+.63*v-.04*u+.751*d,s*(.659-.146*v+.982*u+.193*d)]
 const oval=(t,k=1,d=0)=>pos(.149*k*sin(t*TAU)*(1-.063*cos(t*TAU)),.181*k*cos(t*TAU),d)
 // Flared metal returns beneath the optic nest into the bonnet.
 g.patch(100,22,(u,v)=>{
   let a=oval(u,1.036,-.005),b=oval(u,1.128,-.081)
   let p=a.map((t,j)=>mix(t,b[j],v))
   p[1]+=.003*sin(v*PI)
   return p
 },'white',true)
 g.patch(88,20,(u,v)=>oval(u,v,.003+.028*(1-v*v)),'enamel',true)
 for(let [r,c,w,d] of [[1.047,'rubber',.004,-.003],[1.007,'black',.009,.003],[.943,'alloy',.002,.007],[.863,'rim',.007,.014],[.67,'black',.004,.025]])
  stroke(g,t=>oval(t,r,d),w,c,75)
 for(let side of both)for(let k of both){
  const l=.051*side,h=.041*k
  let lens=(u,f,d)=>pos(l+.033*cos(u*TAU)*f,h+.030*sin(u*TAU)*f,.032+d)
  g.patch(28,9,(u,v)=>lens(u,v,.004*(1-v*v)),'glass',true)
  stroke(g,t=>lens(t,1,.001),.003,'iron',28)
  stroke(g,t=>lens(.14+.24*t,.76,.006),.0025,'steel',18)
 }
 // A restrained glass reflection and a horizontal optic spine.
 stroke(g,t=>pos((t-.5)*.216,-.001,.041-.014*(2*t-1)**2),.003,'iron',32)
 stroke(g,t=>oval(.77+.167*t,.80-.037*t,.039),.002,'steel',20)
 g.part('lights'+s,'Daytime running lamps','','body',{lamp:'lights'})
 for(let side of both)for(let k of both){
  const fn=(u,v,d)=>pos(side*(.037+u*.057),k*(.092+.015*v+.001-.009*u),.031+d-.006*u)
  g.patch(14,7,(u,v)=>fn(u*1.25-.125,v*2.7-.85,0),'black')
  g.patch(14,6,(u,v)=>fn(u,v,.004),'led')
  stroke(g,u=>fn(u,.48,.005),.004,'led',11)
 }
 g.part('signal'+s,'Indicator','','body',{lamp:s})
 stroke(g,u=>oval(.391+.218*u,.849,.023),.006,'amber',28)
}
function face(g){
 g.part('facade','Central radiator','A central radiator frees space for the adjustable elements at each side.','body')
 const bumper=(t,y,r)=>edge(fore,Math.abs(t),y,t<0?-1:1,r)
 // Carbon splitter and twin turning fences.
 for(let s of both){
  g.patch(92,11,(u,v)=>edge(fore,u,.102+.067*v+.019*u*u,s,.014+.025*(1-v)**3),'carbon')
  g.patch(62,8,(u,v)=>{let p=edge(fore,u,.101+.018*u*u,s,.039);return [mix(p[0],-1.734,v),p[1],p[2]]},'black')
  g.shell([[-2.103,.121,.149,.006,s*.713],[-1.993,.101,.181,.019,s*.876],[-1.863,.099,.272,.019,s*.927],[-1.707,.1,.414,.01,s*.947]],'carbon',.55,20)
  g.patch(19,5,(u,v)=>[mix(-1.91,-1.685,u),.111+.048*u+v*.266*u*u,s*(.848+.091*v+.021*u)],'carbon')
 }
 rounded(g,bumper,0,.281,.485,.132,.276,.106,.011,'black','carbon',true)
 stroke(g,u=>bumper((u-.5)*.95,.404+.006*sin(PI*u),.034),.006,'carbon',46)
 for(let s of both){
  const fn=(z,y,d)=>bumper(s*z,y,d)
  rounded(g,fn,.708,.292,.154,.139,.349,.165,.012,'dark','carbon')
  for(let j=0;j<4;j++){
    const height=.187+j*.053
    g.patch(27,8,(u,v)=>fn(.578+u*.28,height+.011*v+.016*u*u,.018+.022*sin(PI*v)),'carbon')
    stroke(g,u=>fn(.579+u*.272,height+.006+.016*u*u,.04),.0028,'rim',22)
  }
  g.patch(26,7,(u,v)=>fn(.566+.22*u,.416+.019*v+.028*u,.031),'enamel')
  stroke(g,u=>fn(.581+.178*u,.426+.023*u,.036),.0032,'steel',18)
  stroke(g,u=>fn(.861+.022*sin(u*PI),.163+.245*u,.018),.009,'carbon',25)
  optics(g,s)
  g.part('flow'+s,'Wheelhouse vents','Air escapes upwards through the louvres above each front tyre.','body')
  // Recesses in the central bonnet with a curved inner exit lip.
  const exit=(u,v,d)=>cap(-1.785+.878*u+.055*v-.082*sin(v*PI)+.086*v*v,.037+.455*v-.005*u+.036*sin(u*PI)*v,s,d)
  g.patch(44,23,(u,v)=>exit(u,v,.005),'carbon')
  const duct=(u,v,d)=>exit(.123+.578*u+.015*v,.069+.862*v-.067*u*v,d)
  g.patch(34,22,(u,v)=>duct(u,v,.009+.019*(1-u)*sin(PI*v)),'black')
  g.patch(24,18,(u,v)=>duct(.744+.235*u,v,.012+.061*(1-u)*sin(v*PI)),'carbon')
  for(let k of [0,1])stroke(g,u=>duct(u,k,.014+.013*sin(PI*u)),.006,'carbon')
  stroke(g,u=>exit(.55+.081*sin(u*PI),u,.018+.016*sin(PI*u)),.006,'rim')
  // Hood gap, front wing strake and arch louvres.
  stroke(g,u=>cap(-2.212+1.41*u,.505+.135*u,s,.004),.0026,'iron',57)
  g.patch(34,6,(u,v)=>cap(-1.437+.54*u,.617+.019*v,s,.004+.045*u*v),'carbon')
  const slot=(x,z,h)=>cap(x,z,s,h)
  g.patch(46,8,(u,v)=>slot(-1.592+u*.602,.711+.12*v,.004),'black')
  for(let j=0;j<8;j++){
    g.patch(9,8,(u,v)=>slot(-1.58+.073*j+.056*u,.713+.116*v,.005+.022*(1-u)*(.68+.32*sin(PI*v))),'carbon')
  }
 }
 g.part('nose','Bonnet badge','','body')
 g.group(M(T(...cap(-2.099,0,1,.006)),RZ(.405)),()=>{
  g.patch(24,9,(u,v)=>[.056*(v-.5),0,.053*(u-.5)*(.17+.83*v**.22)],'gold')
  for(let s of both)g.box([.007,.002,.009*s],[.024,.002,.014],s>0?'black':'ruby')
  g.box([-.009,.003,0],[.012,.003,.012],'black')
 })
}

function tail(g){
 g.part('tail','Rear valance','Central twin outlets and aerodynamic vanes behind the rear axle.','body')
 const back=(t,y,r)=>edge(aft,Math.abs(t),y,t<0?-1:1,r)
 for(let s of both){
  const skin=(t,y,h)=>back(t*s,y,h)
  g.patch(98,18,(u,v)=>skin(u,.11+.205*v+.095*u**2,.007+.003*v),'carbon')
  g.patch(96,7,(u,v)=>skin(u,.299+.018*v+.095*u**2,.016),'black')
  for(let j=0;j<4;j++)g.patch(64,2,(u,v)=>skin(u,.174+.021*j+.007*v+.08*u*u,.014),'rim')
  // Gently bow the continuous light blade around the haunches.
  const stripe=(u,y,v)=>skin(u,y-.052*u*u,v)
  g.patch(110,12,(u,v)=>stripe(u,.607+.136*v+.013*u**5*(1-v),.005),'enamel')
  g.patch(98,5,(u,v)=>stripe(u,.689+.026*v,.011),'ruby')
  g.patch(98,3,(u,v)=>stripe(u,.701+.008*v,.015),'tail')
  g.patch(98,4,(u,v)=>stripe(u,.726+.018*v,.013),'black')
  stroke(g,u=>stripe(.56+.42*u,.638+.036*u,.015),.006,'tail')
  g.patch(48,6,(u,v)=>{let p=skin(u,.11+.097*u*u,.006);return[mix(1.622,p[0],v),.104+.097*u*u*v,p[2]]},'carbon')
  g.patch(22,9,(u,v)=>side(mix(1.65,tailBase,u),.625+.067*v-.012*u,s,.009),'enamel')
  stroke(g,u=>side(mix(1.693,tailBase,u),.672-.019*u,s,.016),.006,'tail')
  rounded(g,skin,.733,.467,.112,.011,.418,0,.013,'ruby')
  rounded(g,skin,.926,.41,.055,.16,.56,.11,.015,'black','carbon')
  for(let i=0;i<5;i++)stroke(g,u=>skin(.893+.067*u,.311+.043*i,.024),.006,'iron',7)
  const tip=[2.178,.234,s*.088]
  g.lathe(tip,X,[[0,.054],[.096,.066],[.098,.061],[.093,.055],[0,.048]],'chrome',48)
  g.cylinder(tip,[2.257,.234,s*.088],.054,'black',40)
  g.ring([2.272,.234,s*.088],X,.058,.003,'iron',52,8)
  for(let i=0;i<4;i++)g.shell([[1.58,.079,.153,.008,s*(.211+i*.142)],[2.012,.107,.232,.01,s*(.211+i*.142)],[2.205-.028*i,.137,.269,.006,s*(.211+i*.142)]],'enamel',.53,10)
  g.patch(26,12,(u,v)=>cap(1.674+.396*u,v*.576,s,.009),'enamel')
  for(let j=0;j<8;j++)stroke(g,u=>cap(1.744+j*.044,u*.562,s,.021+.032*(1-j/8)),.009,'carbon')
  g.patch(52,12,(u,v)=>cap(2.038+.168*v,.846*u,s,.02+.039*v*v),'carbon')
  stroke(g,u=>cap(2.194,.84*u,s,.06),.008,'black')
 }
 g.decal(1,null,null,null,(u,v)=>back(.618*(.5-u),.669-.032*v,.019),48,3)
 rounded(g,back,0,.469,.246,.086,.315,0,.008,'white','rim')
 g.decal(0,null,null,null,(u,v)=>back(.272*(.5-u),.498-.057*v,.022),36,4)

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
 g.part('skin','911 GT3 RS','A continuous bonnet, sculpted wings and a low, curved roofline.','body')
 for(let s of both){
  skin(g,s)
  for(let [x,r] of axles)archTrim(g,x,r,s)
 }
 g.box([0,.128,0],[3.62,.067,1.31],'carbon',.032)
 for(let s of both){
  g.part('quarter'+s,'Rear haunches and front wings','The wider arches follow the wheel openings and taper into the doors.','body')
  wall(g,s,frontBase,-.809)
  wall(g,s,.667,tailBase)
  g.shell([[-.95,.084,.173,.077,.828*s],[-.62,.104,.166,.074,.814*s],[.458,.096,.176,.088,.837*s],[.761,.085,.189,.083,.857*s]],'carbon',.54,26)
  stroke(g,u=>[mix(-.909,.757,u),.118,s*(.906-.022*sin(PI*u)+.033*u**4)],.006,'stripe')
  g.part('door'+s,s>0?'Driver door':'Passenger door','Select the door to take a seat.','body',{door:s,act:s>0?'left':'right'})
  wall(g,s,-.809,.667,true)
  g.patch(48,10,(u,v)=>[mix(-.806,.66,u),.166+v*.619,s*(.728+.011*sin(PI*v))],'leather')
  for(let x of [-.809,.667]){
   let top=sideTop(x)
   stroke(g,v=>side(x,mix(.156,top,v),s,.001),.003,'iron')
   g.patch(24,5,(u,v)=>{let [a,b,c]=side(x,mix(.166,top,u),s);return [a,b,mix(c,.741*s,v)]},'leather')
   stroke(g,v=>atX(x,.748+v*.252,s,.002),.0025,'iron',23)
  }
  const dec=(x,y)=>side(x,y,s,.0035)
  g.decal(0,null,null,null,(u,v)=>dec((u-.5)*s*.844-.105,.352-.105*v),55,9)
  for(let [a,b] of [[-.804,-.552],[.337,.664]])g.patch(24,8,(u,v)=>dec(mix(a,b,u),.241+v*.106),'stripe')
  g.patch(62,2,(u,v)=>dec(mix(-.808,.664,u),.219+v*.011),'stripe')
  g.box(dec(.421,.703),[.176,.031,.013],'rim',.007)
  g.box(add(dec(.421,.706),[0,0,.008*s]),[.158,.02,.012],'white',.005)
  g.hose([[-.556,.774,.786*s],[-.534,.807,.843*s],[-.513,.902,.904*s]],.02,'carbon')
  g.hose([[-.499,.788,.787*s],[-.486,.864,.865*s],[-.48,.912,.896*s]],.011,'carbon')
  g.shell([[-.635,.93,.946,.015,s*.915],[-.596,.9,.988,.082,s*.924],[-.528,.894,.997,.096,s*.92],[-.466,.908,.983,.077,s*.925]],'carbon',.86,36)
  g.patch(36,8,(u,v)=>[-.465,.944+.034*v*sp(cos(u*TAU),.68),s*(.925+.071*v*sp(sin(u*TAU),.68))],'steel',true)
  g.part('blades'+s,'Wheel arch blades','Carbon vanes guide air out of the wheel housings.','body')
  for(let [x,b,h,w] of [[-.908,.147,.694,.096],[1.583,.165,.592,.097]]){
   const f=(t,u,d)=>{let y=mix(b,h,t);return side(x+u*w*(1-.38*t)+.033*t*t+.016*sin(t*PI),y,s,d*(1-.58*t))}
   g.patch(16,28,(u,v)=>f(v,u,.018+.043*(1-u)),'black')
   g.patch(14,32,(u,v)=>f(v,.76+u*.44,.027+.062*sin(u*PI)),'carbon')
   stroke(g,u=>f(u,.93,.091),.004,'rim')
  }
  // The door scallop deepens and rolls into a tapered wheel arch intake.
  const scoop=(u,v,d)=>{
   let a=mix(.485,.657,v*v)-.032*sin(v*PI),b=.764-.015*v
   return side(mix(a,b,u),.162+v*.529-.041*v*u,s,d)
  }
  g.patch(24,30,(u,v)=>scoop(u,v,.009+.019*u),'black')
  g.patch(20,30,(u,v)=>scoop(.36+.51*u,v,.029+.043*sin(u*PI)*(1-v*.69)),'carbon')
  stroke(g,t=>scoop(.63,t,.075-.034*t),.006,'rim')
  stroke(g,t=>scoop(.031,t,.012),.005,'iron')
 }
 glasshouse(g);face(g);tail(g)

 axles.forEach(([x,r,z,w,b],ax)=>{for(let s of both)wheel(g,x,r,z,w,b,s,ax)})
 g.part('shadow','Contact patch','','shade')
 for(let [x,z,w,d] of [[0,0,3.45,1.698],[0,0,2.941,1.245],[0,0,2.66,1.1],...axles.flatMap(([x,r,z])=>both.flatMap(s=>[[x,z*s,.72,.388],[x,z*s,.322,.24]]))])g.patch(1,1,(u,v)=>[x+(u-.5)*w*2,.002,z+(v-.5)*d*2],'shadow')
}
