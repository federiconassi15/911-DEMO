"""Generate the closing title at 2x final pixel density."""
from PIL import Image,ImageDraw
import sys
from titles import getfont,ease
def draw(t):
 im=Image.new('RGB',(3840,2160),(248,248,246))
 d=ImageDraw.Draw(im)
 def label(msg,y,size,weight,tracking,c,offset):
  f=getfont(size*2,weight)
  a=ease((t-offset)/.42)
  spaces=[f.getlength(ch)+2*tracking for ch in msg]
  left=1920-(sum(spaces)-2*tracking)/2
  y=y+18*(1-a)
  color=tuple(round(b+(v-b)*a) for b,v in zip((248,248,246),c))
  for ch,dx in zip(msg,spaces):
   d.text((left,y*2),ch,font=f,fill=color,anchor='ls')
   left+=dx
 label('FED.',511,194,True,-13,(20,20,19),.02)
 label('ENGINEERED FOR THE LIMIT',603,30,True,5,(20,20,19),.14)
 label('AI EXPERIMENTS   /   003',669,22,True,3,(18,86,216),.22)
 label('Creative direction by Federico  /  FED.',927,22,True,-.41,(56,56,55),.44)
 label('AI-assisted engineering, development and cinematic production.',965,21,False,-.16,(89,89,87),.50)
 return im
for n in range(57):
 im=draw(n/60)
 end=im.resize((1920,1080),Image.Resampling.LANCZOS).tobytes()
 sys.stdout.buffer.write(end)
for _ in range(180-57):sys.stdout.buffer.write(end)
