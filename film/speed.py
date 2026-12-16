import os,sys,time,json,ctypes as C,math
from pathlib import Path
import numpy as np
from PIL import Image
from render import GL,flt,int32,P,floats,setup,shader,obj,texture,check
import glsl as g
import functools
w=int(sys.argv[1]);h=w*9//16
stream=sys.argv[2]=='stream'
data=Path('work/race')
setup(w,h)
GL.glGetUniformLocation.restype=int32
def compile(v,f):return shader(v,f)
def makebuf(target,source):
 b=obj('Buffers')
 GL.glBindBuffer(target,b);GL.glBufferData(target,C.c_size_t(len(source)),source,35044)
 return b
def array(name):
 a=obj('VertexArrays')
 GL.glBindVertexArray(a)
 for target,suffix in [(34962,'V'),(34963,'I')]:
  makebuf(target,(data/(name+suffix)).read_bytes())
 for i,(n,offset) in enumerate([(3,0),(3,3),(3,6),(2,9),(2,11)]):
  GL.glEnableVertexAttribArray(i);GL.glVertexAttribPointer(i,n,5126,0,52,P(4*offset))
 check(GL.glGetError()==0)
 return a
car=array('car');way=array('road')
VAO=obj('VertexArrays');GL.glBindVertexArray(VAO)
road=compile(g.vs,g.circuit);solid=compile(g.vs,g.car);sky=compile(g.quad,g.sky)
shadow=compile(g.vs,g.shadow);motion=compile(g.quad,g.motion);grade=compile(g.quad,g.grade)
GL.glDisable(2884);GL.glDepthFunc(513)
def tex(W,H,buf=None,depth=False,shadow=False,repeat=False,mip=False):
 t=texture(W,H,buf,depth)
 if repeat:
  for k in (10242,10243):GL.glTexParameteri(3553,k,10497)
 if mip:
  GL.glGenerateMipmap(3553);GL.glTexParameteri(3553,10241,9987)
 if shadow:
  GL.glTexParameteri(3553,34892,34894);GL.glTexParameteri(3553,34893,515)
  for k in (10240,10241):GL.glTexParameteri(3553,k,9729)
 check(GL.glGetError()==0)
 return t
def buffer(W,H,depthOnly=False):
 id=obj('Framebuffers');GL.glBindFramebuffer(36160,id)
 c=0
 if not depthOnly:
  c=tex(W,H);GL.glFramebufferTexture2D(36160,36064,3553,c,0)
 else:
  GL.glDrawBuffers(1,C.byref(int32(0)));GL.glReadBuffer(0)
 d=tex(W,H,depth=True,shadow=depthOnly)
 GL.glFramebufferTexture2D(36160,36096,3553,d,0)
 check(GL.glCheckFramebufferStatus(36160)==36053)
 return id,c,d,W,H
track=buffer(w,h);picture=buffer(w,h)
field=buffer(16384,1536,True);parts=buffer(2048,1024,True)
def target(layer):
 if not layer:GL.glBindFramebuffer(36160,0);GL.glViewport(0,0,w,h)
 else:GL.glBindFramebuffer(36160,layer[0]);GL.glViewport(0,0,*layer[-2:])
def bind(n,t):
 GL.glActiveTexture(33984+n);GL.glBindTexture(3553,t)
def bindmat(name,v):
 loc=find(ps,name)
 if loc>=0:GL.glUniformMatrix4fv(loc,1,0,floats(*v))
def vec(name,v):
 loc=find(ps,name)
 if loc>=0:getattr(GL,'glUniform%dfv'%len(v))(loc,1,floats(*v))
@functools.lru_cache(None)
def find(p,s):return GL.glGetUniformLocation(p,s.encode())
def use(p):
 global ps
 GL.glUseProgram(p);ps=p
zero=[0.,0.,0.];identity=np.eye(4).ravel().tolist()
sun=np.array([-.96,.162,.133]);sun=(sun/np.linalg.norm(sun)).tolist()
def sunvp(u,m,z,n,a,b):
 return [2/m,0,0,0,-sun[0]/sun[1]*2/m,-sun[2]/sun[1]*2/n,-2/b,0,0,2/n,0,0,2*u/m-1,2*z/n-1,a*2-1,1]
