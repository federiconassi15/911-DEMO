# Type plates, road markings and repeatable PBR channels for the animated circuit
from PIL import Image,ImageFont,ImageDraw
import numpy as np
from scipy.ndimage import gaussian_filter
rng=np.random.default_rng(2160)
N=1024
def band(a,b=None):
 v=gaussian_filter(rng.normal(size=(N,N)),[a,a if b is None else b],mode='wrap')
 return (v-v.mean())/v.std()
channels=[band(.16),band(1.33)*.58+band(3.55)*.34+band(11)*.23+band(28)*.22,band(14,1.3)*.65+band(51,4.7)*.4+band(83,6.1)*.32,band(1)*.42+band(2.4)*.36+band(7)*.5+band(19)*.55+band(67)*.71]
np.clip(np.stack(channels,-1)*45+128,0,255).astype('uint8').tofile('work/race/noise')
W,H=2048,256
im=Image.new('RGBA',(W,H*8))
dr=ImageDraw.Draw(im)
def text(i,s,x,y,n,colour,face='700',tracking=0):
 f=ImageFont.truetype('site/inter-'+face+'.ttf',n)
 prev=x-.5*sum(f.getlength(k)+tracking for k in s)
 for a in s:
  dr.text((prev,H*i+y),a,font=f,anchor='ls',fill=colour)
  prev+=tracking+f.getlength(a)
def bg(i,c):dr.rectangle([0,H*i,W,H*(i+1)-1],c)
navy='#102039'
for i,(s,c,b) in enumerate([('NÜRBURGRING','white','#142037'),('NORDSCHLEIFE','white','#0d3d88'),('BILSTEIN','#1e408b','#e8e8d9'),('NÜRBURGRING','white','#aa1325'),('PORSCHE','black','white'),('EIFEL','#dadad2','#404345'),('GT3 RS','#caccc2','#565956'),('911','#cbcdd5','#45454a')]):
 bg(i,b)
 text(i,s,1024,190,170,c,tracking=15)
 if i==0:
  for x in [80,1829]:
   for k in range(3):dr.rectangle([x,60+k*49,x+126,110+k*49],['#151517','#d13132','#ffc922'][k])
open('work/race/banners','wb').write(im.tobytes())
