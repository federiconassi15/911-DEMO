"""Fires on the 240 Hz simulation clock. Native 48 kHz stereo mix."""
from scipy import signal
from scipy.io.wavfile import write
import numpy as np,json
fs=48000
T=90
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
trace=np.asarray(json.load(open('work/race/trace.json')))
speeds=np.interp(t,np.arange(len(trace))/240,trace[:,2])/230
boxer=np.fromfile('work/boxer.f32','<f4')
assert len(boxer)==n
air=env(73.92,75.03,85.64,87.05)
perspective=1-.79*curve(84.76,87)
voice=.356*boxer*perspective*(.79+.24*curve(72,74.62)+.15*env(81.93,82.11,83.8,84.12))*curve(87.16,86.76)
base=filt(voice,39,15800)
echo=late(base,.049)*.13+late(base,.081)*.073+late(base,.163)*.066
mix=base+echo*curve(75.43,74.31)
# A low interval beneath the orbit, a dry pulse on each mechanical beat.
def slice_at(a,b):return slice(round(max(0,a)*fs),min(n,round(b*fs)))
for k,(a,b,f) in enumerate([(0,7,36.71),(3,12,55),(6.2,15.8,43.65),(10.9,18.3,36.71),(15.3,24,55),(20,28.8,73.42),(23,33.3,43.65),(26.53,39.6,36.71),(33,44,55),(36,46.4,65.41),(41.1,47.51,73.42),(47.6,55.88,36.71),(54,62.3,43.65),(59,67,55),(63.47,73.71,36.71),(67.2,75.17,73.42),(73.3,82.56,43.65),(78.46,86.96,55),(86.87,90,36.71)]):
 sl=slice_at(a,b);u=t[sl]-a;L=b-a
 e=np.minimum(1,np.maximum(0,np.minimum(u*1.7,(L-u)*.74)))
 mix[sl]+=sum(np.sin(tau*(f*o*u+.1*np.sin(u*.72+o)))/o**1.17 for o in (1,2,3,4,6))*e*(.05 if k<10 else .036)
beats=[.45,2.6,6.5,9.5,12,13.35,15.5,17.2,21.39,22.5,26.54,28.71,31.49,33,35.88,36,37.18,38.36,39.55,40.73,43.5,45.43,46,47,50,52.6,54,56.34,61.4,64.1,65,68.12,70.54,72.1,74.5,79.3,82.1,84,86.98]
low=band(60,337);body=band(347,1520);high=band(2000,7110)
for k,a in enumerate(beats):
 sl=slice_at(a-.8,a+1.6);u=t[sl]-a;q=np.maximum(0,u)
 vol=.3 if a in (74.5,86.98,15.5,36) else .12 if a<47 else .095
 mix[sl]+=vol*(np.sin(tau*(38*q+.95*(1-np.exp(-43*q))))*np.exp(-3.2*q)+.175*body[sl]*np.exp(-(u/.013)**2))
 if a in (6.5,12,15.5,22.5,26.54,36,43.5,65,72.1,74.5,86.98):
  mix[sl]+=(.07*low[sl]+.027*body[sl])*np.exp(-((u+.05)/.33)**2)
for a in [7.6,8.98,12.95,13.13,13.36,17.16,19.65,26.77,27.28,27.87,28.26,30.5,33.8,35.86,39.53,43.97,44.22,46.04,47,47.22,52.57,54.1,64,68.32,69.27,70.34]:
 sl=slice_at(a-.031,a+.23);q=t[sl]-a
 mix[sl]+=.074*body[sl]*np.exp(-(q/.014)**2)+.052*high[sl]*np.exp(-(q/.005)**2)+.043*np.sin(tau*942*q)*np.exp(-55*np.abs(q))
mix+=.017*low*env(0,.61,45,46)+.01*body*env(47,47.28,47.45,47.68)
left=[]
for side in [-1,1]:
 wing=mix*(1+side*.063*np.sin(1.37*t))
 wing+=late(echo,.023+.011*side)*.56
 wing+=late(base,.031+side*.0054)*(.16+.075*np.sin(7*t))*air
 wing+=(.031*band(78,366)+.016*band(356,1540)+.009*band(2550,9040))*speeds*air
 wing+=.005*band(733,7800)*env(1,3.4,45,46)
 for a in [6.5,13.57,17.41,26.61,33,40.61,43.54,65.1,69.12,73.98,74.5,79.3,82.1,84,86.99]:
  sl=slice_at(a-1,a+1);wing[sl]+=.044*body[sl]*np.exp(-((t[sl]-a-.082*side)/.213)**2)
 wing+=band(261,1420)*np.interp(t,np.arange(len(trace))/240,trace[:,5])*.041
 left.append(wing*env(0,.31,89.12,89.96))
st=np.tanh(np.stack(left,axis=-1)*1.3)
st*=.81/np.max(np.abs(st))
print('peak / RMS',np.max(np.abs(st)),np.sqrt(np.mean(st**2)))
write('work/mix.wav',fs,np.round(st*32767).astype('<i2'))
