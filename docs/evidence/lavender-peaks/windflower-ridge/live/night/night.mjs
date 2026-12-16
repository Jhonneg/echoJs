// Generated keys, rising harmonics, then kick and bass at 15.6 s.
import {writeFileSync} from 'node:fs'
const rate=48000, samples=new Float32Array(29*rate), tau=2*Math.PI
const hz=midi=>440*2**((midi-69)/12)
function note(start,length,voice){
  for(let i=0;i<length*rate;i++){
    const t=i/rate
    samples[Math.round(start*rate)+i]+=voice(t)*Math.min(1,t/.003,(length-t)/.025)
  }
}
const chords=[[38,66,69,73,76],[33,64,69,71,73],[35,66,69,71,74],[31,62,66,69,71]]
for(let bar=0;bar<11;bar++){
  const start=1.2+2.4*bar, [root,...chord]=chords[bar%4]
  for(let n=0;n<8;n++){
    const f=hz(chord[[0,2,1,3,2,1,3,2][n]])
    note(start+.3*n,.86,t=>(n%2?.075:.105)*Math.exp(-5*t)*(Math.sin(tau*f*t)+.18*Math.sin(2.002*tau*f*t)))
  }
  if(bar>=3 && bar<6){
    for (const pitch of chord) {
      const f=hz(pitch)
      note(start,2.4,t=>Math.min(1,t/.26,(2.4-t)/.3)*(.04+.032*(bar-3+t/2.4))*
        (Math.sin(tau*f*t)+.42*Math.sin(tau*f*3.01*t)+.22*Math.sin(tau*f*8.01*t)))
    }
  }
  if(bar<6||bar>=10)continue
  for(let b=0;b<4;b++){
    const beat=start+b*.6
    note(beat,.39,t=>.69*Math.exp(-10*t)*Math.sin(tau*(53*t+2.8*(1-Math.exp(-44*t)))))
    note(beat+.16,.38,t=>.21*Math.sin(hz(root+(b==3?7:0))*tau*t)*Math.min(1,t/.045)*Math.exp(-3*t))
    note(beat+.3,.11,t=>.033*Math.exp(-47*t)*[5612,7133,8201,10243].reduce((s,f)=>s+Math.sin(tau*f*t),0))
    if(b%2)note(beat,.19,t=>.048*Math.exp(-23*t)*Math.sin(tau*344*t+10*Math.sin(tau*1813*t)))
  }
}
const wav=Buffer.alloc(44+samples.length*2)
wav.write('RIFF'); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8)
for(const [addr,value] of [[16,16],[24,rate],[28,rate*2],[40,samples.length*2]])wav.writeUInt32LE(value,addr)
for(const [addr,value] of [[20,1],[22,1],[32,2],[34,16]])wav.writeUInt16LE(value,addr)
wav.write('data',36)
samples.forEach((x,i)=>wav.writeInt16LE(Math.round(Math.min(1,Math.max(-1,x))*32767),44+i*2))
writeFileSync('night.wav',wav)