ink=Image.open('site/livery.png').convert('RGBA')
imgs=[tex(*ink.size,ink.tobytes(),mip=True),tex(1024,1024,(data/'noise').read_bytes(),repeat=True,mip=True),tex(3072,768,(data/'oak').read_bytes(),mip=True),tex(2048,2048,(data/'banners').read_bytes(),mip=True),parts[2],field[2]]
for i,t in enumerate(imgs):bind(i,t)
for p in (road,solid,sky,shadow,motion,grade):
 use(p)
 for i,uniform in enumerate(['ink','grain','oak','signs','casting','trees','behind','dist']):
  l=find(p,uniform)
  if l>=0:GL.glUniform1i(l,i)
 vec('solar',sun);bindmat('model',identity)
check(GL.glGetError()==0)
frames=[json.loads(line) for line in open(data/'frames')]
partsList=json.load(open(data/'chunks.json'))
def draw(s,n):GL.glDrawElements(4,n,5125,P(s*4))
def drawcar(f):
 GL.glBindVertexArray(car)
 for s,n,omega,_,mat in f['items']:
  bindmat('model',mat);vec('data',[omega,0.,0.,0.]);draw(s,n)
GL.glDepthMask(1);GL.glEnable(2929)
use(shadow);vec('move',zero);bindmat('model',identity)
target(field);GL.glClear(256)
GL.glBindVertexArray(way)
bindmat('vp',sunvp(1330.,1664.,64.,122.,.970588,34.))
draw(6,os.path.getsize(data/'roadI')//4-6)
check(GL.glGetError()==0)
target(parts);GL.glClear(256)
bindmat('vp',sunvp(3.21,13.2,3.8,6.,.90,2.));drawcar(frames[0])
check(GL.glGetError()==0)
pixels=C.create_string_buffer(w*h*4)
def screen(p,v):
 GL.glBindVertexArray(VAO);GL.glDisable(2929);common(p,v);GL.glDrawArrays(4,0,3)
def common(p,v):
 use(p)
 c=v['cam']
 for nm,key in [('right','r'),('up','u'),('head','n'),('eye','eye')]:vec(nm,c[key])
 vec('timing',[v['s'],v['y'],v['t'],v['shutter']])
 vec('optic',[v['lens'],c['near'],*c['shift']])
 bindmat('vp',c['vp'])
def frame(v):
 c=v['cam'];s=v['s'];t=v['t']
 target(track);GL.glClear(256)
 screen(sky,v)
 common(road,v);vec('move',[s,0,-v['y']])
 GL.glEnable(2929);GL.glBindVertexArray(way)
 if s<260:draw(0,6)
 for x,y,a,n in partsList[1:]:
  if t<-1.29 and y>2:continue
  if (x>s+436 or (s<-19.9 and t<-1.29 and x>=0)) or y<s-284:continue
  if c['n'][0]>.64 and y<s-c['eye'][0]-58:continue
  if c['n'][0]<-.66 and x>s+79:continue
  draw(a,n)
 check(GL.glGetError()==0)
 target(picture);GL.glClear(256)
 bind(6,track[1]);bind(7,track[2])
 use(motion);bindmat('prev',v['prev']);screen(motion,v)
 common(solid,v);vec('move',zero);GL.glEnable(2929);drawcar(v)
 check(GL.glGetError()==0)
 target(None);bind(6,picture[1]);GL.glGenerateMipmap(3553);GL.glTexParameteri(3553,10241,9985)
 bind(7,picture[2])
 use(grade)
 vec('angle',[v['vel']/v['fps']*v['shutter']]);vec('flash',[.271*math.exp(-((t+.26)/.22)**2)])
 screen(grade,v)
 GL.glReadPixels(0,0,w,h,6408,5121,pixels);check(GL.glGetError()==0)
 return Image.frombuffer('RGBA',(w,h),pixels,'raw','RGBA',0,-1)
T=time.time()
nums=list(range(len(frames))) if len(sys.argv)<=3 else [int(s) for s in sys.argv[3:]]
for j,i in enumerate(nums):
 im=frame(frames[i])
 if stream:sys.stdout.buffer.write(im.tobytes())
 else:im.convert('RGB').save('work/review/road-%03d.png'%i,compress_level=1)
 if j%30==0 or j==5:print(j,i,round(time.time()-T,3),file=sys.stderr,flush=True)
