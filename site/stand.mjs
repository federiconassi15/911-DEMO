import {T,both} from './geometry.mjs'
import {axis} from './boxer.mjs'
// A removable dynamometer cradle, scaled to the motor.
export function stand(g){
 g.part('footplate','Pedal pivot','Hinged floor mount.','pedal')
 g.box([-.669,.247,.242],[.154,.019,.123],'rim',.007)
 for(const i of both){
  g.box([-.673,.266,.242+i*.041],[.042,.035,.012],'iron',.007)
  for(const k of both)g.cylinder([-.673+.057*k,.25,.242+i*.041],[-.673+.057*k,.262,.242+i*.041],.007,'chrome',6)
 }
 g.cylinder([-.668,.265,.19],[-.668,.265,.294],.012,'chrome',20)
 g.group(T(axis[0],0,0),()=>{
  g.part('stand','Test cradle','The stand supports the engine at both ends.','stand')
  for(const s of both){
   g.box([0,.034,s*.216],[.676,.045,.041],'enamel',.006)
   g.box([.013,.079,s*.216],[.313,.05,.009],'rim',.004)
   g.box([s*.245,.062,0],[.052,.046,.452],'rim',.004)
   for(const k of both){
    g.cylinder([.307*k,.001,.216*s],[.307*k,.019,.216*s],.028,'rubber')
    g.cylinder([.307*k,.055,.216*s],[.307*k,.065,.216*s],.009,'chrome',6)
    g.hose([[k*.245,.078,s*.179],[k*.218,.257,s*.104]],.016,'rim',12)
    g.hose([[k*.114,.048,s*.216],[k*.219,.214,s*.119]],.009,'iron',12)
    g.cylinder([.22*k,.235,.104*s],[.22*k,.317,.104*s],.019,'chrome')
   }
  }
  g.part('benchshade','Ground contact','','stand')
  for(const [w,d] of [[.66,.72],[.49,.53]])g.patch(1,1,(u,v)=>[(u-.5)*w*2,.003,(v-.5)*d*2],'shadow')
  for(const s of both)g.patch(1,1,(u,v)=>[(u-.5)*.906,.004,(v-.5)*.136+s*.216],'shadow')
 })
}
