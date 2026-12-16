// Export the same assembly as a self-contained glTF 2.0 binary, with the
// engine fitted and independent origins for the wheels and moving components.
import fs from 'node:fs'
import {build,transforms} from '../site/scene.mjs'

import {T,mm} from '../site/geometry.mjs'
const model=build(false),v=model.vertices,f=model.indices
const doc={asset:{version:'2.0',generator:'FED 003 / Automotive surface exporter'},scene:0,scenes:[{name:'GT3 RS • Weissach study',nodes:[0]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[],images:[],textures:[{source:0},{source:1}]}
let size=0
const buffers=[],materials=new Map()
function view(data,target){
 const buf=Buffer.isBuffer(data)?data:Buffer.from(data.buffer,data.byteOffset,data.byteLength)
 const i=doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:buf.length,target})-1
 const pad=(4-buf.length%4)%4
 buffers.push(buf,Buffer.alloc(pad));size+=buf.length+pad;return i
}
function array(data,n,type,options={}){
 return doc.accessors.push({bufferView:view(data,n===1?34963:34962),componentType:type,type:n===1?'SCALAR':'VEC'+n,count:data.length/n,...options})-1
}
function node(name,parent,params={}){
 const idx=doc.nodes.push({name,...params})-1
 if(parent!==undefined)(doc.nodes[parent].children??=[]).push(idx)
 return idx
}
doc.images.push({mimeType:'image/png',bufferView:view(fs.readFileSync('site/livery.png'))})
doc.images.push({mimeType:'image/png',bufferView:view(fs.readFileSync('work/instruments.png'))})
node('911 GT3 RS • 992.1')
const parents={body:node('Shell and aero',0),wheels:node('Forged wheels',0),brake:node('Brakes',0),engine:node('4.0 flat-six',0),cab:node('Cockpit',0)}
const types=['Paint','Metal','Road tyre','Composite','Markings','Shadow','Signal','Glazing','Instrument graphics']
function material(k){
 if(materials.has(k))return materials.get(k)
 const [t,r]=k.split(' ').map(Number)
 const pbr={metallicFactor:t===1?.65:0,roughnessFactor:Math.max(.13,r),baseColorFactor:[1,1,1,t===7?.31:1]}
 if(t===4||t===8)pbr.baseColorTexture={index:t===8?1:0}
 const id=doc.materials.push({name:types[t]+' · '+r,pbrMetallicRoughness:pbr,doubleSided:true,alphaMode:t===7?'BLEND':t===4?'MASK':'OPAQUE'})-1
 materials.set(k,id);return id
}
for(const {p,matrix} of transforms(model,{source:true})){
 if(p.group==='shade'||p.kind==='flow')continue
 const prims=new Map(),primitives=[]
 const center=p.wheel||p.door&&[-.79,.48,.785*p.door]||p.wing&&[2.07,1.282,0]||p.wheelInput&&[-.273,.722,.366]||p.spin&&[1.49,.429,0]||p.center
 for(let j=p.start;j<p.start+p.count;j+=3){
  let k=f[j]*13,key=v[k+10]+' '+v[k+9].toFixed(2)
  if(!prims.has(key))prims.set(key,[])
  prims.get(key).push(f[j],f[j+1],f[j+2])
 }
 for(let [key,ix] of prims){
  const pos=[],nrm=[],rgb=[],tex=[],idx=[],remap=new Map(),min=[1e6,1e6,1e6],max=[-1e6,-1e6,-1e6]
  for(let i of ix){
   if(!remap.has(i)){
    let k=i*13
    remap.set(i,pos.length/3)
    const len=Math.hypot(v[k+3],v[k+4],v[k+5])
    for(let d=0;d<3;d++){
     let x=Math.fround(v[k+d]-center[d]);pos.push(x)
     min[d]=Math.min(min[d],x);max[d]=Math.max(max[d],x)
     nrm.push(len>1e-8?v[k+3+d]/len:+(d===1))
     rgb.push(Math.round(65535*Math.pow(Math.max(.003,v[k+6+d]),2.06)))
    }
    rgb.push(65535);tex.push(v[k+11],v[k+12])
   }
   idx.push(remap.get(i))
  }
  const attributes={POSITION:array(new Float32Array(pos),3,5126,{min,max}),NORMAL:array(new Float32Array(nrm),3,5126),COLOR_0:array(new Uint16Array(rgb),4,5123,{normalized:true})}
  if(key.startsWith('4 ')||key.startsWith('8 '))attributes.TEXCOORD_0=array(new Float32Array(tex),2,5126)
  if(remap.size>=65535)throw Error('Split oversized primitive')
  primitives.push({attributes,indices:array(new Uint16Array(idx),1,5123),material:material(key)})
 }
 const mesh=doc.meshes.push({name:p.id,primitives})-1
 node(p.title+' ['+p.id+']',parents[p.group],{matrix:mm(matrix,T(...center)),mesh,extras:{id:p.id,description:p.info,materials:p.materials,control:p.act||'',bank:p.piston?.[1]||0}})
}
doc.buffers.push({byteLength:size})
const data=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([data,Buffer.alloc((4-data.length%4)%4,32)])
const ints=(...a)=>Buffer.from(new Uint32Array(a).buffer)
const glb=Buffer.concat([ints(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),json,ints(size,0x004e4942),...buffers])
fs.mkdirSync('delivery',{recursive:true})
fs.writeFileSync(process.argv[2]||'delivery/FED-003-GT3RS.glb',glb)
console.log(doc.meshes.length,'assembly meshes,',doc.materials.length,'finishes,',glb.length,'bytes')
