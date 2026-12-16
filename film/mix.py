"""Fires on the 240 Hz simulation clock. Native 48 kHz stereo mix."""
from scipy import signal
from scipy.io.wavfile import write
import numpy as np,json
from PIL import Image,ImageFont,ImageDraw
fs=48000
T=39
n=fs*T
t=np.arange(n)/fs
tau=np.pi*2
rng=np.random.default_rng(992)
def filt(x,lo,hi):return signal.sosfilt(signal.butter(2,[lo,hi],fs=fs,btype='band',output='sos'),x)
def band(lo,hi):
 q=filt(rng.normal(size=n),lo,hi)
 return q/np.std(q)
def curve(a,b):
 v=np.clip((t-a)/(b-a),0,1)
 return v*v*(3-2*v)
def env(a,b,c,d):return curve(a,b)*curve(d,c)
def bell(a,w):return np.exp(-((t-a)/w)**2)
def late(x,sec):
 m=int(fs*sec);return np.pad(x,(m,0))[:n]
boxer=np.pad(np.fromfile('work/boxer.f32','<f4'),(0,fs*3))
trace=np.array(json.load(open('work/race/trace.json')))
speeds=np.interp(t,np.arange(len(trace))/240,trace[:,2])/210
air=env(15.7,18.3,35.6,36.57)
voice=.315*boxer*(.72+.21*curve(13,17)+.18*env(25.88,26.26,28.53,28.87))*curve(36.28,35.63)
base=filt(voice,38,15100)
echo=late(base,.049)*.13+late(base,.081)*.073+late(base,.163)*.066
mix=base+echo*curve(18.87,17.42)
bass=np.zeros(n)
for a,b,f,level in [(0,6.03,36.71,.077),(3.45,8.94,55,.053),(8.48,15.77,43.65,.054),(11.2,17.73,65.41,.039),(14.6,17.89,73.42,.032),(17.83,24.51,36.71,.065),(22.91,29.3,48.999,.051),(26.04,33.02,55,.041),(28.7,36.06,43.65,.052),(35.87,39,36.71,.103)]:
 e=env(a,a+.84,b-.9,b)
 tone=sum(np.sin(tau*(f*o*t+.14*np.sin(t*.73+o)))/o**1.25 for o in (1,2,3,4,6))
 bass+=tone*e*level
mix+=bass+band(48,142)*env(0,.92,15.66,17.72)*.021
for a,vol in [(.53,.235),(3.51,.19),(5.97,.28),(8.97,.189),(11.21,.17),(15.98,.176),(17.82,.38),(22.97,.18),(26.04,.179),(28.69,.13),(32.04,.188),(35.95,.36)]:
 q=np.maximum(t-a,0)
 mix+=vol*np.sin(tau*(38*q+.95*(1-np.exp(-43*q))))*np.exp(-3.2*q)*(q>0)
 mix+=vol*.24*bell(a,.02)*band(330,3100)
mix+=band(52,338)*.082*bell(17.68,.461)+.083*band(388,733)*bell(17.81,.18)
for a in [6,16,18.2292,19.82,22.25,34.5]:mix+=.112*band(117,820)*bell(a,.027)+.053*band(1733,5500)*bell(a,.009)
for a in [1.01,1.15,3.54,5.91,6.08,11.24]:
 q=np.maximum(0,t-a)
 mix+=.027*np.sin(q*tau*990)*np.exp(-q*58)+.035*band(400,2700)*bell(a,.007)
left=[]
for side in [-1,1]:
 wing=mix*(1+side*.083*np.sin(1.37*t))
 wing+=late(echo,.023+.011*side)*.61
 wing+=late(base,.031+side*.0054)*(.16+.075*np.sin(7*t))*air
 wing+=(.031*band(78,366)+.016*band(356,1540)+.009*band(2550,9040))*speeds*air
 wing+=.013*band(733,7800)*env(1,3.4,18,19.8)
 for a,v in [(3.49,.044),(6.64,.031),(11.17,.041),(17.83,.112),(21.54,.064),(22.98,.07),(26.04,.066),(28.74,.043),(32.05,.07),(35.91,.094)]:
  wing+=bell(a+.074*side,.211)*band(127,1228)*v
 wing+=band(261,1420)*np.interp(t,np.arange(len(trace))/240,trace[:,5])*.041
 left.append(wing*env(0,.31,38.17,38.98))
st=np.tanh(np.stack(left,axis=-1)*1.12)
st*=.77/np.max(np.abs(st))
print('peak / RMS',np.max(np.abs(st)),np.sqrt(np.mean(st**2)))
write('work/mix.wav',fs,np.round(st*32767).astype('<i2'))
im=Image.new('RGB',(1920,1080),'#060c14')
d=ImageDraw.Draw(im)
def text(y,words,sz,colour,track=0,wt=700):
 f=ImageFont.truetype('site/inter-'+str(wt)+'.ttf',sz)
 x=960-(sum(f.getlength(k) for k in words)+track*(len(words)-1))/2
 for k in words:
  d.text((x,y),k,anchor='lm',font=f,fill=colour)
  x+=f.getlength(k)+track
text(376,'FED   /   003',26,'#6daeff',7)
text(522,'911 GT3 RS',154,'#f1f6ff',-6)
text(678,'ENGINEERED FOR THE LIMIT.',28,'#d7e5f6',7,400)
im.save('work/end.png')
