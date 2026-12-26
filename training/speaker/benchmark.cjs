const base=process.env.SAMPLE_DIR
const window={addEventListener(){}}
const fs=require('fs'), S=eval(fs.readFileSync('dist/speaker.js','utf8')+';Speaker')
const samples=['rms','slt','kal16','awb'].map(n=>Array.from({length:20},(_,i)=>{let b=fs.readFileSync(base+'v12'+n+i);return S.extract(new Float32Array(b.buffer,b.byteOffset,b.length/4))}))
for(let a of samples){
 let train=a.slice(0,10).map(S.describe),m=S.fit(train)
 console.log(a.slice(0,10).map(f=>f.length).join(','),m?.limit,m?.center[0],m&&samples.map(b=>b.slice(10).filter(x=>S.accepts(m,x)).length))
}
for(let [i,a] of samples.entries()){
 let m=S.fit(a.slice(0,10).map(S.describe))
 console.log('owner',i,a.slice(10).map((x,j)=>S.accepts(m,x)?'Y':'N').join(''))
}
const names=['rms','slt','kal16','awb']
function pcm(i,j){const b=fs.readFileSync(base+'v12'+names[i]+j);return new Float32Array(b.buffer,b.byteOffset,b.length/4)}
for(let [i,a] of samples.entries()){
 let m=S.fit(a.slice(0,10).map(S.describe)),mix=0,sequential=0
 for(let k=0;k<4;k++)if(k!==i)for(let j=10;j<20;j++){
 const x=pcm(i,j),y=pcm(k,29-j),vol=a=>Math.sqrt(a.reduce((n,f)=>n+f*f,0)/a.length)
 const ratio=vol(x)/vol(y),z=Float32Array.from({length:Math.max(x.length,y.length)},(_,i)=>((x[i]||0)+(y[i]||0)*ratio)*.5)
 if(S.accepts(m,S.extract(z)))mix++
 if(S.accepts(m,S.extract(new Float32Array([...x,...y]))))sequential++
 }
 console.log(names[i],{mix,sequential})
}
