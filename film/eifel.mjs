import fs from 'node:fs'
import {add,sub,mul,cross,unit,cos,sin,PI,lerp} from '../site/geometry.mjs'
let seed=20260928
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const m=(a,b)=>a+(b-a)*r()
const ivory=[.755,.745,.677],metal=[.561,.577,.59],guard=[.43,.46,.485],concrete=[.53,.506,.48],black=[.134,.148,.157],forest=[.046,.321,.253],rail=[.243,.265,.27],blue=[.09,.27,.39],red=[.78,.094,.035],flags=[forest,ivory,red]
const V=[],I=[],chunk=[]
let S=-1
function flat(a,b,c,d,co=concrete,kind=11,uv=[0,0,1,1],normal=null){
 const n=normal||unit(cross(sub(b,a),sub(d,a))),i=V.length/13
 for(let [p,u,v] of [[a,0,1],[b,2,1],[c,2,3],[d,0,3]])V.push(-p[0],p[1],p[2],-n[0],n[1],n[2],...co,0,kind,uv[u],uv[v])
 I.push(i,i+1,i+2,i,i+2,i+3)
}
function box(x,y,z,w,h,d,c=metal,t=15){
 let a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,p=z-d/2,q=z+d/2
 flat([a,u,p],[b,u,p],[b,l,p],[a,l,p],c,t,[0,0,1,1],[0,0,-1])
 flat([b,u,q],[a,u,q],[a,l,q],[b,l,q],c,t,[0,0,1,1],[0,0,1])
 flat([a,u,q],[a,u,p],[a,l,p],[a,l,q],c,t,[0,0,1,1],[-1,0,0])
 flat([b,u,p],[b,u,q],[b,l,q],[b,l,p],c,t,[0,0,1,1],[1,0,0])
 flat([a,u,p],[a,u,q],[b,u,q],[b,u,p],c,t,[0,0,1,1],[0,1,0])
 if(l>.001)flat([b,l,p],[b,l,q],[a,l,q],[a,l,p],c,t,[0,0,1,1],[0,-1,0])
}
function strut(a,b,w,c=rail){
 let v=unit(sub(b,a)),side=mul(unit(cross(v,Math.abs(v[1])<.9?[0,1,0]:[1,0,0])),w*.5),q=mul(unit(cross(v,side)),w*.5)
 for(let f of [side,q])flat(add(a,f),add(b,f),sub(b,f),sub(a,f),c,15)
}
function facade(a,b,z,low,hi,c,k=11,u=[0,0,1,1]){
 flat([a,hi,z],[b,hi,z],[b,low,z],[a,low,z],c,k,u)
}
const plate=i=>[0,(i+.006)/8,1,(i+.994)/8]
function overhead(x,n=0){
 const h=5.56
 for(let s of [-1,1]){
  let z=10.63*s
  for(let b of [-.61,.61]){
    box(x+b,h*.5,z,.127,h,.127,guard)
    box(x+b,h-1.11,0,.123,.123,21.5,metal)
    box(x+b,h+.95,0,.118,.128,21.5,metal)
    for(let i=0;i<18;i++)strut([x+b,h-1.1+i%2*2.04,-10.65+i*1.185],[x+b,h-1.1+(1-i%2)*2.04,-10.65+(1+i)*1.185],.069,guard)
  }
  for(let i=0;i<7;i++)strut([x-.61+i%2*1.22,i,z],[x+.61-i%2*1.22,i+1,z],.085,guard)
 }
 box(x,h,0,1.346,2.088,21.6,rail)
 box(x,h-.97,0,1.57,.108,21.67,metal)
 for(let s of [-1,1]){
  let b=x+.824*s
  flat([b,h+1.009,-10.76*s],[b,h+1.009,10.76*s],[b,h-.96,10.76*s],[b,h-.96,-10.76*s],ivory,14,plate(n))
 }
 for(let z=-9;z<=9;z+=3)box(x-.43,h+1.094,z,.41,.157,.239,black)
}
function tree(x,y,z,h,w,a,n){
 const s=cos(a)*w/2,d=sin(a)*w/2
 const lit=m(.68,1.23)
 flat([x-s,y+h,z-d],[x+s,y+h,z+d],[x+s,y,z+d],[x-s,y,z-d],[.36*lit,.439*lit,.225*lit],16,[(n+.002)*.25,.002,(n+.998)*.25,.999])
}
function close(a,b){
 const last=chunk.at(-1),start=last?last[2]+last[3]:0
 chunk.push([a,b,start,I.length-start])
}
// Parametric Eifel forest stage. The vertex pass applies grade and curvature in the moving reference frame.
flat([-60,0,-12],[0,0,-12],[0,0,12],[-60,0,12],concrete,10)
close(-60,0)
for(let s of [-1,1]){
 facade(-60,0,s*10,-.1,8,black,23)
 flat([-60,8,-10],[0,8,-10],[0,8,10],[-60,8,10],black,23)
}
flat([-59,0,-10],[-59,8,-10],[-59,8,10],[-59,0,10],black,23)
flat([-.1,-.005,-10],[-.1,8,-10],[-.1,8,10],[-.1,-.005,10],black,24)
close(-61,2)
for(let i=0;i<1256;i+=4){
 const j=i+4
 flat([i,0,-5],[j,0,-5],[j,0,5],[i,0,5],concrete,10)
 for(let s of [-1,1]){
  const z=s*8
  const hill=x=>1.2+3.1*(1+sin(.029*x+s*1.76))+.72*sin(.062*x)
  flat([i,0,5*s],[j,0,5*s],[j,0,9*s],[i,0,9*s],[.294,.386,.126],21)
  flat([i,0,9*s],[j,0,9*s],[j,hill(j),24*s],[i,hill(i),24*s],[.317,.418,.177],21)
  if(s*sin(i*.013+.69)>.03)for(let k=0;k<2;k++){
   let c=k?ivory:red
   flat([i+2*k,.005,4.87*s],[i+2*k+2,.005,4.87*s],[i+2*k+2,.099,5.51*s],[i+2*k,.099,5.51*s],c,11)
  }
  facade(i,j,z,.05,.916,(i>348&&i<462||i>665&&i<831)?(i%8?red:ivory):metal,19)
  box(i,.55,z+s*.129,.115,1.1,.111,rail)
  if((i<280||i>531||s<0)){
   box(i,1.79,z+.52*s,.084,3.54,.084,rail)
   strut([i,3.55,z+.52*s],[i,4.091,z-.28*s],.065,metal)
   strut([i,4.091,z-.28*s],[j,4.091,z-.28*s],.029,metal)
   facade(i,j,z+.52*s,.85,3.6,guard,12,[0,0,4,2.7])
  }
  if(i%108===0)facade(i,i+7,z+.375*s,1.2,2.2,ivory,14,plate(1+i/108%4))
  if(i%88===0){
   box(i,1.45,z-s*.155,.209,1.26,.149,ivory)
   box(i,1.749,z-s*.155,.221,.28,.155,black)
  }
  for(let k=0;k<3;k++){
   const h=m(11,24)+k*2,b=i+m(-2,2),d=m(13.9,19.1)+k*10,w=h*m(.644,.942),n=r()*4|0,a=m(-.69,.55)
   tree(b,-.12,s*d,h,w,a,n);tree(b,-.12,s*d,h,w,a+PI*.5,(n+2)%4)
   if(!k)tree(i,-.08,s*m(10,12),h*.46,w*.68,m(-1.7,1.7),n)
  }
 }
 if(i%32===28)close(i-50,i+25)
}
close(1210,1300)
for(let [x,j] of [[121,0],[618,2],[964,1]]){overhead(x,j);close(x-8,x+8)}
for(let [n,list] of [['roadV',new Float32Array(V)],['roadI',new Uint32Array(I)]])fs.writeFileSync('work/race/'+n,list)
fs.writeFileSync('work/race/chunks.json',JSON.stringify(chunk))
console.log('Track vertices and triangles',V.length/13,I.length/3,chunk.length)
