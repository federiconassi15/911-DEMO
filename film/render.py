"""Surfaceless GLES3 rendering. Same shader, geometry and poses as the site."""
import ctypes as C,os,json,sys,time
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('LP_NUM_THREADS','7')
GL=C.CDLL('libGLESv2.so.2')
E=C.CDLL('libEGL.so.1')
P=C.c_void_p
int32=C.c_int
flt=C.c_float
def ints(*args):return (int32*len(args))(*args)
def floats(*args):return (flt*len(args))(*args)
def check(test):
 if not test:raise RuntimeError('EGL '+hex(E.eglGetError())+' GL '+hex(GL.glGetError()))
def setup(w,h):
 for name in ['eglGetDisplay','eglCreateContext','eglCreatePbufferSurface']:
  getattr(E,name).restype=P
 d=P(E.eglGetDisplay(0));check(E.eglInitialize(d,None,None))
 config=P();n=int32()
 check(E.eglChooseConfig(d,ints(0x3033,1,0x3040,64,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038),C.byref(config),1,C.byref(n)))
 ctx=P(E.eglCreateContext(d,config,0,ints(0x3098,3,0x3038)))
 surf=P(E.eglCreatePbufferSurface(d,config,ints(0x3057,w,0x3056,h,0x3038)))
 check(E.eglMakeCurrent(d,surf,surf,ctx))
 GL.glGetString.restype=C.c_char_p
 print(GL.glGetString(0x1f01),file=sys.stderr)
def shader(vertex,fragment):
 p=GL.glCreateProgram()
 for typ,src in [(35633,vertex),(35632,fragment)]:
  sh=GL.glCreateShader(typ)
  GL.glShaderSource(sh,1,C.byref(C.c_char_p(src.encode())),None)
  GL.glCompileShader(sh)
  status=int32();GL.glGetShaderiv(sh,35713,C.byref(status))
  if not status.value:
   msg=C.create_string_buffer(4096);GL.glGetShaderInfoLog(sh,4096,None,msg);raise ValueError(msg.value)
  GL.glAttachShader(p,sh)
 GL.glLinkProgram(p);GL.glGetProgramiv(p,35714,C.byref(status));check(status.value)
 return p
def obj(name):
 n=int32();getattr(GL,'glGen'+name)(1,C.byref(n));return n.value
def texture(w,h,buf=None,depth=False):
 id=obj('Textures');GL.glBindTexture(3553,id)
 for k in (10240,10241):GL.glTexParameteri(3553,k,9728 if depth else 9729)
 for k in (10242,10243):GL.glTexParameteri(3553,k,33071)
 GL.glTexImage2D(3553,0,33190 if depth else 32856,w,h,0,6402 if depth else 6408,5125 if depth else 5121,buf)
 return id
class Renderer:
 def __init__(self,path,w,h):
  setup(w,h);self.w=w;self.h=h
  s=json.loads((path/'shaders.json').read_text())
  self.p=shader(s['vertex'],s['fragment']);self.q=shader(s['quad'],s['post'])
  self.locations={name:GL.glGetUniformLocation(program,name.encode()) for program,fields in [(self.p,['model','vp','eye','data','ink','instruments']),(self.q,['frame','depths','optics'])] for name in fields}
  for name,target in [('vertices',34962),('indices',34963)]:
   buf=(path/name).read_bytes();GL.glBindBuffer(target,obj('Buffers'))
   GL.glBufferData(target,C.c_size_t(len(buf)),buf,35044)
  for i,(n,offset) in enumerate([(3,0),(3,3),(3,6),(2,9),(2,11)]):
   GL.glEnableVertexAttribArray(i);GL.glVertexAttribPointer(i,n,5126,0,52,P(4*offset))
  im=Image.open(Path(__file__).parent.parent/'site/livery.png').convert('RGBA')
  self.ink=texture(*im.size,im.tobytes());GL.glGenerateMipmap(3553);GL.glTexParameteri(3553,10241,9987)
  panel=Image.open('work/instruments.png').convert('RGBA')
  self.panel=texture(*panel.size,panel.tobytes())
  self.fbo=obj('Framebuffers');GL.glBindFramebuffer(36160,self.fbo)
  self.c=texture(w,h);self.d=texture(w,h,depth=True)
  GL.glFramebufferTexture2D(36160,36064,3553,self.c,0)
  GL.glFramebufferTexture2D(36160,36096,3553,self.d,0)
  check(GL.glCheckFramebufferStatus(36160)==36053)
  GL.glClearColor(*map(flt,[.973,.972,.965,1]))
  GL.glBlendFunc(770,771);self.data=C.create_string_buffer(w*h*4)
  GL.glViewport(0,0,w,h);check(GL.glGetError()==0)
 def draw(self,v):
  loc=self.locations
  GL.glBindFramebuffer(36160,self.fbo)
  GL.glUseProgram(self.p);GL.glActiveTexture(33984);GL.glBindTexture(3553,self.ink)
  GL.glActiveTexture(33987);GL.glBindTexture(3553,self.panel);GL.glUniform1i(loc['instruments'],3)
  GL.glEnable(2929);GL.glDepthMask(1);GL.glClear(16640)
  GL.glUniformMatrix4fv(loc['vp'],1,0,floats(*v['c']['vp']))
  GL.glUniform3fv(loc['eye'],1,floats(*v['c']['eye']))
  blend=False
  for start,count,alpha,hot,m in v['items']:
   if alpha<.999 and not blend:
    GL.glEnable(3042);GL.glDepthMask(0);blend=True
   GL.glUniformMatrix4fv(loc['model'],1,0,floats(*m))
   GL.glUniform4fv(loc['data'],1,floats(alpha,hot,0,v.get('sweep',9)))
   GL.glDrawElements(4,count,5125,P(start*4))
  GL.glDisable(3042);GL.glDisable(2929);GL.glBindFramebuffer(36160,0)
  GL.glUseProgram(self.q)
  for i,(name,tex) in enumerate([('frame',self.c),('depths',self.d)]):
   GL.glActiveTexture(33984+i);GL.glBindTexture(3553,tex);GL.glUniform1i(loc[name],i)
  GL.glUniform4fv(loc['optics'],1,floats(v['c']['near'],v.get('focus',v['c']['d']),v.get('dof',0),v.get('wash',0)))
  GL.glDrawArrays(4,0,3)
  GL.glReadPixels(0,0,self.w,self.h,6408,5121,self.data);check(GL.glGetError()==0)
  return Image.frombuffer('RGBA',(self.w,self.h),self.data,'raw','RGBA',0,-1)
if __name__=='__main__':
 path=Path(sys.argv[1]);w=int(sys.argv[2]);h=w*9//16
 mode=sys.argv[3] if len(sys.argv)>3 else 'raw'
 if mode not in ('raw','stream'):raise ValueError('Expected raw or stream')
 render=Renderer(path,w,h)
 t=time.time()
 with open(path/'frames') as f:
  for i,line in enumerate(f):
   v=json.loads(line);im=render.draw(v)
   if "time" in v:
    from titles import titles
    im=titles(im,v)
   if mode=='stream':sys.stdout.buffer.write(im.tobytes())
   else:im.convert('RGB').save(path/('%05d.png'%v['frame']),compress_level=2)
   if i%120==0 or i==15:print(i,v['frame'],round(time.time()-t,2),'s',file=sys.stderr,flush=True)
