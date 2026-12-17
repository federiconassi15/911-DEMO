import {TAU,PI,sin,cos,sqrt,mix,smooth,clamp,spline,both,add,mul,X,Y,Z,O,T,S,RX,RY,RZ,M,pivot} from './geometry.mjs'
export const axis=[1.49,.429,0],throwR=.0815/2,rodL=.135
export function crank(a,j,s){
 const phi=a+j*TAU/3+(s>0?0:PI),y=throwR*sin(phi),z=throwR*cos(phi)
 const theta=Math.asin(y/rodL)
 return {y,z,theta:theta*s,crown:z+s*Math.sqrt(rodL**2-y*y)}
}
export function boxer(g){
 g.group(T(...axis),()=>{
  function p(id,t,info,opts={}){g.part(id,t,info,'engine',opts)}
  p('case','Crankcase','The opposed banks keep combustion low in the chassis.',{outer:true})
  g.box(O,[.492,.193,.303],'cast',.037)
  for(let i=0;i<9;i++)g.box([-.207+i*.052,.101,0],[.016,.031,.253],'alloy',.006)
  for(let k of both){
   for(let j=0;j<=8;j++){
    const x=(j-4)*.054
    g.box([x,0,.165*k],[.009,.177,.045],'cast',.003)
    g.cylinder([x,.082,.166*k],[x,.102,.166*k],.006,'steel',6)
   }
   for(let i=0;i<3;i++){
    const y=.013+i*.018
    g.hose([[-.243,y,.15*k],[-.261,y,.12*k],[-.259,y-.02,0],[-.26,y,-.117*k],[-.242,y,-.149*k]],.005,'iron')
   }
  }
  p('sump','Dry sump','A separate oil tank and multiple scavenge stages manage oil under sustained cornering.',{move:[0,-.214,0]})
  g.box([0,-.117,0],[.46,.079,.322],'iron',.026)
  for(let j=0;j<7;j++)g.box([0,-.158,-.123+j*.041],[.414,.021,.011],'steel',.003)
  p('shaft','Crankshaft','81.5 mm stroke. Six throws drive opposed pistons.',{spin:true})
  g.cylinder([-.268,0,0],[.257,0,0],.021,'steel',28)
  g.cylinder([.23,0,0],[.25,0,0],.097,'iron',40)
  g.ring([.252,0,0],X,.077,.009,'steel')
  g.lathe([.25,0,0],X,[[0,.013],[.017,.014],[.017,.048],[.013,.064],[.008,.065],[.007,.086],[.012,.09],[.012,.098],[0,.098]],'steel',64)
  for(let i=0;i<60;i++){
   let a=i*TAU/60
   g.group(RX(a),()=>g.box([.25,.098,0],[.019,.009,.006],'alloy'))
   if(i%5===0){
    let y=.051*sin(a),z=.051*cos(a)
    g.cylinder([.26,y,z],[.271,y,z],.0058,'chrome',6)
    g.cylinder([.256,y*1.41,z*1.41],[.26,y*1.41,z*1.41],.006,'black',12)
   }
  }
  for(let s of both){
   p('head'+s,'Cylinder head','Four valves per cylinder. Inlet and exhaust camshafts use variable timing.',{outer:true,move:[0,.042,s*.491]})
   g.box([0,0,.261*s],[.458,.168,.126],'cast',.022)
   g.box([0,0,.326*s],[.452,.144,.034],'enamel',.014)
   for(let j=0;j<6;j++)for(let k of both)g.cylinder([-.204+j*.081,k*.055,.334*s],[-.204+j*.081,k*.055,.353*s],.007,'chrome',6)
   for(let k of both)g.cylinder([-.21,k*.034,s*.259],[.242,k*.034,s*.259],.015,'steel',18)
   for(let j=0;j<3;j++){
    let x=(j-1)*.138
    g.cylinder([x,0,.338*s],[x,0,.354*s],.025,'rim',24)
    g.cylinder([x,0,.354*s],[x,0,.362*s],.016,'steel',6)
    g.hose([[x,0,.36*s],[x,.014,.375*s],[x,.075,.36*s],[x+.017,.101,.283*s],[.209,.109,.21*s]],.005,'rubber')
   }
   for(let j=0;j<5;j++)g.box([-.001,-.059+j*.03,.345*s],[.415,.004,.006],'iron',.001)
   for(let k of both){
    let c=[.245,k*.037,s*.258]
    g.cylinder(c,[.264,k*.037,s*.258],.036,'steel',32)
    g.ring([.265,k*.037,s*.258],X,.028,.004,'bronze')
    g.cylinder(c,[.273,k*.037,s*.258],.011,'chrome',6)
   }
   for(const side of both){
    const y=side*.035,z=s*.293
    const name=side>0?'Intake':'Exhaust'
    p('cam'+s+':'+side,name+' camshaft','One revolution for every two crankshaft revolutions. The paired lobes actuate two valves at a time.',{cam:[s,side,y,z],move:[0,.067*side,.327*s]})
    g.cylinder([-.221,y,z],[.235,y,z],.011,'chrome',16)
    for(let j=0;j<3;j++){
     let x=(j-1)*.138+s*.028
     const offset=(j*TAU/3+(s>0?0:TAU)+(side>0?-2.5:-1.5)*PI)/2
     for(let k of both)g.group(pivot([0,y,z],RX(-offset)),()=>{
      g.cylinder([x+k*.02-.008,y,z-.006*s],[x+k*.02+.008,y,z-.006*s],.016,'steel',18)
      g.ring([x+k*.02,y,z-.006*s],X,.014,.0038,'alloy',16,6)
     })
     g.cylinder([x-.056,y,z],[x-.048,y,z],.015,'gold')
    }
    const a=[.241,y,z]
    g.lathe(a,X,[[-.015,0],[-.015,.034],[-.003,.034],[-.002,.027],[-.006,.026],[-.006,.014],[.004,.012],[.004,0]],'bronze',36)
    for(let j=0;j<25;j++)g.group(pivot(a,RX(TAU*j/25)),()=>g.box([.233,y+.034,z],[.01,.0038,.0043],'brass'))
    for(let j=0;j<6;j++){
     const v=[y+.02*sin(j*TAU/6),z+.02*cos(j*TAU/6)]
     g.cylinder([.234,...v],[.237,...v],.004,'iron',10)
    }
    g.cylinder(a,[.25,y,z],.008,'chrome',6)
    for(let j=0;j<3;j++){
     const x=(j-1)*.138+s*.028
     p('valve'+s+':'+side+':'+j,name+' valve pair','Two intake and two exhaust valves per cylinder. Lift and timing are illustrative.',{valve:[s,side,j],move:[0,side*.032,s*.239]})
     for(let k of both){
      const vx=x+k*.02,vy=y*.69
      g.cylinder([vx,vy,s*.211],[vx,y,s*.278],.0039,'chrome',10)
      g.cylinder([vx,vy,s*.208],[vx,vy,s*.218],.016,'steel',16,.006)
      for(let f=0;f<6;f++)g.ring([vx,y*(.84+.023*f),s*(.237+f*.0064)],Z,.008,.0018,'steel',9,4)
     }
    }
   }
   p('feed'+s,'Individual throttles','Each cylinder receives air through its own throttle.',{move:[0,.291,s*.106]})
   g.shell([[-.253,.155,.211,.072,.126*s],[-.179,.136,.245,.097,.126*s],[.138,.147,.242,.088,.126*s],[.229,.156,.223,.058,.126*s]],'carbon',.55,32)
   g.decal(3,[0,.258,.13*s],[.236,0,0],[0,0,-.043])
   for(let j=0;j<3;j++){
    let x=(j-1)*.138
    g.hose([[x,.038,s*.24],[x,.113,s*.238],[x,.16,s*.206],[x,.192,s*.133]],.028,'iron')
    for(let i=0;i<4;i++)g.ring([x,.111+i*.007,s*(.237-.0029*i)],Y,.029,.0018,'steel',24,6)
    g.cylinder([x,.097,s*.261],[x,.138,s*.274],.009,'brass',8)
    g.hose([[x,.138,s*.274],[x,.154,s*.276],[x+.015,.177,s*.245],[x+.019,.178,.204*s]],.004,'rubber')
    g.ring([x,.101,s*.237],Y,.03,.004,'alloy')
   }
   g.cylinder([-.204,.133,s*.273],[.216,.133,s*.273],.008,'chrome',12)
   for(let i of both)g.cylinder([i*.208,.133,s*.273],[i*.222,.133,s*.273],.011,'brass',6)
   p('headers'+s,'Exhaust manifold','Flow from each bank converges beneath the cylinders.',{move:[0,-.201,s*.206]})
   for(let j=0;j<3;j++){
    let x=(j-1)*.138
    g.hose([[x,-.058,s*.25],[x,-.149,s*(.259+j*.016)],[x+.043,-.19,s*(.233+j*.022)],[.213,-.174,s*(.197+j*.036)],[.319,-.145,s*.241]],.021,'hot',16,5)
    g.ring([x,-.098,s*(.249+j*.011)],Y,.022,.003,'steel')
   }
   g.cylinder([.261,-.162,s*.24],[.388,-.138,s*.222],.051,'steel',26)
   for(let j=0;j<3;j++){
    let x=(j-1)*.138+s*.028,m=[0,0,s*.079],a=j*TAU/3+(s>0?0:PI)
    p('throw'+j+s,'Crank pin','The paired pistons move out together.',{spin:true})
    let y=throwR*sin(a),z=throwR*cos(a)
    for(let k of both)g.hose([[x+.018*k,-y*.64,-z*.64],[x+.018*k,y,z]],.022,'iron',12)
    g.cylinder([x-.02,y,z],[x+.02,y,z],.017,'chrome')
    p('rod'+j+s,'Connecting rod','Pivoted between the crank pin and the wrist pin.',{rod:[j,s,x],move:m})
    g.ring([x,0,0],X,.019,.005,'alloy')
    g.box([x,0,s*rodL*.5],[.019,.022,rodL-.017],'steel',.005)
    for(let k of both)g.box([x,k*.011,s*rodL*.5],[.022,.004,rodL-.033],'alloy')
    g.ring([x,0,s*rodL],X,.013,.004,'chrome')
    p('piston'+j+s,'Piston '+(j+(s===1?1:4)),'102 mm nominal bore. The crank converts alternating pressure into rotation.',{piston:[j,s],move:m})
    g.lathe([x,0,0],[0,0,s],[[-.024,.044],[-.024,.049],[.018,.0508],[.025,.0498],[.026,.041],[.022,.032],[.021,0]],'alloy',36)
    for(let k=0;k<3;k++)g.ring([x,0,s*(.004+k*.006)],Z,.0502,.0014,'iron',36,4)
    g.cylinder([x-.051,0,0],[x+.051,0,0],.012,'iron')
    for(const fresh of [false,true]){
     p('charge'+j+s+Number(fresh),'Cylinder charge','Colour shows the gas above the piston.',{charge:[s,j,fresh]})
     g.cylinder([x,0,0],[x,0,s],.046,fresh?'fresh':'fire',22)
    }
    p('liner'+j+s,'Bore section','Sectioned to expose the piston skirt and rings.',{move:m,liner:true})
    g.patch(32,5,(u,v)=>[x+.055*cos(PI*u),-.055*sin(PI*u),s*(.084+v*.143)],'cast')
   }
  }
 })
}
export const cycle=(a,j=0,s=1)=>((a+j*TAU/3+(s<0?TAU:0))%(2*TAU)+2*TAU)%(2*TAU)
export function motorPose(p,s){
 let q=T(...mul(p.move||O,s.explode||0)),a=s.angle||0
 // In the interactive breakdown, clear the case so the crank stays visible.
 if(s.section&&p.id==='case')q=T(0,.388*(s.explode||0),0)
 if(p.cam){
  let [s,k,y,z]=p.cam
  q=M(q,pivot(add(axis,[0,y,z]),RX(-a/2)))
 }
 if(p.valve){
  let [s,side,j]=p.valve,phase=cycle(a,j,s)/PI
  let h=clamp(1-Math.abs(phase-(side>0?2.5:1.5))/.57)
  q=M(q,T(0,0,-s*.011*smooth(h)))
 }
 if(p.charge){
  let [s,j]=p.charge,c=crank(a,j,s).crown+s*.022
  q=M(q,T(0,0,c),S(1,1,Math.max(.001,.208-Math.abs(c))))
 }
 if(p.spin)q=pivot(axis,RX(-a))
 if(p.piston){let [j,b]=p.piston;q=M(q,T(0,0,crank(a,j,b).crown))}
 if(p.rod){
  let [j,b,x]=p.rod,{theta,y,z}=crank(a,j,b)
  q=M(q,T(0,y,z),pivot(add(axis,[x,0,0]),RX(theta)))
 }
 return q
}
export function traces(g){
 for(let s of both)for(let k=0;k<5;k++){
  const z=(.17+k*.114)*s,dy=k*.027
  let path=[[-3.13,.495+dy,z],[-2.41,.551+dy,z],[-2.004,.721+dy,z],[-1.504,.827+dy,z],[-.83,.92+dy,z],[-.16,1.311+dy,z*.88],[.46,1.412+dy,z*.86],[1.23,1.38+dy,z*.98],[2.198,1.512+dy,z*1.1],[2.98,1.669+dy,z*1.18]]
  g.part('air'+s+k,'Air path','Conceptual flow over the roof and the wing.','air',{line:path,kind:'flow'})
  g.hose(path,.0048,'stripe')
  g.part('pulse'+s+k,'Air velocity','','air',{pulse:path,offset:k*.071+s*.02,kind:'flow'})
  g.ring(O,X,.014,.009,'fresh',8,5)
 }
}
