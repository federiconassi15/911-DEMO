import {PI,TAU,sin,cos,mix,smooth,clamp,spline,both,add,mul,X,Y,Z,O,T,RX,RY,RZ,M,pivot} from './geometry.mjs'
export const hub=[-.273,.722,.366],tilt=-.245
export const pcm=[-.471,.692,-.003]
export const ignition=[-.452,.639,.634]
export const keyNames={start:'Ignition',lights:'Headlamps',left:'Driver door',right:'Passenger door',gas:'Accelerator',brake:'Brake',up:'Upshift',down:'Downshift',selector:'PDK selector',horn:'Horn',indL:'Left signal',indR:'Right signal',pasm:'PASM',ptv:'PTV Plus',tc:'ESC / TC',mode:'Drive mode',drs:'DRS',chrono:'Sport Chrono',page:'Track screen',pcm:'PCM',memory:'Chrono lap',resume:'Resume',hazard:'Hazards',exhaust:'Sport exhaust',lift:'Front lift',esc:'Stability',rotL:'Previous',rotR:'Next'}
export function cockpit(g){
 const part=(id,title,opts={})=>g.part(id,title,'','cab',opts)
 const action=(act,opts={})=>part('key-'+act,keyNames[act],{act,...opts})
 const disc=(p,r,d,c,n=32)=>g.cylinder(p,add(p,[d,0,0]),r,c,n)
 const tag=(i,o,w,h)=>g.decal(i,o,[0,0,-w],[0,h,0])
 const display=(o,w,h,x,y,tw,th)=>g.patch(24,12,(u,v)=>add(o,[0,h*(.5-v),w*(.5-u)]),'display',false,(u,v)=>[(x+u*tw)/1536,(y+v*th)/1024])
 part('tub','Carpet and rear firewall')
 g.box([-.05,.185,0],[1.68,.083,1.475],'dark',.024)
 g.patch(26,26,(u,v)=>[1.65*(u-.5),.227,1.492*(v-.5)],'dark')
 g.box([.819,.522,0],[.112,.656,1.491],'suede',.054)
 g.box([1.312,.842,0],[1.137,.071,1.462],'leather')
 g.box([-.833,.493,0],[.079,.55,1.47],'dark')
 for(let s of both){
  g.box([-.027,.219,s*.689],[1.652,.158,.147],'leather',.034)
  g.hose([[-.793,.797,s*.709],[-.446,1.022,s*.641],[-.099,1.211,s*.593],[.411,1.241,s*.561],[.94,1.153,s*.601],[1.719,.883,s*.699]],.052,'leather')
  g.hose([[.463,.225,s*.655],[.524,1.074,s*.636],[.58,1.206,s*.5],[.58,1.221,s*.03]],.026,'carbon',14,5)
  g.hose([[.615,1.134,.59*s],[.814,.866,.24*s],[1.24,.473,-.58*s]],.025,'carbon')
  g.hose([[.653,1.077,.574*s],[.836,.922,.654*s],[1.555,.715,.678*s]],.025,'carbon')
  g.box([.692,.549,.701*s],[.21,.552,.129],'leather',.043)
  g.box([.558,1.015,.668*s],[.077,.385,.066],'black',.026)
  part('doorcard'+s,'Door card',{door:s})
  g.box([-.017,.738,s*.717],[1.38,.134,.072],'leather',.031)
  g.box([-.106,.507,s*.692],[.789,.085,.134],'carbon',.033)
  g.box([-.126,.559,s*.681],[.738,.036,.137],'suede',.017)
  g.box([-.041,.678,s*.711],[1.29,.032,.075],'carbon',.012)
  g.hose([[-.65,.731,s*.682],[-.454,.721,s*.679],[.357,.721,s*.679],[.568,.695,s*.679]],.002,'stripe',6)
  g.hose([[.144,.516,s*.681],[-.098,.524,s*.646],[-.331,.666,s*.658]],.023,'leather')
  for(let i=0;i<4;i++)g.box([-.248+i*.043,.581,s*.655],[.031,.02,.045],'enamel',.006)
  g.lathe([-.43,.379,.745*s],[0,0,-s],[[0,.106],[.013,.11],[.019,.091],[.019,0]],'enamel')
  action(s>0?'left':'right',{door:s})
  g.hose([[-.377,.687,s*.664],[-.348,.628,s*.63],[-.259,.637,s*.637],[-.243,.684,s*.668]],.011,'blue',12)
  g.box([-.306,.673,s*.644],[.154,.017,.041],'steel',.006)
  part('bucket'+s,'Carbon full bucket')
  g.group(T(.078,0,s*.369),()=>{
   g.shell([[-.251,.279,.361,.237],[-.125,.257,.387,.26],[.151,.231,.338,.258],[.314,.28,.414,.224]],'suede',.51,30)
   const back=[[.242,.326,.244],[.291,.519,.233],[.31,.739,.26],[.323,.865,.246],[.332,.961,.137],[.351,1.115,.131],[.357,1.156,.116],[.365,1.168,.085]]
   let shape=(u,v,d)=>{let [x,y,w]=spline(back,v),z=u*2-1;return[x+d-.132*z*z*(1-smooth(v,.37,.71)),y,z*w]}
   for(let [d,c] of [[.021,'carbon'],[-.012,'suede']])g.patch(24,38,(u,v)=>shape(u,v,d),c)
   for(let k of both){
    g.hose(back.map(([x,y,w],i)=>[x-.13*(1-smooth(i,1,5)),y,k*w]),v=>.043-.027*v,'leather',10)
    g.hose(back.map(([x,y,w],i)=>[x-.13*(1-smooth(i,1,5))-.043+i*.003,y,k*w]),.0027,'blue',5)
    g.hose([[-.245,.36,k*.213],[-.114,.409,k*.227],[.152,.416,k*.219],[.212,.559,k*.206],[.227,.722,k*.233]],.042,'leather')
    g.box([.267,.869,k*.106],[.066,.077,.113],'black',.028)
    g.hose([[.234,.892,k*.099],[.169,.81,k*.105],[.105,.486,k*.121],[.037,.359,k*.098]],.019,'stripe')
   }
   for(let j=0;j<7;j++)g.box([.193+.013*j,.433+j*.059,0],[.084,.055,.311],'suede',.021)
   g.box([.334,1.055,0],[.114,.216,.248],'leather',.043)
   g.decal(3,[.274,1.072,0],[0,0,.142],[0,.033,0])
  })
 }
 part('dash','Race-Tex instrument binnacle')
 g.shell([[-.837,.604,.766,.718],[-.722,.623,.815,.755],[-.539,.638,.801,.733],[-.501,.663,.789,.724]],'suede',.27,60)
 g.box([-.575,.516,0],[.207,.21,1.455],'leather',.042)
 g.box([-.504,.621,0],[.058,.044,1.46],'carbon',.017)
 g.box([-.456,.607,0],[.016,.005,1.445],'alloy')
 g.box([-.513,.773,0],[.058,.006,1.434],'blue',.002)
 tag(3,[-.459,.637,-.421],.148,.033)
 for(let z of [-.64,.638,-.295,-.062,.062]){
  g.box([-.468,.567,z],[.039,.059,.119],'black',.013)
  for(let j=0;j<4;j++)g.box([-.451,.548+.012*j,z],[.017,.004,.106],'iron')
  g.box([-.443,.566,z],[.006,.012,.021],'alloy')
 }
 for(let s of both)g.hose([[-.482,.785,.02*s],[-.496,.793,.226*s],[-.514,.793,.542*s],[-.582,.785,.706*s]],.0018,'blue',6)
 g.box([-.533,.749,.366],[.119,.174,.453],'enamel',.046)
 g.hose([[-.47,.734,.592],[-.478,.817,.566],[-.492,.843,.394],[-.489,.839,.226],[-.471,.816,.159],[-.467,.766,.143]],.016,'suede')
 g.ring([-.458,.758,.366],X,.077,.004,'iron',58)
 part('dials','Central analogue tachometer and twin instrument screens')
 display([-.461,.758,.366],.426,.149,0,0,1536,512)
 part('pcmbase','PCM fascia')
 g.box([-.501,.692,0],[.052,.137,.279],'enamel',.012)
 g.box([-.476,.692,0],[.006,.122,.266],'iron',.002)
 action('pcm')
 display(pcm,.262,.118,0,512,1024,512)
 part('chronobase','Sport Chrono pod')
 g.box([-.641,.807,0],[.154,.06,.134],'suede',.023)
 disc([-.691,.845,0],.056,.119,'leather',44)
 g.ring([-.568,.845,0],X,.05,.004,'alloy',48)
 action('chrono')
 display([-.566,.845,0],.092,.092,1024,512,512,512)
 part('console','Centre tunnel')
 g.shell([[-.588,.234,.562,.164],[-.345,.228,.483,.151],[.006,.22,.446,.139],[.429,.228,.468,.152]],'leather',.4,28)
 g.box([-.101,.455,0],[.38,.021,.236],'carbon',.01)
 g.box([.178,.461,0],[.33,.047,.224],'suede',.022)
 for(let s of both){
  g.hose([[-.41,.483,s*.127],[-.166,.469,s*.121],[.28,.482,s*.116]],.003,'alloy')
  for(let j=0;j<6;j++)g.box([-.327+j*.042,.481,s*.089],[.034,.018,.036],j%2?'enamel':'leather',.006)
 }
 g.ring([-.199,.478,0],Y,.061,.005,'steel')
 g.decal(18,[-.113,.472,0],[.121,0,0],[0,0,-.024])
 action('selector')
 g.lathe([-.199,.473,0],Y,[[0,.055],[.01,.058],[.081,.018],[.094,.019],[.099,.028],[.166,.032],[.174,.025],[.181,0]],'suede',28)
 g.ring([-.199,.568,0],Y,.023,.004,'iron')
 tag(3,[-.164,.611,0],.043,.014)
 for(let [j,key] of ['lift','hazard','exhaust'].entries()){
  action(key)
  let z=.062*(1-j)
  g.box([-.449,.608,z],[.03,.026,.057],j===1?'ruby':'enamel',.007)
  if(j===1)g.hose([[-.433,.601,z+.008],[-.433,.615,z],[-.433,.601,z-.008],[-.433,.601,z+.008]],.0012,'white',5,1)
  else if(j===2)for(let k of both)g.ring([-.433,.609,z+.007*k],X,.005,.001,'white',14,4)
  else g.hose([[-.433,.603,z+.008],[-.433,.612,z],[-.433,.603,z-.008]],.001,'white',5,1)
 }
 part('roof','Rear-view mirror')
 g.hose([[-.163,1.216,0],[-.206,1.184,0],[-.153,1.148,0]],.013,'leather')
 g.box([-.147,1.155,0],[.042,.073,.236],'enamel',.02)
 g.box([-.125,1.155,0],[.006,.055,.214],'steel',.002)
 part('pedalbox','Pedal mounting plate')
 g.box([-.771,.371,.366],[.05,.282,.471],'black')
 for(let [k,z,w] of [['gas',.242,.063],['brake',.369,.122],['rest',.552,.077]]){
  if(k==='rest')part('footrest','Brushed metal footrest')
  else action(k)
  let h=k==='brake'?.067:.153
  g.group(M(T(-.668,.341,z),RZ(.26)),()=>{
   g.box(O,[.035,h,w],'alloy',.012)
   for(let i=-2;i<3;i++)g.box([.019,h*i/5,0],[.007,.009,w*.84],'rubber',.003)
  })
 }
 for(let [k,y,z] of [['start',.639,.634],['lights',.73,.638]]){
  part(k+'rim','Switch bezel')
  disc([-.509,y,z],.042,.052,'black')
  g.ring([-.454,y,z],X,.038,.0026,'steel')
  action(k)
  disc([-.458,y,z],.032,.015,'enamel')
  g.box([-.435,y,z],[.034,.051,.019],'iron',.006)
  g.box([-.416,y+.008,z],[.004,.029,.004],'white')
  tag(k==='start'?16:15,[-.433,y+.041,z],.047,.01)
 }
 part('column','Steering column')
 g.cylinder([-.498,.624,.366],hub,.037,'black',30)
 for(let [s,k] of [[1,'indL'],[-1,'indR']]){
  action(k)
  let z=.366+s*.202
  g.hose([[-.391,.672,.366],[-.375,.73,z-s*.081],[-.372,.739,z]],.011,'leather')
  g.cylinder([-.372,.739,z-s*.051],[-.372,.739,z+s*.023],.018,'enamel')
  for(let j=0;j<3;j++)g.ring([-.372,.739,z+s*(j*.006-.02)],Z,.018,.001,'iron')
  tag(s>0?12:13,[-.352,.739,z],.027,.01)
 }
 // Local steering coordinates use the actual 360 mm outside diameter.
 g.group(M(T(...hub),RZ(tilt)),()=>{
  part('rim','Race-Tex wheel',{wheelInput:true})
  const rim=(a,r=.161,x=0)=>[x,r*cos(a),r*sin(a)]
  g.ring(O,X,.161,.019,'suede',96,16)
  g.ring([.013,0,0],X,.15,.002,'blue',96,6)
  g.ring([.012,0,0],X,.147,.001,'iron',96,6)
  g.patch(6,18,(u,v)=>rim((u-.5)*.117,.161+.0198*cos(TAU*v),.0198*sin(TAU*v)),'blue')
  for(let j=0;j<96;j++)g.hose([rim(j*TAU/96,.15,.014),rim((j+.48)*TAU/96,.145,.013)],.00085,'white',4,1)
  for(let s of both){
   g.hose([[.001,.079,s*.136],[.005,.046,s*.147],[0,.009,s*.153],[0,-.04,.151*s]],.022,'suede')
   g.hose([[0,-.02,0],[-.002,.01,s*.097],[0,.023,s*.151]],.023,'carbon')
   g.hose([[0,-.031,s*.032],[-.002,-.092,s*.057],[0,-.145,s*.069]],.017,'carbon')
   g.hose([[.012,-.037,s*.03],[.012,-.094,s*.052],[.012,-.141,s*.066]],.003,'alloy')
   g.box([.013,.011,.106*s],[.031,.048,.077],'enamel',.014)
   g.box([.027,.014,.106*s],[.007,.03,.067],'iron',.003)
  }
  g.box([.008,-.102,0],[.014,.028,.108],'carbon',.005)
  tag(3,[.016,-.1,0],.068,.016)
  action('horn',{wheelInput:true})
  g.lathe(O,X,[[-.033,.048],[-.001,.073],[.031,.068],[.046,.059],[.05,.031],[.05,0]],'leather',56)
  g.ring([.029,0,0],X,.066,.002,'iron',60)
  g.patch(18,14,(u,v)=>[.052,.023-v*.047,(u-.5)*.043*(1-v**3*.9)],'gold')
  for(let i of both)for(let j of both)g.box([.0525,.005+j*.008,i*.009],[.001,.012,.014],i*j>0?'black':'ruby')
  g.box([.053,.003,0],[.002,.018,.013],'brass')
  tag(22,[.054,.02,0],.037,.005)
  for(let [s,k] of [[1,'down'],[-1,'up']]){
   action(k,{wheelInput:true})
   g.box([-.035,.032,s*.108],[.012,.145,.037],'iron',.006)
   g.box([-.027,.034,s*.11],[.005,.137,.029],'carbon',.002)
   tag(s>0?12:13,[-.023,.085,s*.108],.018,s>0?.004:.017)
  }
  for(let [y,z,k,slot] of [[.009,.12,'drs',11],[.009,-.12,'page',20],[.01,.087,'rotL',12],[.01,-.087,'rotR',13]]){
   action(k,{wheelInput:true})
   disc([.026,y,z],.014,.013,'black',20)
   tag(slot,[.04,y,z],.021,.007)
  }
  for(let [key,slot,y,z,ring] of [['pasm',7,-.034,.106,'blue'],['ptv',8,-.034,-.106,'blue'],['tc',9,-.08,.073,'yellow'],['mode',10,-.08,-.073,'ruby']]){
   const pt=[.013,y,z]
   part('base-'+key,'Knurled ring',{wheelInput:true})
   disc([-.006,y,z],.026,.03,'carbon')
   g.ring([.026,y,z],X,.022,.002,ring,32)
   action(key,{wheelInput:true,dial:pt})
   disc(pt,.021,.027,'rubber')
   for(let j=0;j<26;j++)g.group(M(T(...pt),RX(j*TAU/26)),()=>g.box([.014,.021,0],[.018,.0018,.0018],'iron'))
   g.ring([.041,y,z],X,.018,.001,'iron')
   g.box([.043,y+.015,z],[.004,.006,.003],'white')
   tag(slot,[.042,y,z],.031,.0078)
  }
 })
}
