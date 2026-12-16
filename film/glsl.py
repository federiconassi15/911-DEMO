"""Film lighting and optical passes for the Eifel sequence."""
vs='''#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 base;
layout(location=3) in vec2 properties;
layout(location=4) in vec2 tex;
uniform mat4 vp,model;
uniform vec3 move;
uniform vec4 timing;
out vec3 local,norm,color,world;
out vec2 uv,props;
void main(){
 world=(model*vec4(position,1.)).xyz+move;
 local=position;norm=mat3(model)*normal;
 uv=tex;props=properties;color=base;
 if(properties.y>=10. && abs(move.x)>.0001){
 float u=timing.x, f=-world.x;
 float z=u/59.-1.4,y=u/84.+.18;
 if(properties.y==24.)world.y+=8.2*smoothstep(-1.3,-.25,timing.z);
 float dz=18.*(sin(z+f/59.)-sin(z)-f/59.*cos(z));
 float dy=7.8*(sin(y+f/84.)-sin(y)-f/84.*cos(y));
 float a=smoothstep(-.8,1.8,timing.z);
 world.z+=a*dz;
 world.y+=a*dy;
 }
 gl_Position=vp*vec4(world,1.);
}'''
quad='''#version 300 es
precision highp float;
out vec2 tc;
void main(){tc=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(tc*2.-1.,0.,1.);}'''
header='''#version 300 es
precision highp float;
precision highp sampler2DShadow;
precision highp sampler2D;
out vec4 fragColor;
uniform vec3 eye,move,solar,head,right,up;
uniform vec4 timing,optic;
uniform mat4 prev,vp;
uniform sampler2D grain,oak,ink,signs,behind,dist;
uniform sampler2DShadow casting,trees;
float sat(float f){return clamp(f,0.,1.);}
float sq(float f){return f*f;}
float a(float x,float b,float w){return 1.-smoothstep(b,b+w,abs(x));}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
vec3 ray(vec2 tc){
 vec2 v=(tc-.5-.5*optic.zw)*vec2(1.7777778,1.);
 return normalize(right*v.x+up*v.y-head*optic.x);
}
vec3 sky(vec3 d){
 float y=clamp(d.y,0.,1.);
 vec3 horizon=vec3(.939,.751,.622);
 float s=max(0.,dot(solar,d));
 vec3 base=mix(vec3(.683,.733,.762),vec3(.203,.381,.564),smoothstep(.0,.68,sqrt(y)*.88));
 base=mix(base,horizon,pow(1.-y,8.)*(.44+.51*s));
 float halos=pow(s,14.);
 vec2 q=d.xz/(y+.052);
 float cl=texture(grain,q*.104).a*.53+texture(grain,q*.032).a*.41+texture(grain,q*.245).g*.06;
 vec3 clouds=mix(vec3(.45,.527,.634),vec3(.925,.854,.734),.51+.48*halos);
 base=mix(base,clouds,smoothstep(.42,.79,cl)*smoothstep(.002,.096,y)*.84);
 return base+vec3(1.,.622,.348)*(.043*pow(s,3.)+.176*halos+.304*pow(s,177.)+.71*pow(s,1400.))+vec3(2.,1.32,.78)*smoothstep(.99989,.999962,s);
}
vec2 proj(vec3 p){return p.xz-p.y*solar.xz/solar.y;}
float staticShade(vec3 p){
 vec2 uv=(proj(p)+vec2(1330.,64.))/vec2(1664.,122.);
 float d=.970588-p.y/34.;
 return texture(trees,vec3(uv,d-.0023));
}
float dynShade(vec3 p){
 vec2 uv=(proj(p)+vec2(3.21,3.8))/vec2(13.2,6.);
 if(any(lessThan(uv,vec2(.001)))||any(greaterThan(uv,vec2(.999))))return 1.;
 return texture(casting,vec3(uv,.90-p.y*.5-.005));
}
vec3 mist(vec3 c,vec3 v,float d){
 float s=max(dot(-v,solar),0.);
 vec3 haze=mix(vec3(.526,.556,.611),vec3(.937,.696,.435),pow(s,8.));
 return mix(c,haze,1.-exp2(-.0040*d-.013*max(0.,d-290.)));
}
'''
inp='''in vec2 uv,props;
in vec3 color,local,norm,world;
'''
shadow=header+inp+'''
void main(){
 if(props.y==16.&&texture(oak,uv).a<.45)discard;
 if(props.y==12.||props.y==4.||props.y==10.)discard;
 fragColor=vec4(1.);
}'''
sky=header+'''in vec2 tc;
void main(){vec3 v=ray(tc);fragColor=vec4(sky(v),1.);}'''
circuit=header+inp+'''
float stripe(float s,float w){
 float aa=max(.009,fwidth(s)*.7);
 return 1.-smoothstep(max(.0,w-aa),w+aa,abs(s));
}
vec3 road(vec3 W,vec3 V,float sh,float dr){
 vec2 q=W.xz;float z=W.z,x=-W.x,L=abs(z);
 vec4 rock=texture(grain,q.yx*.192);
 vec4 plains=texture(grain,q.yx*.052);
 vec4 fleck=texture(grain,q*.879);
 vec4 patches=texture(grain,q*.013);
 float t=rock.r*.81+fleck.g*.45+plains.a*.39+rock.g*.36-1.0;
 float skid=(texture(grain,q.yx*vec2(.14,.008)).b-.48)*.96;
 float rubber=(.58+.42*skid)*exp(-sq(.28*(z-1.6-.002*x)));
 float grit=(.8*t-.2*skid);
 vec3 c=vec3(.335,.339,.349)*(.984-.377*rubber+.57*grit+.18*(patches.a-.5));
 float lane=abs(L-4.825);
 float line=stripe(lane,.072);
 float tag=floor((x+1.)/53.);
 float painted=mod(x+1.,53.);
 if(painted<2.1&&abs(z)<3.35){
  vec3 stencil=texture(signs,vec2(.5-.149*z,(5.+mod(tag,3.)+.99-.47*painted)/8.)).rgb;
  c=mix(c,stencil,.69*step(.58,stencil.r)*(.89+grit));
 }
 if(x<0.){
  float t=timing.z;
  float hue=.5+.5*cos(t*.485+x*.226);
  float st=a(L-6.5,.034,.168)+.08*a(L-6.5,.27,.68);
  float lines=a(mod(x,4.)-2.,.021,.39);
  vec3 f=vec3(.034,.051,.081)+vec3(.091,.123,.156)*exp(-.086*dot(world.xz,world.xz));
  f+=vec3(.23,.38,.55)*(.667*st+lines*.061)*smoothstep(2.,6.,L);
  f+=vec3(.16,.27,.372)*pow(1.-sat(V.y),6.)*(.44+.56*hue);
  f+=vec3(.84,.9,1.)*pow(1.-sat(V.y),4.)*smoothstep(-1.24,-.25,t)*max(0.,V.x);
  f+=vec3(.37,.024,.016)*exp(-sq((world.x-2.27)*.73)-sq(world.z*1.14));
  float occ=sat(1.37*exp(-dot(world.xz*world.xz,vec2(.29,.83)))+.87*exp(-38.*sq(abs(world.z)-.817)-17.*sq(world.x-(world.x>0.?1.157:-1.3))));
  return f*(1.-.942*occ)*(.931+.42*grit);
 }
 float seam=stripe(mod(z+.3,3.754)-1.81,.013)+stripe(mod(x+2.,48.)-24.,.025);
 c*=1.-.154*seam;
 c=mix(c,vec3(.861,.845,.797)*(.946+.3*t),line*.93);
 float vis=sh*dynShade(world);
 vec3 shade=vec3(.491,.577,.681);
 vec3 warm=vec3(.682,.534,.303);
 float light=dot(reflect(-V,vec3(0,1,0)),solar);
 float water=pow(max(0.,light),35.)*(.245+rock.g*.22+grit*.31);
 vec3 col=c*(shade+warm*vis)+vec3(1.,.779,.465)*water*vis;
 col+=vec3(.082,.098,.114)*pow(1.-max(V.y,.0),12.);
 vec2 p=world.xz;
 float oc=1.09*exp(-dot(p*p,vec2(.33,1.11)));
 float d=abs(p.y)-.81;
 float contact=exp(-39.*sq(d)-15.*sq(p.x-(p.x>.0?1.157:-1.30)));
 oc+=.93*contact+.254*exp(-sq((p.x+1.91)*3.)-sq(p.y));
 col*=1.-.971*min(.985,oc);
 return col;
}
void main(){
 int k=int(props.y+.5);
 vec3 w=local,V=normalize(eye-world),N=normalize(norm);
 if(dot(V,N)<0.)N=-N;
 float d=length(world-eye);
 vec3 rgb=color;
 if(k==16){
  vec4 leaf=texture(oak,uv);
  if(leaf.a<.374)discard;
  float L=.287+1.28*leaf.r/max(.1,leaf.a);
  rgb=mix(vec3(.166,.124,.088),rgb,leaf.g)*L;
  float back=smoothstep(.35,1.,dot(solar,-V));
  rgb*=vec3(1.048,.927,.82)*(.384+.63*smoothstep(.18,.997,leaf.r)+.271*leaf.b);
  rgb+=leaf.g*back*vec3(.44,.268,.051)*pow(leaf.r,3.);
  fragColor=vec4(mist(rgb,V,d),1.);return;
 }
 if(k==12){
  vec2 q=vec2(uv.x+uv.y,uv.x-uv.y)*6.54;
  float l=min(abs(fract(q.x)-.5),abs(fract(q.y)-.5));
  if(l>.022||d>27.)discard;
 }
 if(k==21)rgb*=.43+.58*texture(grain,w.xz*.19).a+.44*texture(grain,w.xz*2.88).r;
 if(k==23||k==24){
  float t=timing.z;
  float l=a(w.y-.269,.014,.028)+a(w.y-4.6,.027,.039);
  float l2=a(w.y-.269,.028,.52)+a(w.y-4.6,.041,.44);
  float rib=a(mod(w.x-.8,4.)-2.,.029,.028);
  float vertical=rib*(.026+.86*smoothstep(1.,9.,w.x+14.))*step(.4,w.y);
  float scallop=.5+.5*sin(w.x*1.57+t*.28);
  vec3 f=vec3(.025,.037,.061)+vec3(.069,.102,.127)*exp(-.235*sq(w.y-1.6))*(.4+.6*scallop);
  f+=vec3(.4,.718,1.)*(l*.74+.128*l2+vertical);
  if(k==24)f=vec3(.052,.073,.093)*(.86+.14*cos(w.y*49.))+vec3(.25,.55,1.)*a(w.y-.091,.022,.035);
  fragColor=vec4(f,1.);return;
 }
 float sh=staticShade(w);
 if(k==10){fragColor=vec4(mist(road(w,V,sh,d),V,d),1.);return;}
 if(k==14||k==18)rgb=texture(signs,uv).rgb;
 if(k==18)rgb*=.635;
 if(k==13){
  vec3 R=reflect(-V,N);
  float reflection=.23+.37*smoothstep(-.23,.368,R.y)+.11*texture(grain,vec2(w.x*.103,w.y*.056)).a;
  rgb=vec3(.419,.583,.666)*reflection*vec3(.845,.945,.955);
  rgb+=.119*pow(max(0.,dot(R,solar)),13.);
 }
 if(k==20)rgb*=.71+.97*texture(grain,w.xy*.13).a;
 if(k==11)rgb*=.772+.31*texture(grain,w.xy*.26).g+.206*(texture(grain,w.xy*.082).a-.5);
 if(k==19){
  float strip=fract(w.y*3.15);rgb*=.853+.3*sin(strip*6.28318)+.16*smoothstep(.56,.92,strip);
  rgb*=.86+.25*texture(grain,w.xy*.39).r;
 }
 float l=max(0.,dot(N,solar));
 float ambient=.74+.25*N.y;
 vec3 light=vec3(.645,.736,.884)*ambient+vec3(1.,.768,.443)*sh*(.32+.689*l);
 if(k==17||k==14)light+=.175;
 rgb*=light;
 if(k==15||k==19)rgb+=vec3(.458,.32,.184)*sh*(.48*pow(max(dot(reflect(-V,N),solar),0.),6.)+.45*pow(1.-max(0.,dot(V,N)),4.));
 if(k==17)rgb+=vec3(.14,.062,.015)*pow(max(0.,dot(-V,solar)),5.);
 fragColor=vec4(mist(rgb,V,d),1.);
}'''
motion=header+'''in vec2 tc;
void main(){
 vec3 col=texture(behind,tc).rgb;
 float b=texture(dist,tc).r;
 float Z=optic.y/(1.-b+optic.y/1450.);
 vec2 fade=tc*(1.-tc);
 vec3 dir=ray(tc);
 vec3 p=eye+dir*(Z/dot(-head,dir));
 vec4 m=prev*vec4(p,1.);
 vec2 delta=(tc-.5-.5*m.xy/max(m.w,.0001))*timing.w;
 float ell=length(delta);
 delta*=min(.177/(ell+.00001),1.);
 if(ell>.00066&&b<.999998){
   vec3 acc=vec3(0.);
   float jitter=(hash(tc*vec2(textureSize(behind,0)))-.5)*.8;
   float sum=0.;
   for(int i=0;i<19;i++){
     float t=(float(i)-9.+jitter)/19.;
     float weight=1.-1.21*abs(t);
     vec2 st=tc+t*delta;
     acc+=texture(behind,st).rgb*weight;sum+=weight;
   }
   col=acc/sum;
 }
 fragColor=vec4(col,.0);
}'''
car=header+inp+'''
uniform vec4 data;
vec3 sideReflection(vec3 R,float rough,vec3 p){
 float y=R.y,az=R.z,below=1.-smoothstep(-.19-.5*rough,.02+rough*.25,y);
 float t=p.x+9.*R.x/max(.53,abs(R.z));
 float b=texture(grain,vec2(.036*t,y*.43)).a;
 float forest=smoothstep(.15,.43,abs(az));
 float cutoff=.097+.67*forest+.29*b;
 float f=1.-smoothstep(cutoff-.11-.46*rough,cutoff+.05+.32*rough,y);
 float stands=.34+.22*b;
 float top=a(y-.42,.019,.019+.24*rough)*stands;
 float strip=a(abs(y)-.065,.017,.041+rough*.13);
 vec3 barrier=mix(vec3(.045,.065,.060),vec3(.132,.161,.163),b)*(.65+.37*stands);
 vec3 day=mix(vec3(.974,.765,.561),vec3(.359,.522,.733),sat(y*1.14));
 vec3 env=mix(day,barrier,f*forest*.946);
 float pts=f*smoothstep(.52,.92,b)*.77;
 env+=vec3(.92,.864,.745)*(top*.85+strip*.51+pts)+vec3(.062)*a(y-.724,.033,.071);
 return mix(env,vec3(.168,.187,.219)*(1.+.42*R.y),below);
}
void main(){
 int k=int(props.y+.5);
 vec3 rgb=color;
 if(k==4){vec4 inked=texture(ink,uv);if(inked.a<.389)discard;rgb=inked.rgb*(.43+.58*color);}
 vec3 V=normalize(eye-world),N=normalize(norm+vec3(.00001));
 if(dot(V,N)<0.)N=-N;
 float NoV=sat(dot(N,V)),rough=props.x;
 vec3 R=reflect(-V,N);
 float rim=pow(1.-NoV,4.);
 vec3 loc=world+vec3(-timing.x,0.,timing.y);
 float shade=dynShade(world+N*.0085)*staticShade(loc+N*.018);
 float cloud=staticShade(loc+vec3(-.2,.036,.14));
 float sun=max(0.,dot(N,solar));
 float albedo=max(0.,dot(N,normalize(vec3(.41,.73,-.386))));
 float reflection=pow(sat(dot(R,solar)),.98/(.003+rough*rough*.14));
 float sparkle=pow(sat(dot(R,solar)),9.);
 vec3 env=sideReflection(R,rough,loc);
 vec3 warm=vec3(1.,.702,.371);
 vec3 skyFill=vec3(.654,.721,.848)*(.761+.198*N.y+.122*albedo);
 vec3 bounce=vec3(.225,.135,.086)*sat(.49-N.y*.6)*(.22+.68*cloud);
 vec3 fill=skyFill+bounce;
 vec3 sunlit=warm*((sun*.776+.112)*shade+.06*cloud);
 vec3 c=rgb*(fill+sunlit);
 float grain=hash(floor(local.xy*1698.+local.z*717.))-.5;
 float glint=shade*(.261*sparkle+reflection*2.9)*(1.-rough);
 if(k==1||k==7){
    c=rgb*(.29*fill+env*1.28+.32*sunlit)+.195*rim*env+glint*warm+grain*.057*rough;
 }else if(k==2){
    float striation=sin(local.z*1684.);
    float scuff=.37*grain+.163*sin(local.z*327.)+.19*striation+.132*sin(local.z*74.);
    c=rgb*(.51*fill+1.79*sunlit)+.107*rim*env+.029*scuff+.036*env+.31*glint*warm;
    c+=vec3(.25,.234,.195)*shade*pow(sat(dot(R,solar)),6.)*(.44+.27*scuff);
 }else{
    if(k==3)c*=1.+grain*.18;
    float gloss=(1.-rough)*(1.-rough);
    float amount=(.062+.79*rim)*gloss;
    c=mix(c,env,amount)+warm*glint*(k==4?.37:.89);
    c+=env*.063*gloss+.034*rim;
    if(rough<.209)c+=.007*grain;
 }
 c*=.367+.633*smoothstep(-.023,.229,world.y);
 c*=.976;
 c-=max(c-.781,vec3(0.))*.319;
 c+=vec3(.009,.001,-.003)*pow(sat(dot(-V,solar)),3.);
 float d=length(world-eye);
 c+=vec3(.118,.074,.029)*pow(sat(dot(-V,solar)),6.)*pow(1.-NoV,3.)*smoothstep(.119,.59,world.y);
 c=mist(c,V,max(0.,d-7.));
 if(k==6)c=rgb*1.28;
 float t=timing.z;
 float daylight=smoothstep(-.38,.13,t-.028*world.x);
 if(daylight<.999){
  float pass=-3.6+6.6*fract((t+19.)/5.6);
  float b=rough*rough*.6+.021;
  float h=R.y+.058*world.x+.043*R.x;
  float window=a(h-.68-.14*R.x,.077,b)+.84*a(h-.157+.15*R.z,.019,b*.74)+.41*a(h+.48,.028,b);
  float belt=a(h+.134,.034,.076)+.86*a(h-.431+.18*R.x,.047,.118);
  float scale=.49+.46*smoothstep(-16.8,-11.,t);
  float pool=exp(-sq((world.x-pass)*.77));
  float bar=a(world.x-pass+R.z*.6,.083,b+.26);
  float illum=.069+.104*N.y+.295*max(0.,dot(N,normalize(vec3(-.337,.66,.55))))+.147*max(0.,dot(N,normalize(vec3(.44,.62,-.69))));
  float sp=(1.-rough)*(1.-rough);
  vec3 cold=vec3(.64,.798,1.);
  vec3 z=rgb*vec3(.857,.94,1.)*(max(.055,illum)*(.91+.72*pool)+.122*bar+.072)*scale;
  z+=sp*cold*(.41*window+.13*belt+.113*rim+.548*bar*(.186+window+rim));
  z+=vec3(.3,.55,1.)*pow(1.-NoV,3.)*.268;
  if(k==1)z=rgb*(.153+window*.852+.33*belt+.38*pool)+.16*cold*rim;
  if(k==7)z=cold*(.044+.456*window+.24*rim+.246*belt+.5*bar*rim);
  if(k==2)z=rgb*.482+cold*(.037*window+.036*rim+.032*pool);
  if(k==3)z*=1.+grain*.22;
  if(k==6)z=rgb*1.54*(rgb.r>.94?1.:smoothstep(-17.55,-17.35,t));
  z*=.55+.45*smoothstep(.03,.25,world.y);
  z+=cold*sp*smoothstep(-1.13,-.19,t)*pow(max(0.,-R.x),3.);
  c=mix(z,c,daylight);
 }
 if(data.x>.001&&k==4)c*=.70;
 fragColor=vec4(c,data.x>0.?.95:.385);
}'''
grade=header+'''in vec2 tc;
uniform float angle,flash;
vec3 shutter(vec3 c,float d,vec3 p){
 float x=p.x>0.?1.157:-1.30;
 float r=p.x>0.?.367:.350;
 vec2 v=p.xy-vec2(x,r);
 if(abs(p.z)<.674||abs(p.z)>1.11||dot(v,v)>.136||abs(head.z)<.067||d>26.)return c;
 if(abs(head.z)<.166&&abs(p.z)<.998)return c;
 float arc=angle/r;
 vec4 q=vp*vec4(p,1.);
 vec4 A=vp*vec4(v,0.,0.);
 vec4 B=vp*vec4(-v.y,v.x,0.,0.);
 vec3 agg=vec3(0.);
 float sum=0.;
 for(int i=0;i<31;i++){
    float s=(float(i)-15.)/31.;
    float t=arc*s;
    vec4 ndc=q+(cos(t)-1.)*A+sin(t)*B;
    vec2 h=.5+.5*ndc.xy/ndc.w;
    vec4 sampleC=textureLod(behind,h,0.);
    float weight=(1.-1.17*abs(s))*smoothstep(.16,.684,sampleC.a);
    agg+=sampleC.rgb*weight;sum+=weight;
 }
 return mix(c,agg/max(.01,sum),smoothstep(.12,2.,sum)*.961);
}
void main(){
 vec4 raw=textureLod(behind,tc,0.);
 vec3 c=raw.rgb;
 if(raw.a>.19&&angle>0.){
  float dep=texture(dist,tc).r;
  float Z=optic.y/(1.-dep+optic.y/1450.);
  vec3 dir=ray(tc);
  vec3 p=eye+dir*(Z/dot(-head,dir));
  c=shutter(c,Z,p);
 }
 vec2 uv=tc-.5;
 vec3 blur=textureLod(behind,tc,4.).rgb;
 vec3 soft=textureLod(behind,tc,2.).rgb;
 vec3 smoke=textureLod(behind,tc,6.).rgb;
 c+=.17*max(blur-.655,vec3(0.))+.082*max(soft-.62,vec3(0.))+.116*max(smoke-.533,vec3(0.));
 c+=.049*(c-soft);
 vec3 dir=ray(tc);
 float dotSun=dot(solar,-head);
 vec2 center=optic.x*vec2(.5625*dot(solar,right),dot(solar,up))/max(.05,dotSun)+.5*optic.zw;
 vec2 sunuv=center+.5;
 float occ=smoothstep(.38,.998,textureLod(behind,sunuv,5.).r);
 float light=smoothstep(-1.2,-.26,timing.z)*smoothstep(.34,.95,dotSun)*(.061+.939*occ);
 vec2 to=uv-center;
 float radius=length(to*vec2(1.778,1.));
 float glow=.165*exp(-radius*3.48)+.271*exp(-radius*11.)+.368*exp(-radius*32.);
 float horizontal=exp(-abs(to.y)*316.)*exp(-abs(to.x)*6.);
 vec3 flare=vec3(1.,.607,.252)*(glow+.23*horizontal);
 float ring=length((uv+.82*center)*vec2(1.778,1.));
 flare+=vec3(.153,.342,.421)*(.148*exp(-5.*ring)+.026*a(ring-.25,.005,.021));
 flare+=vec3(.192,.089,.057)*a(length((uv+.46*center)*vec2(1.778,1.)),.069,.071);
 c+=light*flare;
 vec2 radial=uv*vec2(1.7778,1.);
 float bokeh=exp(-92.*abs(radius-.31))+.65*exp(-135.*abs(radius-.324));
 c+=light*vec3(.012,.009,.005)*bokeh;
 float air=.5+.5*sin(.8*timing.z);
 float grey=dot(c,vec3(.24,.68,.08));
 c+=vec3(.045,.018,.002)*light*exp(-sq((to.y-.005)*33.))*(.58+.39*air);
 if(timing.z<-.6)c*=.016+.984*smoothstep(-18.,-16.73,timing.z);

 c=(c-vec3(.37))*1.064+vec3(.37);
 float lum=dot(c,vec3(.27,.58,.15));
 c=mix(c,vec3(lum),.077);
 c.b+=.033*smoothstep(.72,.993,c.r);
 c.g-=.035*smoothstep(.658,.947,c.r);
 c+=vec3(.033,.023,.014)*exp(-9.*abs(uv.y-.18))*light;
 c+=vec3(.017,.027,.039)*exp(-c*5.);
 c*=1.048-.35*dot(uv,uv);
 c+=vec3(1.,.795,.49)*flash*(.23+1.22*exp(-radius*1.37));
 c+=vec3(.0164)*(hash(gl_FragCoord.xy+timing.z*43.)-.5);
 fragColor=vec4(clamp(c,.004,1.),1.);
}'''
