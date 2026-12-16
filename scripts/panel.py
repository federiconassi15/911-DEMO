"""Portable static instrument faces for non-interactive 3D programs."""
from PIL import Image,ImageDraw,ImageFont
from math import *
from pathlib import Path
Path("work").mkdir(exist_ok=True)
im=Image.new('RGB',(1536,1024),'#080e17')
d=ImageDraw.Draw(im)
def text(x,y,s,n,col='white'):
 f=ImageFont.truetype('site/inter-700.ttf',n)
 d.text((x,y),s,font=f,anchor='mm',fill=col)
def dial(x,y,r,hi,a,b):
 d.ellipse((x-r,y-r,x+r,y+r),fill='#121f30',outline='#90a5ba',width=6)
 for i in range(hi*5+1):
  ang=a+(b-a)*i/(hi*5)
  f=lambda v:(x+v*cos(ang),y+v*sin(ang))
  d.line([f(r*.82 if i%5==0 else r*.92),f(r-13)],'#ff4557' if i>hi*4.6 else '#cedfee',5 if i%5==0 else 2)
  if i%5==0:text(*f(r*.71),str(i//5),32)
 d.line([(x,y),f(r*.88)],'#e03542',9)
for x in [188,407,1129,1348]:
 d.ellipse((x-151,108,x+151,410),outline='#314156',width=4)
text(284,251,'TRACK',59,'#4fa5ff')
text(1254,251,'92 °C',57)
dial(768,254,248,9,pi*.732,pi*2.31)
text(768,186,'GT3 RS',38,'#4fa5ff')
text(768,333,'N',68)
text(768,407,'0 km/h',34)
dial(1280,768,248,12,-pi/2,1.5*pi)
text(1280,849,'SPORT CHRONO',26)
text(512,690,'P O R S C H E',79)
text(512,809,'911 GT3 RS',45,'#4fa5ff')
im.save('work/instruments.png')
