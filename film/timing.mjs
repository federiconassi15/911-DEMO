// Fixed 240 Hz simulation. Four ticks per picture, 200 audio samples per tick.
import {engine,step,change,Hz} from '../site/dynamics.mjs'
import {smooth,ease,PI} from '../site/geometry.mjs'
export const fps=60,cross=74.5,trackEnd=87,end=90
export const match={at:[.77,.676,0],az:PI/2,el:.095,span:2.331,shift:[0,-.116],lens:1.923}
export function take(){
 const e=engine(),trace=[]
 let angle=0
 for(let i=0;i<end*Hz;i++){
  const t=i/Hz
  if(i===47*Hz){e.start=e.time;e.run=true;e.mode=2}
  if(i===54*Hz||i===69*Hz)change(e,1)
  if(i===64*Hz){e.gear=0;e.speed=0}
  if(i===75*Hz)e.drs=1
  const gas=.906*ease(t,49.94,51.57)*(1-ease(t,52.3,52.67))
    +ease(t,54,54.89)*(1-ease(t,63.02,63.7))
    +ease(t,69.12,70.23)*(1-ease(t,86.8,87.33))
  const brake=.714*smooth(t,78.91,79.18)*(1-smooth(t,80.33,80.57))+.38*smooth(t,82.84,83.17)*(1-smooth(t,83.62,83.79))
  trace.push({...e,angle:angle+4*PI*ease(t,34,43.6)})
  step(e,gas,brake)
  angle+=e.rpm/60*2*PI/170/Hz
 }
 return trace
}
