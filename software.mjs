// Compatibility rasterizer for a browser without GPU access. Draws the same indexed meshes.
import {mm,camera,clamp} from './geometry.mjs'
import {transforms,pedalPose} from './scene.mjs'
export function software(canvas,model,img){
 const ctx=canvas.getContext('2d',{alpha:true}),atlas=document.createElement('canvas')
 atlas.width=img.width;atlas.height=img.height
 const ink=atlas.getContext('2d');ink.drawImage(img,0,0)
 const bitmap=ink.getImageData(0,0,img.width,img.height).data
 let screens,w,h,pixels,ids,zbuf,stamp=0,limit=1160,groups=[],eye=[0,0,1],quality="Auto"
 const {vertices:v,indices:f}=model,n=v.length/13
 const pts=new Float32Array(n*6),seen=new Int32Array(n)
 function project(i,m,a,hot,x,y,W,H){
  if(seen[i]===stamp)return
  seen[i]=stamp
  let k=i*13,j=i*6,u=v[k],b=v[k+1],c=v[k+2],z=m[3]*u+m[7]*b+m[11]*c+m[15]
  pts[j]=x+W*.5*(1+(m[0]*u+m[4]*b+m[8]*c+m[12])/z)
  pts[j+1]=y+H*.5*(1-(m[1]*u+m[5]*b+m[9]*c+m[13])/z)
  pts[j+2]=1/z
  let nx=v[k+3],ny=v[k+4],nz=v[k+5]
  let up=a[1]*nx+a[5]*ny+a[9]*nz,side=a[0]*nx+a[4]*ny+a[8]*nz
  let forward=a[2]*nx+a[6]*ny+a[10]*nz
  let facing=eye[0]*side+eye[1]*up+eye[2]*forward
  if(facing<0){side=-side;up=-up;forward=-forward;facing=-facing}
  let met=v[k+10]===1,t=Math.max(0,.81*up-.43*side+.38*forward)
  let rough=v[k+9],ref=2*facing*up-eye[1],strip=Math.max(0,1-Math.abs(ref-.55)*3.95)
  let rim=1-facing;rim*=rim;rim*=rim
  let l=met?.54+.46*t+.33*strip:.728+.124*up+.196*t
  let p=met?.137*strip*strip+.081*rim:.094*strip*strip*(1-rough)+.104*rim*(1-rough)
  if(v[k+10]===0&&rough<.16){
   let band=Math.max(0,1-Math.abs(ref-.2-.12*side)*5.7)
   l=.734+.13*up+.144*t-.07*Math.max(0,.37-ref)
   p=.068*strip+.105*band*band+.104*rim
  }
  if(v[k+10]===2){l=.63+.78*t+.18*up;p=.035*rim+.029*strip}
  if(v[k+10]===7){l=.69;p=.025+.18*Math.max(0,up)+.17*strip+.26*rim}
  if(v[k+10]===3)p+=.019*Math.max(0,ref)
  if(v[k+10]===6){l=1;p=0}
  const r=hot?.42:0
  pts[j+3]=255*((1-r)*(v[k+6]*l+p)+.08*r)
  pts[j+4]=255*((1-r)*(v[k+7]*l+p)+.19*r)
  pts[j+5]=255*((1-r)*(v[k+8]*l+p)+.93*r)
 }
 function triangle(i,j,k,group,a){
  let A=i*6,B=j*6,C=k*6,ax=pts[A],ay=pts[A+1],bx=pts[B],by=pts[B+1],cx=pts[C],cy=pts[C+1]
  if(pts[A+2]<=0||pts[B+2]<=0||pts[C+2]<=0)return
  let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
  let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
  if(x1<x0||y1<y0)return
  let div=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if(Math.abs(div)<.01)return
  let du=(by-cy)/div,dv=(cy-ay)/div,kind=v[13*i+10],pix=pixels.data
  for(let y=y0;y<=y1;y++){
   let l=du*(x0-cx)+(cx-bx)*(y-cy)/div,s=dv*(x0-cx)+(ax-cx)*(y-cy)/div
   for(let x=x0;x<=x1;x++,l+=du,s+=dv){
    let t=1-l-s;if(l<0||s<0||t<0)continue
    let pos=y*w+x,depth=pts[A+2]*l+pts[B+2]*s+pts[C+2]*t
    if(zbuf[pos]>depth)continue
    let r,g,b,alpha=a
    if(kind===5||kind===4||kind===8){
     let u=v[i*13+11]*l+v[j*13+11]*s+v[k*13+11]*t,q=v[i*13+12]*l+v[j*13+12]*s+v[k*13+12]*t
     if(kind===5){alpha*=Math.max(0,1-(2*u-1)**2-(2*q-1)**2)**2;r=g=b=25}
     else if(kind===8){
      let b0=((q*1024|0)*1536+(u*1536|0))*4
      r=screens[b0];g=screens[b0+1];b=screens[b0+2]
     }else{
      let off=((q*img.height|0)*img.width+(u*img.width|0))*4
      if(bitmap[off+3]<100)continue
      const shade=.94
      r=bitmap[off]*shade;g=bitmap[off+1]*shade;b=bitmap[off+2]*shade
     }
    }else{
     r=l*pts[A+3]+s*pts[B+3]+t*pts[C+3];g=l*pts[A+4]+s*pts[B+4]+t*pts[C+4];b=l*pts[A+5]+s*pts[B+5]+t*pts[C+5]
    }
    if(kind===2){const g0=((Math.imul(pos,2654435761)>>>27)-15)*.25;r+=g0;g+=g0;b+=g0}
    if(kind!==5){zbuf[pos]=depth;ids[pos]=group}
    pos*=4
    pix[pos+3]=255;pix[pos]=r*alpha+pix[pos]*(1-alpha);pix[pos+1]=g*alpha+pix[pos+1]*(1-alpha);pix[pos+2]=b*alpha+pix[pos+2]*(1-alpha)
   }
  }
 }
 let saved,cacheKey
 function dynamic(p){return p.wheelInput||p.act||p.id==='dials'||p.pulse}
 function batch(cam0,arr,x,y,W,H,pass=-1){
  stamp++;eye=cam0.n
  for(let q=0;q<arr.length;q++){
   const {p,matrix:a,hot,alpha}=arr[q]
   if(pass!==-1&&+!!dynamic(p)!==pass)continue
   const m=mm(cam0.vp,a)
   let r=p.size*.89
   if(m[3]*p.center[0]+m[7]*p.center[1]+m[11]*p.center[2]+m[15]<-r)continue
   for(let l=p.start;l<p.start+p.count;l+=3){
    let i=f[l],j=f[l+1],k=f[l+2]
    project(i,m,a,hot,x,y,W,H);project(j,m,a,hot,x,y,W,H);project(k,m,a,hot,x,y,W,H)
    triangle(i,j,k,q+1,alpha)
   }
  }
 }
 return {
  cpu:true,quality(q){quality=q;limit=({Auto:1160,Performance:660,Balanced:1060,Ultra:1780})[q]},
  adapt(rate){if(quality==='Auto'&&rate<12)limit=904},
  render(cam,state){
   if(!screens||state.update)screens=state.panel.getContext("2d").getImageData(0,0,1536,1024).data
   let crisp=state.still&&quality!=="Performance",max=state.travel?728:state.aero?Math.max(limit,1450):state.inside&&!state.e.speed?Math.max(limit,1320):limit,sc=Math.min(crisp?2:1.45,(crisp?1930:max)/Math.max(innerWidth,innerHeight)),W=Math.round(innerWidth*sc),H=Math.round(innerHeight*sc)
   if(W!==w||H!==h){canvas.width=w=W;canvas.height=h=H;pixels=ctx.createImageData(w,h);ids=new Uint16Array(w*h);zbuf=new Float32Array(w*h)}
   groups=transforms(model,state)
   const e=state.e,allowed=(state.inside||state.aero)&&!state.travel
   const key=allowed?[w,h,...cam.vp,Math.round(e.left*990),Math.round(e.right*990),e.lift,groups.length,state.drs?.toFixed(3)].join('/'):''
   if(allowed&&key===cacheKey&&saved){
    pixels.data.set(saved.bytes);ids.set(saved.ids);zbuf.set(saved.z)
   }else{
    new Uint32Array(pixels.data.buffer).fill(state.inside?0:0xfff6f8f8);ids.fill(0);zbuf.fill(0)
    batch(cam,groups,0,0,w,h,allowed?0:-1)
    if(allowed){
     if(!saved||saved.z.length!==zbuf.length)saved={bytes:pixels.data.slice(),ids:ids.slice(),z:zbuf.slice()}
     else{saved.bytes.set(pixels.data);saved.ids.set(ids);saved.z.set(zbuf)}
    }else saved=null
    cacheKey=key
   }
   if(allowed)batch(cam,groups,0,0,w,h,1)
   const rect=state.pedalRect
   if(rect&&rect.height>0){
    const ratio=rect.width/rect.height,c=camera(pedalPose(ratio),ratio)
    zbuf.fill(0)
    batch(c,transforms(model,{e:state.e,pedal:true,pedalOnly:true}),rect.x*sc,rect.y*sc,rect.width*sc,rect.height*sc)
   }
   ctx.putImageData(pixels,0,0);return groups
  },
  pick(x,y){return groups[ids[Math.floor(y*h/innerHeight)*w+Math.floor(x*w/innerWidth)]-1]?.p},
  destroy(){pixels=zbuf=ids=null}
 }
}
