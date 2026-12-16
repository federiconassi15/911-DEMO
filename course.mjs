import {lapLength} from './dynamics.mjs'
import {clamp,sin,cos,smooth,TAU} from './geometry.mjs'
// Bridge-relative stationing. Positions rounded to 100 m. Hand-authored bend radii,
// lengths, banks and grades make a guided illustration, not a survey of the circuit.
export const stations=[
 [0,'Antoniusbuche'],[500,'Tiergarten'],[800,'Hohenrain'],[1800,'Hatzenbach'],[2500,'Hocheichen'],
 [3200,'Quiddelbacher Höhe'],[3400,'Flugplatz'],[4500,'Schwedenkreuz'],[4800,'Aremberg'],[5600,'Fuchsröhre'],
 [6200,'Adenauer Forst'],[7000,'Metzgesfeld'],[7400,'Kallenhard'],[8400,'Wehrseifen'],[8900,'Breidscheid'],
 [9350,'Ex-Mühle'],[9900,'Bergwerk'],[11100,'Kesselchen'],[11800,'Mutkurve'],[12200,'Klostertal'],
 [13000,'Karussell'],[13900,'Hohe Acht'],[14200,'Hedwigshöhe'],[14500,'Wippermann'],[14900,'Eschbach'],
 [15200,'Brünnchen'],[15600,'Eiskurve'],[16000,'Pflanzgarten'],[16900,'Stefan-Bellof-S'],
 [17500,'Schwalbenschwanz'],[18300,'Galgenkopf'],[19000,'Döttinger Höhe']
]
export const loop=x=>(x%lapLength+lapLength)%lapLength
export const sector=x=>stations.findLast(r=>r[0]<=loop(x))[1]
const turns=[
 [208,497],[465,-406],[612,197],[766,-138],[863,93],[974,-111],[1230,-215],[1510,244],
 [1760,166],[1910,-113],[2040,97],[2150,-111],[2280,112],[2386,-90],[2512,-127],[2630,111],
 [2970,510],[3376,-182],[3514,-238],[3912,496],[4468,301],[4812,-87],[5110,306],[5330,-266],
 [5540,317],[5734,-282],[5950,227],[6118,-146],[6220,78],[6314,-81],[6765,193],[7000,131],
 [7168,-122],[7432,-96],[7700,141],[7930,-158],[8060,173],[8190,-135],[8420,62],[8594,-73],
 [8976,99],[9213,-86],[9614,193],[9920,-91],[10490,378],[10960,321],[11270,-253],[11786,222],
 [12128,-187],[12319,-121],[12608,181],[13074,49,139],[13441,-157],[13860,-96],[14101,152],
 [14332,-94],[14476,129],[14622,-97],[14939,103],[15185,-122],[15376,-102],[15617,119],
 [15910,-175],[16174,133],[16334,-130],[16617,-221],[16872,248],[17039,-246],[17284,198],
 [17500,113],[17708,-168],[18274,-158],[18506,-251]
]
const data=new Float32Array(lapLength)
for(let [pos,r,length] of turns){
 const span=length||clamp(Math.abs(r)*.89,74,210)
 for(let j=-Math.floor(span*.68);j<=span*.68;j++)data[loop(pos+j)]+=smooth(Math.abs(j),span*.68,span*.274)/r
}
export function bend(x){let a=loop(x),i=Math.floor(a);return data[i]+(a-i)*(data[(i+1)%lapLength]-data[i])}
export function bank(x){let d=loop(x);return .385*smooth(d,12958,13027)*(1-smooth(d,13119,13189))}
export function grade(x){let d=TAU*loop(x)/lapLength
 return (.037*cos(d*14+.94)+.024*cos(d*63-.376)+.015*sin(d*43))*(1-smooth(loop(x),18900,19220)*smooth(loop(x),20790,20501))-.075*smooth(loop(x),5060,5350)*smooth(loop(x),5970,5640)
}
// Integrate a moving segment from the car tangent in both directions. Each row
// stores local X, Z, height, bank and yaw. Spacing matches the 4 m road strips.
export function ribbon(origin,first,sign){
 const rows=[],slope=grade(origin)
 for(let side of [-1,1]){
  let x=0,z=0,y=0,a=0,last=origin
  for(let i=side<0?-1:0;side<0?i>=-10:i<=49;i+=side){
   const b=first+i*sign*4,len=b-last,m=(last+b)*.5
   let da=bend(m)*len
   x-=len*cos(a+da*.5);z+=len*sin(a+da*.5);y+=(grade(m)-slope)*len;a+=da
   rows[i]=[x,z,y,bank(b),a];last=b
  }
 }
 return rows
}
