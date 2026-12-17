import * as src from './shaders.mjs'
import {camera,clamp} from './geometry.mjs'
import {transforms,pedalPose} from './scene.mjs'
export function display(canvas,mesh,img){
 const g=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'high-performance'})
 if(!g)throw Error('WebGL 2 unavailable')
 const resources=[]
 function make(k){let v=g['create'+k]();resources.push(()=>g['delete'+k](v));return v}
 function program(vertex,frag,names){
  let p=make('Program')
  for(let [source,type] of [[vertex,g.VERTEX_SHADER],[frag,g.FRAGMENT_SHADER]]){
   const shader=g.createShader(type);g.shaderSource(shader,source);g.compileShader(shader)
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
   g.attachShader(p,shader);g.deleteShader(shader)
  }
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
  return {p,...Object.fromEntries(names.map(k=>[k,g.getUniformLocation(p,k)]))}
 }
 const main=program(src.vertex,src.fragment,['vp','model','eye','data','ink','instruments'])
 const finish=program(src.quad,src.post,['frame','depths','optics'])
 const scene=make('VertexArray')
 g.bindVertexArray(scene)
 for(let [target,array] of [[g.ARRAY_BUFFER,mesh.vertices],[g.ELEMENT_ARRAY_BUFFER,mesh.indices]]){
  g.bindBuffer(target,make('Buffer'));g.bufferData(target,array,g.STATIC_DRAW)
 }
 let off=0
 ;[3,3,3,2,2].forEach((size,i)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,g.FLOAT,false,52,off);off+=size*4})
 function use(slot,tex){g.activeTexture(g.TEXTURE0+slot);g.bindTexture(g.TEXTURE_2D,tex)}
 function texture(filter=g.LINEAR){
  const t=make('Texture');use(0,t)
  for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,filter)
  for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
  return t
 }
 const ink=texture()
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img)
 g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 const panel=texture(),color=texture(),depth=texture(g.NEAREST),fb=make('Framebuffer')
 g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA)
 let w=0,h=0,last,visible,quality='Auto',low=false,factor=1
 function resize(){
  let scale=quality==='Auto'?Math.min(devicePixelRatio,1.65)*factor:({Performance:.8,Balanced:1.26,Ultra:2.1})[quality]
  scale=Math.min(scale,Math.sqrt(4.4e6/(innerWidth*innerHeight)),3760/Math.max(innerWidth,innerHeight))
  low=quality==='Performance'||(quality==='Auto'&&factor<.67)
  const W=Math.round(innerWidth*scale),H=Math.round(innerHeight*scale)
  if(w===W&&h===H)return
  canvas.width=w=W;canvas.height=h=H;g.bindFramebuffer(g.FRAMEBUFFER,fb)
  for(let [t,isDepth] of [[color,false],[depth,true]]){
   use(0,t)
   g.texImage2D(g.TEXTURE_2D,0,isDepth?g.DEPTH_COMPONENT24:g.RGBA8,w,h,0,isDepth?g.DEPTH_COMPONENT:g.RGBA,isDepth?g.UNSIGNED_INT:g.UNSIGNED_BYTE,null)
   g.framebufferTexture2D(g.FRAMEBUFFER,isDepth?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0)
  }
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Render target unavailable')
 }
 function draw(c,items,x,y,W,H,pick=false){
  g.useProgram(main.p);g.bindVertexArray(scene);use(0,ink)
  use(3,panel);g.uniform1i(main.instruments,3);g.uniform1i(main.ink,0);g.viewport(x,y,W,H);g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND)
  g.uniformMatrix4fv(main.vp,false,c.vp);g.uniform3fv(main.eye,c.eye)
  let faded=false
  for(let i=0;i<items.length;i++){
   let {p,alpha,hot,matrix}=items[i]
   if(pick&&(p.group==='shade'||p.kind==='flow'||alpha<.3))continue
   if(alpha<.999&&!faded&&!pick){g.enable(g.BLEND);g.depthMask(false);faded=true}
   g.uniformMatrix4fv(main.model,false,matrix)
   g.uniform4f(main.data,alpha,hot,pick?(i+1)/255:0,0)
   g.drawElements(g.TRIANGLES,p.count,g.UNSIGNED_INT,p.start*4)
  }
  g.depthMask(true);g.disable(g.BLEND);g.disable(g.DEPTH_TEST);g.bindVertexArray(null)
 }
 return {
  quality(q){quality=q;factor=1},
  adapt(fps){if(quality!=='Auto')return
   if(fps<34)factor=Math.max(.46,factor*.8)
   else if(fps>56&&factor<1)factor=Math.min(1,factor*1.08)},
  render(c,state){
   resize();last=c;visible=transforms(mesh,state)
   if(state.update||!panel.init){
    use(3,panel);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,state.panel)
    panel.init=true
   }
   g.bindFramebuffer(g.FRAMEBUFFER,low?null:fb);g.clearColor(.973,.972,.965,state.inside?0:1)
   g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
   draw(c,visible,0,0,w,h)
   const rect=state.pedalRect
   if(rect&&rect.height>0){
    const W=Math.round(rect.width*w/innerWidth),H=Math.round(rect.height*h/innerHeight)
    const pc=camera(pedalPose(W/H),W/H)
    const x=Math.round(w*rect.x/innerWidth),y=Math.round(h*(1-rect.bottom/innerHeight))
    g.enable(g.SCISSOR_TEST);g.scissor(x,y,W,H);g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.SCISSOR_TEST)
    draw(pc,transforms(mesh,{e:state.e,pedal:true,pedalOnly:true}),x,y,W,H)
   }
   if(!low){
    g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.useProgram(finish.p)
    use(0,color);use(1,depth);g.uniform1i(finish.frame,0);g.uniform1i(finish.depths,1)
    g.uniform4f(finish.optics,c.near,c.d,0,0);g.drawArrays(g.TRIANGLES,0,3)
   }
   return visible
  },
  pick(x,y){
   if(!last)return
   g.bindFramebuffer(g.FRAMEBUFFER,fb);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
   draw(last,visible,0,0,w,h,true)
   const b=new Uint8Array(4)
   g.readPixels(clamp(Math.floor(w*x/innerWidth),0,w-1),clamp(h-1-Math.floor(h*y/innerHeight),0,h-1),1,1,g.RGBA,g.UNSIGNED_BYTE,b)
   return visible[b[0]-1]?.p
  },
  destroy(){for(let f of resources)f()}
 }
}
