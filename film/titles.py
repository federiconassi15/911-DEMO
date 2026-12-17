"""Transparent type and instrument plates. Design coordinates 1920 × 1080."""
from math import pi,sin,cos
from pathlib import Path
from functools import lru_cache
from PIL import Image,ImageFont,ImageDraw
FONT=Path(__file__).parent.parent/'site'
@lru_cache(None)
def getfont(n,b):
 return ImageFont.truetype(str(FONT/('inter-%s.ttf'%('700' if b else '400'))),n)
def clamp(t):return max(0.,min(1.,t))
def ease(t):
 t=clamp(t)
 return t*t*(3-2*t)
INK='#161716';ACCENT='#1256d8';GREY='#555955';PALE='#c4c5c0'
def titles(im,f):
 s=im.width/1920
 overlay=dr=origin=fade=None
 t=f['time'];m=f['signals']
 def plate(box,alpha=1.,yoff=0):
  nonlocal overlay,dr,origin,fade
  origin=(box[0],box[1],yoff);fade=alpha
  overlay=Image.new('RGBA',(round(box[2]*s),round(box[3]*s)))
  dr=ImageDraw.Draw(overlay)
 def paste():
  if fade<=0:return
  x,y,j=origin
  if fade<.999:overlay.putalpha(overlay.getchannel('A').point(lambda i:i*fade))
  im.paste(overlay,(round(x*s),round((y+j)*s)),overlay)
 def p(x,y):return round(x*s),round(y*s)
 def label(x,y,string,n,b=False,c=INK,space=0,center=False):
  font=getfont(max(5,round(n*s)),b)
  if not space:dr.text(p(x,y),string,font=font,fill=c,anchor='ms' if center else 'ls');return
  widths=[font.getlength(a)/s+space for a in string]
  if center:x-=(sum(widths)-space)/2
  for a,w in zip(string,widths):
   dr.text(p(x,y),a,font=font,fill=c,anchor='ls');x+=w
 def line(x,y,u,v,c=INK,width=2):dr.line((p(x,y),p(u,v)),fill=c,width=max(1,round(width*s)))
 def timebox(a,b,d=.44):return min(ease((t-a)/d),ease((b-t)/d))
 if .16<t<2.6:
  q=timebox(.16,2.6,.57)
  plate((0,35,1920,225),q,22*(1-q))
  label(960,165,'2023.',122,True,INK,-7,True);paste()
 if 2.56<t<6.45:
  q=timebox(2.56,6.45,.53);plate((0,36,1920,222),q,26*(1-q))
  label(960,61,'F E D .    /    A I   E X P E R I M E N T S     0 0 3',19,True,ACCENT,0,True)
  label(960,172,'911 GT3 RS',103,True,INK,-6,True);paste()
 if 22.49<t<26.54:
  q=timebox(22.49,26.54,.6);plate((116,302,650,451),q,24*(1-q))
  line(5,31,56,31,ACCENT,6);label(81,39,'NATURALLY ASPIRATED',23,True,ACCENT,4)
  label(0,193,'4.0 litre',112,False,INK,-6)
  label(0,299,'Flat-six.',125,True,INK,-6)
  label(7,383,'525 PS    /    9,000 rpm',35,False,GREY,-1);paste()
 if 28.5<t<32.93:
  q=timebox(28.5,32.93,.48)
  plate((102,71,580,207),q,14*(1-q))
  label(0,39,'01    /    ASSEMBLY',21,True,ACCENT,2)
  label(0,118,'Six cylinders.',57,True,INK,-2);paste()
 if 36.06<t<40.73:
  q=timebox(36.06,40.73,.4)
  plate((336,885,1248,163),q,17*(1-q))
  label(624,39,'01     /     FOUR-STROKE CYCLE     /     ILLUSTRATIVE',18,True,GREY,2,True)
  for i,name in enumerate(['Power','Exhaust','Intake','Compression']):
   x=312*i
   line(x+8,78,x+304,78,PALE,3)
   line(x+8,78,x+8+296*clamp(m['phase']/pi-i),78,ACCENT,5)
   label(x+156,133,name,30,True,ACCENT if i==m['stroke'] else GREY,0,True)
  paste()
 if 45.4<t<50 or 52.6<=t<63.91:
  q=timebox(45.4,50,.39) if t<50 else timebox(52.6,63.91,.39)
  plate((87,157,543,810),q,20*(1-q))
  cx,cy,r=271,330,218
  g=m['gear'];rpm=int(m['rpm']);u=rpm/9000
  title='DRIVETRAIN' if g else 'TEST BENCH'
  label(cx,45,('03    /    ' if g else '02    /    ')+title,23,True,ACCENT,3,True)
  for i in range(63):
   a=(135+270*i/62)*pi/180
   x,y=cos(a),sin(a);major=i%5==0
   l=26 if major else 13
   line(cx+r*x,cy+r*y,cx+(r-l)*x,cy+(r-l)*y,ACCENT if i>57 else INK if i<=62*u else PALE,5 if major else 3)
  a=(135+270*u)*pi/180
  if rpm>0:dr.arc([p(cx-r+40,cy-r+40),p(cx+r-40,cy+r-40)],135,135+270*u,ACCENT,max(1,round(6*s)))
  line(cx+(r-65)*cos(a),cy+(r-65)*sin(a),cx+(r+12)*cos(a),cy+(r+12)*sin(a),ACCENT,9)
  label(cx,351,f'{rpm:,}',76,True,INK,-3,True)
  label(cx,403,'RPM',20,True,GREY,4,True)
  if not g:
   lbl='IGNITION OFF' if t<46 else 'IGNITION ON' if t<47 else 'CRANKING' if t<47.69 else 'IDLE' if t<50 else 'UNCOUPLED'
   label(cx,546,lbl,25,True,ACCENT,2,True)
  else:
   label(108,553,str(round(m['speed'])),58,True)
   label(238,549,'km/h',24,False,GREY)
   label(352,549,'G',23,True,GREY)
   label(385,553,str(g),52,True,ACCENT)
  line(43,604,496,604,PALE)
  for k,(a,b) in enumerate([('LOAD',str(round(100*m['throttle']))+'%'),('N·m',str(round(m['torque']))),('kW',str(round(m['kw']))) ]):
   label(111+161*k,664,b,36,True,INK,0,True)
   label(111+161*k,706,a,19,True,GREY,1,True)
  label(cx,780,'SIMULATION    /    VISUALS AT 1:170',17,True,GREY,1,True)
  paste()
 if 50.03<=t<52.6:
  q=timebox(50.03,52.6,.25);plate((178,376,507,386),q)
  label(9,43,'THROTTLE',25,True,ACCENT,3)
  label(0,223,str(round(100*m['throttle']))+'%',140,True,INK,-6)
  line(10,285,387,285,PALE,6);line(10,285,10+377*m['throttle'],285,ACCENT,7);paste()
 return im
