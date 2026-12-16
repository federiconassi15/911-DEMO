import {PI,TAU,sin,cos,smooth,clamp,mix} from './geometry.mjs'
import {lapLength} from './dynamics.mjs'
// A looping illustrated route. Differential offsets keep the eye tangent to the moving centreline.
const tau=TAU/lapLength
const waves=[[17,49],[11,28],[3,86]]
export function bend(x){return waves.reduce((a,[r,k])=>a-r*(tau*k)**2*sin(x*tau*k+.31*k),0)}
export function route(canvas,trees){
 const c=canvas.getContext('2d',{alpha:false})
 let w,h,eye,n,r,u,fl,xc,yc
 function point(x,y,z){
  x-=eye[0];y-=eye[1];z-=eye[2]
  let d=-(x*n[0]+y*n[1]+z*n[2])
  if(d<.045)return null
  return [xc+fl*(r[0]*x+r[1]*y+r[2]*z)/d,yc-fl*(u[0]*x+u[1]*y+u[2]*z)/d,fl/d]
 }
 function quad(a,b,d,e,color){
  if(!a||!b||!d||!e)return
  c.fillStyle=color;c.beginPath();c.moveTo(...a.slice(0,2));c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.lineTo(e[0],e[1]);c.closePath();c.fill()
 }
 return (cam,e,ui)=>{
  let w1=Math.min(1728,Math.round(innerWidth*Math.min(devicePixelRatio,1.35))),h1=Math.round(w1/cam.aspect)
  if(w!==w1||h!==h1){canvas.width=w=w1;canvas.height=h=h1}
  ;({n,r,u,eye}=cam);fl=cam.d/cam.span*h;xc=w/2;yc=h/2
  let horizon=clamp(yc-n[1]*fl/Math.max(.05,u[1]),-h,2*h),d=e.distance,reverse=n[0]<0?-1:1
  let sky=c.createLinearGradient(0,horizon-h*.62,0,horizon+.04*h)
  sky.addColorStop(0,'#5484b7');sky.addColorStop(.79,'#c7dce9');sky.addColorStop(1,'#ffecbb')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  let sun=c.createRadialGradient(xc-.22*w,horizon-.25*h,0,xc-.22*w,horizon-.25*h,h*.49)
  sun.addColorStop(0,'#fffada');sun.addColorStop(.22,'#fff0c078');sun.addColorStop(1,'#ffefc800')
  c.fillStyle=sun;c.fillRect(0,0,w,h)
  c.fillStyle='#526931';c.fillRect(0,horizon,w,2*h)
  let skyOffset=Math.atan2(n[2],n[0])*fl+d*.2
  for(let i=0;i<11;i++){let x=i*w*.125-((skyOffset%(w*.125))+w*.125)%(w*.125)-.11*w
   c.drawImage(trees,(i%4)*384,0,384,384,x,horizon-h*.183,w*.23,h*.253)}
  const base=Math.floor(d/4)*4
  const degrees=waves.map(([a,k])=>[a,k*tau,d*tau*k+.31*k])
  let last
  for(let j=49;j>=-10;j--){
   let pos=base+reverse*j*4,f=pos-d,z=-ui.lateral,y=1.96*(sin(pos/61)-sin(d/61)-f/61*cos(d/61))
   for(let [a,q,p] of degrees)z+=a*(sin(p+f*q)-sin(p)-f*q*cos(p))
   const idx=Math.round(pos/4),rng=Math.abs(sin(idx*490.283))
   let p=(a,b)=>point(-f,y+a,z+b)
   if(last){
    const surf=(a,b,c0,d0,col)=>quad(p(a,b),last(a,b),last(c0,d0),p(c0,d0),col)
    surf(-.019,-16,-.019,16,idx%2?'#657434':'#627131')
    let value=(76+5*rng+9*cos(idx*.73)-14*(rng>.84))|0
    surf(0,-5,0,5,'rgb('+value+','+(value+3)+','+(value+9)+')')
    for(let s of [-1,1]){
     surf(.002,s*4.68,.002,s*4.78,'#f9f8de')
     surf(.01,s*4.82,.095,s*5.45,idx%2?'#c3302d':'#eadfca')
     surf(.087,s*7.7,.898,s*7.7,Math.abs(sin(idx*.016))>.91?(idx%2?'#d03637':'#e2dada'):'#85898c')
     for(let k=0;k<3;k++)surf(.132+k*.27,s*7.7,.193+k*.27,s*7.7,'#404a55')
     let a=p(0,s*7.92),b=p(3.2,s*7.92)
     if(a&&b){c.strokeStyle='#344349';c.lineWidth=clamp(a[2]*.075,.7,9);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
     let q=p(-.35,s*(15+3*rng))
     if(q){let h0=q[2]*(12+rng*12),w0=h0*.78
      c.drawImage(trees,Math.abs(idx+s)%4*384,0,384,384,q[0]-w0*.5,q[1]-h0,w0,h0)}
    }
    if(!((idx+8)%178)){
     let r=p(6.7,8),l=p(6.7,-8),bot=p(4.9,8)
     if(r&&l&&bot&&l[0]>r[0]){
      c.fillStyle='#13243c';c.fillRect(r[0],r[1],l[0]-r[0],bot[1]-r[1]);c.fillStyle='#fff'
      c.font='700 '+(r[2]*1.18)+'px Inter, sans-serif';c.textAlign='center';c.fillText('N Ü R B U R G R I N G',(r[0]+l[0])/2,r[1]+1.36*r[2])
     }
    }
   }
   last=p
  }
  if(e.lights){
   let a=c.createRadialGradient(w*.5,horizon+80,2,w*.5,horizon+68,w*.23);a.addColorStop(0,'#fff8dd44');a.addColorStop(1,'#ffefbf00');c.fillStyle=a;c.fillRect(0,horizon,w,h)
  }
 }
}
