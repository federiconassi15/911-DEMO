"""Typeset the original markings. UV rows match Mesh.decal()."""
from PIL import Image,ImageFont,ImageDraw
from math import *
atlas=Image.new("RGBA",(1024,4096))
blue='#044abf'
def line(i,txt,col='white',slope=0):
 f=ImageFont.truetype("site/inter-700.ttf",130)
 tile=Image.new("RGBA",(2400,220))
 d=ImageDraw.Draw(tile);d.text((54,20),txt,font=f,fill=col)
 if slope:tile=tile.transform(tile.size,Image.Transform.AFFINE,(1,slope,-.5*slope*220,0,1,0),Image.Resampling.BICUBIC)
 atlas.paste(tile.crop(tile.getbbox()).resize((996,118),Image.Resampling.LANCZOS),(14,128*i+5))
for i,t in enumerate(['GT3 RS','P  O  R  S  C  H  E','RS','GT3 RS','P O R S C H E','MICHELIN','PILOT SPORT CUP 2','PASM','PTV+','ESC TC','DRIVE','DRS','−','+','0     1','AUTO','START','GT3 RS','P  R  N  D','12 : 00','9 1 1','WEISSACH','P O R S C H E','GT3 RS','R S','TRACK','SPORT','ENGINE','GT3 RS','0','1','CHRONO']):
 line(i,t,blue if i in (0,2,17,20) else '#10131a' if i in (4,22,23) else '#969ba1' if i in (5,6) else 'white',.27 if i in (0,2,3,17,23,28) else 0)
atlas.quantize(colors=256,method=Image.Quantize.FASTOCTREE).save('site/livery.png',optimize=True)
