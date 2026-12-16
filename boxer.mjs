import {TAU,PI,sin,cos,sqrt,mix,smooth,clamp,spline,both,add,mul,X,Y,Z,O,T,RX,RY,RZ,M,pivot} from './geometry.mjs'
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
  p('sump','Dry sump','A separate oil tank and multiple scavenge stages manage oil under sustained cornering.',{move:[0,-.214,0]})
  g.box([0,-.117,0],[.46,.079,.322],'iron',.026)
  for(let j=0;j<7;j++)g.box([0,-.158,-.123+j*.041],[.414,.021,.011],'steel',.003)
  p('shaft','Crankshaft','81.5 mm stroke. Six throws drive opposed pistons.',{spin:true})
  g.cylinder([-.268,0,0],[.257,0,0],.021,'steel',28)
  g.cylinder([.23,0,0],[.25,0,0],.097,'iron',40)
  g.ring([.252,0,0],X,.077,.009,'steel')
  for(let s of both){
   p('head'+s,'Cylinder head','Four valves per cylinder. Inlet and exhaust camshafts use variable timing.',{outer:true,move:[0,.042,s*.256]})
   g.box([0,0,.261*s],[.458,.168,.126],'cast',.022)
   g.box([0,0,.326*s],[.452,.144,.034],'enamel',.014)
   for(let j=0;j<6;j++)for(let k of both)g.cylinder([-.204+j*.081,k*.055,.334*s],[-.204+j*.081,k*.055,.353*s],.007,'chrome',6)
   for(let k of both)g.cylinder([-.21,k*.034,s*.259],[.242,k*.034,s*.259],.015,'steel',18)
   p('feed'+s,'Individual throttles','Each cylinder receives air through its own throttle.',{move:[0,.176,s*.082]})
   g.shell([[-.253,.155,.211,.072,.126*s],[-.179,.136,.245,.097,.126*s],[.138,.147,.242,.088,.126*s],[.229,.156,.223,.058,.126*s]],'carbon',.55,32)
   g.decal(3,[0,.258,.13*s],[.236,0,0],[0,0,-.043])
   for(let j=0;j<3;j++){
    let x=(j-1)*.138
    g.hose([[x,.038,s*.24],[x,.113,s*.238],[x,.16,s*.206],[x,.192,s*.133]],.028,'iron')
    g.ring([x,.101,s*.237],Y,.03,.004,'alloy')
   }
   p('headers'+s,'Exhaust manifold','Flow from each bank converges beneath the cylinders.',{move:[0,-.152,s*.126]})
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
    p('liner'+j+s,'Bore section','Sectioned to expose the piston skirt and rings.',{move:m,liner:true})
    g.patch(32,5,(u,v)=>[x+.055*cos(PI*u),-.055*sin(PI*u),s*(.084+v*.143)],'cast')
   }
  }
 })
}
export function motorPose(p,s){
 let q=T(...mul(p.move||O,s.explode||0)),a=s.angle||0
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
