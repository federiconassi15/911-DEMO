export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 base;
layout(location=3) in vec2 properties;
layout(location=4) in vec2 tex;
uniform mat4 vp,model;
out vec3 world,norm,color,local;
out vec2 uv,props;
void main(){
 world=(model*vec4(position,1.)).xyz;
 norm=mat3(model)*normal;
 local=position; color=base; props=properties;uv=tex;
 gl_Position=vp*vec4(world,1.);
}`
export const fragment=`#version 300 es
precision highp float;
in vec3 world,norm,color,local;
in vec2 uv,props;
uniform vec3 eye;
uniform vec4 data;
uniform sampler2D ink,instruments;
out vec4 fragColor;
float band(float x,float w,float soft){return 1.-smoothstep(w,w+soft,abs(x));}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
void main(){
 int type=int(props.y+.5);
 if(type==5){
  vec2 q=2.*(uv-.5);
  float sh=max(0.,1.-dot(q,q));
  fragColor=vec4(.076,.063,.071,data.x*sh*sh);return;
 }
 vec3 rgb=color;
 if(type==4){vec4 inked=texture(ink,uv);if(inked.a<.42)discard;rgb=inked.rgb*(.42+.58*color);}
 if(data.z>0.){fragColor=vec4(data.z,0.,0.,1.);return;}
 if(type==8){fragColor=vec4(texture(instruments,uv).rgb,1.);return;}
 vec3 V=normalize(eye-world),N=normalize(norm+vec3(.00001));
 if(dot(V,N)<0.)N=-N;
 float rough=props.x;
 vec3 R=reflect(-V,N);
 float h=R.y+.033*world.x-.014*world.z,nh=max(dot(N,V),0.);
 float l=max(0.,dot(N,vec3(-.413,.809,.416)));
 float l2=max(0.,dot(N,vec3(.34,.55,-.76)));
 float rim=pow(1.-nh,3.8);
 float sky=smoothstep(-.26,.68,h);
 float b=rough*rough*.81+.025;
 float panels=band(h-.66-.14*R.x,.077,b)*(.46+.54*abs(R.z))+
   .78*band(h-.12+.11*R.z,.017,b*.7)*smoothstep(-.7,.1,R.x)+
   .59*band(h+.44,.039,b)*smoothstep(.2,.51,abs(R.x))+
   .88*band(R.z+.82,.033,b)*smoothstep(-.22,.42,R.y);
 float ambient=.733+.108*N.y+.158*l+.053*l2;
 // Broad softboxes and a long low white reflector on the studio floor.
 float softbox=band(h-.406+.22*R.x,.057,.118)*smoothstep(-.4,.51,abs(R.z));
 float horizon=band(h+.13+.03*R.z,.034,.074)*(.427+.573*abs(R.x));
 float refl=.145+.593*sky+.146*smoothstep(.22,.96,-h)+panels*.81;
 float grain=hash(floor(local.xy*2048.+local.z*717.))-.5;
 float glint=pow(max(0.,dot(R,vec3(-.487,.767,.417))),64.)*(1.-rough);
 vec3 c=rgb*ambient;
 if(type==1){
   float shine=refl*(1.15-.48*rough)+.12+rough*.13;
   c=rgb*(.16*ambient+shine*.84)+.08*rim+glint*.36+grain*.049*rough;
 }else if(type==2){
   float shoulder=abs(N.z);
   float strip=sin(local.z*1684.);
   float scuff=.53*grain+.17*sin(local.z*387.+1.8*cos(local.x*43.))+.18*strip;
   c=rgb*(.49+.146*N.y+.78*l+.26*l2)+.049*rim+.048*panels+.023*softbox+.026*scuff+.012*horizon;
   c*=vec3(.967,.979,1.016);
 }else if(type==7){
   c=mix(vec3(.048,.081,.13),vec3(.89,.93,.99),clamp(.19*sky+.59*panels+.44*softbox+rim,0.,1.));
 }else{
   if(type==3){vec2 p=local.xz+local.y*.7;c*=1.+.105*sin(1340.*(p.x+p.y))*sin(935.*(p.x-p.y));}
   float spec=(.113*panels+.033*sky+.44*glint+.143*softbox+.051*horizon)*pow(1.-rough,2.);
   if(type==4)spec*=.46;
   c=mix(c,vec3(refl),.024+.364*rim*(1.-rough))+spec;
   if(type==0&&rough<.19){
    // Clear coat. Broad strip reflections curve around the fender crown.
    float fall=.106*smoothstep(-.68,.37,-h)+.046*band(h+.30,.12,.43);
    float ribbon=.117*band(h-.26-.092*R.x,.036,.091)+.08*band(h-.66+.17*R.x,.109,.19);
    float skim=.08*band(h+.36+.14*R.x,.014,.078);
    vec3 pearl=rgb*(.729+.135*N.y+.123*l+.05*l2);
    vec3 clear=vec3(.92,.958,1.)*(ribbon+.029*softbox+skim+.034*sky);
    c=mix(pearl+clear-vec3(.87,.75,.66)*fall,vec3(.935,.957,.985),.27*rim);
    c+=.053*glint+.017*smoothstep(.15,.55,N.y);
    c-=max(c-.932,vec3(0.))*.81;
    c+=.011*grain;
   }
 }
 float ground=smoothstep(-.008,.19,world.y);
 c*=.81+.19*ground;
 c*=vec3(1.+.014*l2,1.,1.+.018*sky);
 if(type==6)c=rgb; if(type==0&&rough>.8)c+=grain*.058;
 if(data.y>.01)c=mix(c,vec3(.039,.35,.97),.26+.54*rim);
 fragColor=vec4(clamp(c,.013,1.),data.x);
}`
export const quad=`#version 300 es
precision highp float;
out vec2 tc;
void main(){tc=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(tc*2.-1.,0.,1.);}`
export const post=`#version 300 es
precision highp float;
in vec2 tc;
uniform sampler2D frame,depths;
uniform vec4 optics;
out vec4 fragColor;
float luminance(vec3 c){return dot(c,vec3(.3,.55,.15));}
void main(){
 vec2 d=1./vec2(textureSize(frame,0));
 float dep=texture(depths,tc).x;
 vec3 color=texture(frame,tc).rgb;
 if(dep<.99999){
  float z=1./max(.00001,1.-dep+optics.x/60.);
  float occ=0.;
  vec2 a=vec2(.889,.458);
  for(int i=0;i<12;i++){
   float t=(float(i)+1.)*.0833;
   vec2 stepv=d*a*(2.+t*22.);
   float zd=texture(depths,tc+stepv).r-dep;
   float dz=zd*z;
   occ+=smoothstep(.0021,.008+.01*t,-dz)*(1.-smoothstep(.009,.051,-dz));
   a=mat2(-.737,.676,-.676,-.737)*a;
  }
  color*=1.-occ*.044;
  float coc=min(4.,abs(1.-optics.y/(z*optics.x))*optics.z);
  if(coc>.53){vec3 sum=vec3(0.);
   for(int i=0;i<12;i++){a=mat2(-.737,.676,-.676,-.737)*a;sum+=texture(frame,tc+a*d*coc*sqrt((float(i)+1.)/12.)).rgb;}
   color=mix(color,sum/12.,smoothstep(.5,2.,coc)*.85);
  }
 }
 vec3 A=texture(frame,tc-vec2(d.x,0.)).rgb,B=texture(frame,tc+vec2(d.x,0.)).rgb;
 vec3 C=texture(frame,tc-vec2(0.,d.y)).rgb,D=texture(frame,tc+vec2(0.,d.y)).rgb;
 vec2 v=vec2(luminance(C-D),luminance(B-A));
 if(dot(v,v)>.006){
  vec2 delta=d*v/(max(abs(v.x),abs(v.y))+.0001)*.52;
  vec3 aa=(texture(frame,tc-delta).rgb+texture(frame,tc+delta).rgb)*.5;
  color=mix(color,aa*.69+.0775*(A+B+C+D),.48);
 }
 float vignette=dot(tc-.5,tc-.5);
 color*=1.015-.069*vignette;
 fragColor=vec4(color,texture(frame,tc).a);
}`
