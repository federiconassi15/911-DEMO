import fs from 'node:fs'
import {Voice} from '../site/sound.mjs'
let a=JSON.parse(fs.readFileSync('work/race/trace.json')),v=new Voice(48000),o=new Float32Array(200*a.length)
a.forEach(([rpm,gear,speed,load,cut,brake,dist,run],i)=>{
 v.target({rpm,gear,speed,load,cut,run,exhaust:true})
 for(let j=0;j<200;j++)o[i*200+j]=v.sample()
})
fs.writeFileSync('work/boxer.f32',o)
