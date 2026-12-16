// A 720 degree cycle has three events per bank, with opposite banks interleaved.
// Source, two pipe reflections, intake and road noise run at the output sample rate.
export class Voice {
 constructor(rate){
  this.rate=rate;this.a=0;this.x=0;this.t=0;this.r=0;this.key=31337;this.pop=0;this.start=0
  this.d=new Float32Array(4096);this.i=0;this.prev=0;this.b=0;this.m=0;this.lo=0;this.tire=0;this.p=0;this.input={}
 }
 target(e){
  if(e.cut>this.input.cut)this.pop=.78
  if(e.run&&!this.input.run)this.start=1
  if(e.load<this.input.load-.06&&e.rpm>4000)this.pop=.45
  this.input=e
 }
 sample(){
  let e=this.input,s=this.rate,q=1/s,pi=Math.PI,S=Math.sin
  this.key=(Math.imul(this.key,1664525)+1013904223)>>>0
  let noise=this.key/2147483648-1
  this.r+=(e.rpm-this.r)*q*92;this.t+=(e.load-this.t)*q*87
  let n=this.r/9000,g=this.t,v=e.speed/290
  this.x+=((e.run&&this.r>390&&e.cut<.059&&e.rpm<8980?1:0)-this.x)*q*181
  this.a=(this.a+q*this.r/120*(1+.012*noise+.004*S(this.a*4*pi)))%1
  let a=this.a,p=2*pi*a,h=a*6,k=h%1,id=h|0
  let raw=(Math.exp(-k*13.8)-.072)*(1+.115*S(id*2.1)+.09*S(id*3.1)+.16*noise)
  const l=.27+g*.39+n*.28
  let firing=(raw*(.74+.48*g)+.16*S(p*3+.4)+.27*S(p*6)+.102*S(p*9+.31)+.115*S(p*12+.4)+.053*S(p*2)+.076*S(p*18))*l*this.x
  this.b+=(noise-this.b)*q*3100
  this.m+=(this.b-this.m)*q*695
  this.start=Math.max(0,this.start-q*2.68);this.pop*=1-q*24
  let starter=this.start*(.18*S(2*pi*195*this.start)+.34*this.b+.117*S(2*pi*64*this.start))
  let source=firing+starter+this.pop*(.47*noise+.196*S(p*3))
  let a1=this.d[(this.i-Math.round(.00319*s))&4095],a2=this.d[(this.i-Math.round(.00593*s))&4095]
  this.d[this.i]=source+.316*a1-.288*a2;this.i=(this.i+1)&4095
  let ex=.74*source+.36*a1+.24*a2
  this.lo+=(ex-this.lo)*Math.min(.95,q*(5500+n*12040+g*3900+(e.exhaust?8200:0)))
  this.prev+=(this.lo-this.prev)*q*84
  this.tire+=(this.m-this.tire)*q*197
  let intake=(.28*this.m+.087*this.b+.064*S(p*24)+.1*S(p*6+.154*S(p*3)))*g*n
  let rush=v*(this.tire*.66+this.m*.216+this.b*.081+noise*.012)
  this.p=(this.p+q*2*pi*(e.horn?405:0))%(12*pi)
  let horn=e.horn?.236*(S(this.p)+.76*S(this.p*7/6)+.24*S(this.p*2)):0
  return Math.tanh((this.lo-this.prev+intake)*1.76+horn+rush)
 }
}
export function audioRig(){
 let ctx,node,master,enabled=false,level=.52,prev=0
 async function enable(on){
  if(!ctx&&on){
   ctx=new AudioContext()
   master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
   try{
    if(!ctx.audioWorklet)throw Error('Use audio fallback')
    const body=Voice.toString()+"\nclass Exhaust extends AudioWorkletProcessor{constructor(){super();this.v=new Voice(sampleRate);this.port.onmessage=e=>this.v.target(e.data)}process(i,o){if(this.v.input.rpm!==undefined){const a=o[0][0];for(let j=0;j<a.length;j++)a[j]=this.v.sample()}return true}}registerProcessor('exhaust',Exhaust)"
    const url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}))
    try{await ctx.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
    node=new AudioWorkletNode(ctx,'exhaust',{numberOfInputs:0,outputChannelCount:[1]})
   }catch{
    let voice=new Voice(ctx.sampleRate);node=ctx.createScriptProcessor(1024,0,1)
    node.update=e=>voice.target({...e})
    node.onaudioprocess=e=>{let b=e.outputBuffer.getChannelData(0);if(voice.input.rpm!==undefined)for(let i=0;i<b.length;i++)b[i]=voice.sample()}
   }
   node.connect(master)
  }
  if(ctx){if(on)await ctx.resume();master.gain.setTargetAtTime(on?level:0,ctx.currentTime,.018)}
  enabled=on
 }
 function click(pitch=575){
  if(!enabled)return
  const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
  o.frequency.setValueAtTime(pitch,t);o.frequency.exponentialRampToValueAtTime(pitch*.29,t+.068)
  v.gain.setValueAtTime(.125,t);v.gain.exponentialRampToValueAtTime(.0001,t+.14)
  o.connect(v);v.connect(master);o.start();o.stop(t+.15)
 }
 return {enable,click,get enabled(){return enabled},volume(v){level=v;if(enabled)master.gain.setTargetAtTime(level,ctx.currentTime,.025)},
  tick(e){if(enabled&&ctx.currentTime-prev>.009){prev=ctx.currentTime;if(node.port)node.port.postMessage(e);else node.update(e)}},
  pause(){if(ctx)ctx.suspend()},resume(){if(enabled)ctx.resume()},close(){if(ctx)ctx.close()}}
}
