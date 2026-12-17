import fs from 'node:fs'
import {camera,PI} from '../site/geometry.mjs'
import {build,transforms} from '../site/scene.mjs'
import * as shader from '../site/shaders.mjs'
const path='work/test';fs.mkdirSync(path,{recursive:true})
const m=build()
console.log(m.parts.length,m.vertices.length/13,m.indices.length/3,m.vertices.every(Number.isFinite))
for(let k of ['vertices','indices'])fs.writeFileSync(path+'/'+k,m[k])
fs.writeFileSync(path+'/shaders.json',JSON.stringify(shader))
let f=fs.openSync(path+'/frames','w')
for(let [frame,[az,el,span,lens=2.65,at=[0,.687,0],s={}]] of [[-.727,.183,3.184],[.92,.17,3.07],[0,.057,3.17],[-1.571,.134,2.1],[-.81,.58,3.57],[1.571,.23,2.07]].entries()){
let c=camera({az,el,span,lens,at},16/9)
fs.writeSync(f,JSON.stringify({frame,c,items:transforms(m,s).map(({p,matrix,alpha,hot})=>[p.start,p.count,alpha,hot,matrix])})+'\n')
}
for(const [id,eye,az,el,lens] of [[6,[.191,.964,.366],1.571,.292,.831],[7,[-.06,.799,.004],1.555,.25,1.78],[8,[.064,.515,.347],1.56,.248,1.29]]){
 let span=.54/lens,at=eye.map((v,i)=>v-.54*[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)][i])
 const c=camera({az,el,span,lens,at},16/9)
 const items=transforms(m,{inside:true}).map(({p,matrix,alpha,hot})=>[p.start,p.count,alpha,hot,matrix])
 fs.writeSync(f,JSON.stringify({frame:id,c,items})+'\n')
}
for(const [frame,at,az,el,span,lens,s] of [
 [9,[.09,.755,0],.737,.17,3.8,2.52,{aero:true,time:2.24,drs:.7}],
 [10,[1.51,.445,0],1.114,.451,1.874,2.73,{motor:true,angle:2.94,explode:1,section:true}],
 [11,[1.51,.445,0],-.488,.973,1.016,2.73,{motor:true,angle:3.74,cut:true,section:true}]
]){
 const c=camera({az,el,span,lens,at},16/9)
 const items=transforms(m,s).map(({p,matrix,alpha,hot})=>[p.start,p.count,alpha,hot,matrix])
 fs.writeSync(f,JSON.stringify({frame,c,items})+'\n')
}
fs.closeSync(f)
