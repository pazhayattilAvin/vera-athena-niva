// Local one-class speaker filter. Features only, no audio in persistent storage.
const Speaker=(()=>{
 const rate=16000,win=640,step=320
 const quant=(a,q)=>[...a].sort((x,y)=>x-y)[Math.floor((a.length-1)*q)]
 const median=a=>quant(a,.5)
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
 const cos=Array.from({length:16},(_,i)=>Array.from({length:26},(_,k)=>Math.cos(Math.PI*(i+1)*(k+.5)/26)))
 const bands=Array.from({length:28},(_,i)=>Math.round(512*700*(Math.pow(1+7500/700,i/27)-1)/rate))
 const windowing=Array.from({length:512},(_,i)=>.54-.46*Math.cos(i*2*Math.PI/511))
 function features(a){
  const x=new Float64Array(512),y=new Float64Array(512)
  for(let i=0,j=0;i<512;i++){
   x[j]=(a[64+i]-.97*a[63+i])*windowing[i]
   let bit=256;while(bit&&(j&bit)){j^=bit;bit>>=1}j|=bit
  }
  for(let n=2;n<=512;n*=2){
   for(let j=0;j<n/2;j++){
    const c=Math.cos(2*Math.PI*j/n),s=-Math.sin(2*Math.PI*j/n)
    for(let k=j;k<512;k+=n){
     const m=k+n/2,u=x[m]*c-y[m]*s,v=x[m]*s+y[m]*c
     x[m]=x[k]-u;y[m]=y[k]-v;x[k]+=u;y[k]+=v
    }
   }
  }
  const log=[]
  for(let i=0;i<26;i++){
   const l=bands[i],m=bands[i+1],r=bands[i+2]
   let sum=0
   for(let k=l;k<r;k++)sum+=(x[k]*x[k]+y[k]*y[k])*(k<m?(k-l)/(m-l):(r-k)/(r-m))
   log.push(Math.log(sum+1e-10))
  }
  return cos.map(row=>row.reduce((v,c,i)=>v+c*log[i],0)/26)
 }
 function pitch(a){
  let best=0,lag=0,prev=0,prev2=0
  for(let d=42;d<=250;d+=2){
   let xy=0,xx=0,yy=0
   for(let i=0;i<win-d;i+=2){
    let x=a[i],y=a[i+d];xy+=x*y;xx+=x*x;yy+=y*y
   }
   let c=xy/Math.sqrt(xx*yy+1e-20)
   if(prev>prev2&&prev>=c&&prev>best+.055){best=prev;lag=d-2}
   prev2=prev;prev=c
  }
  return {p:best>.55?12*Math.log2(rate/lag):0,quality:best}
 }
 function extract(pcm){
  const frames=[]
  let peak=0
  for(let i=0;i+win<=pcm.length;i+=step){
   const a=pcm.subarray(i,i+win)
   let sum=0;for(const v of a)sum+=v*v
   const rms=Math.sqrt(sum/win);peak=Math.max(peak,rms)
   frames.push({a,rms,i})
  }
  if(peak<.006)return []
  return frames.filter(f=>f.rms>Math.max(.002,peak*.085)).map(f=>({...pitch(f.a),c:features(f.a),i:f.i})).filter(f=>f.p)
 }
 function describe(frames){
  if(frames.length<8)return null
  return [median(frames.map(f=>f.p)),...cos.map((_,i)=>avg(frames.map(f=>f.c[i]))),median(frames.map(f=>f.quality))]
 }
 function fit(rows,portable=false){
  if((portable ? rows.length<6||rows.length>10 : rows.length!==10)||rows.some(x=>!x||x.length!==18||!x.every(Number.isFinite)))return null
  const columns=rows[0].map((_,i)=>rows.map(x=>x[i]))
  const center=columns.map(median)
  const scales=columns.map((col,i)=>Math.min(i ? .24 : 2.4,Math.max(i ? .075 : 1.25,1.48*median(col.map(x=>Math.abs(x-center[i]))))))
  const model={quality:Math.min(.82,quant(columns[17],.1)-.045),center:center.slice(0,17),scales:scales.slice(0,17)}
  const scores=rows.map(x=>distance(model,x))
  if(quant(scores,.8)>2.1||Math.max(...scores)>3.5)return null
  model.limit=Math.min(1.6,Math.max(1.37,quant(scores,.9)*1.24))
  return model
 }
 function distance(m,x){
  const z=x.slice(0,17).map((v,i)=>Math.abs((v-m.center[i])/m.scales[i]))
  return Math.sqrt(.25*z[0]**2+.75*avg(z.slice(1).map(v=>v*v)))
 }
 function accepts(m,frames){
  const sample=describe(frames)
  if(!sample||!m||sample[17]<m.quality||!(distance(m,sample)<=m.limit)||Math.abs(sample[0]-m.center[0])>4.3)return false
  const pitches=frames.map(f=>f.p)
  if(quant(pitches,.9)-quant(pitches,.1)>7.5)return false
  for(let i=1;i<frames.length;i++){
   if(frames[i].i-frames[i-1].i>rate*.33){
    const group=frames.slice(i)
    if(group.length>=8&&distance(m,describe(group))>m.limit*1.16)return false
   }
  }
  if(frames.length>=24){
   const split=Math.floor(frames.length/2)
   if([frames.slice(0,split),frames.slice(split)].some(f=>distance(m,describe(f))>m.limit*1.36))return false
  }
  // Reject distinctly different voices in either half of a longer command.
  for(let i=0;i+10<=frames.length;i+=5){
   const segment=describe(frames.slice(i,i+10))
   if(Math.abs(segment[0]-m.center[0])>6||distance(m,segment)>m.limit*1.85)return false
  }
  return true
 }
 // Twelve time bins of cepstral features. The speaker check is separate.
 function pattern(frames){
  if(frames.length<8||frames.at(-1).i-frames[0].i>32000)return null
  return Array.from({length:12},(_,j)=>{
   const a=frames.slice(Math.floor(j*frames.length/12),Math.ceil((j+1)*frames.length/12))
   return Array.from({length:12},(_,k)=>+avg(a.map(f=>f.c[k])).toFixed(3))
  })
 }
 function cost(a,b){
  let prev=Array(13).fill(Infinity);prev[0]=0
  for(let i=1;i<=12;i++){
   const row=Array(13).fill(Infinity)
   for(let j=Math.max(1,i-2);j<=Math.min(12,i+2);j++){
    let sum=0
    for(let k=0;k<12;k++)sum+=(a[i-1][k]-b[j-1][k])**2
    row[j]=sum+Math.min(prev[j-1],row[j-1],prev[j])
   }
   prev=row
  }
  return Math.sqrt(prev[12]/144)
 }
 function match(p,templates){
  const nearest=list=>Math.min(...list.map(t=>cost(p,t)))
  const yes=nearest(templates||CallModel.positive),no=nearest(CallModel.negative)
  return {yes,no,ok:yes<(templates?.length===10 ? .34 : .32)&&yes<no*.94}
 }
 // Short wake-only check. Never use this for a command.
 function personal(m,calls,frames){
  const p=pattern(frames),x=describe(frames)
  if(!p||!x||!m||x[17]<m.quality||Math.abs(x[0]-m.center[0])>3.5)return false
  const score=match(p,calls)
  if(!score.ok||score.yes>.27||distance(m,x)>1.95)return false
  const inRange=frames.filter(f=>Math.abs(f.p-m.center[0])<5).length
  return inRange>=.74*frames.length
 }
 return {personal,pattern,cost,match,extract,describe,fit,accepts,distance}
})()

const ownerKey='athena-local-speaker-1'
function ownerProfile(){
 try{
  const value=localStorage.getItem(ownerKey)
  if(value==null)return null
  const p=JSON.parse(value)
  if(typeof p?.name==='string'&&p.model?.center?.length===17&&p.model?.scales?.length===17&&Number.isFinite(p.model.limit))return p
 }catch{}
 return {invalid:true}
}
function voicePanel(){
 const owner=ownerProfile()
 return '<div class="voicePanel"><h3>'+(owner?'Voice filter · '+esc(owner.name||'unavailable'):'My voice only')+'</h3>'+
 (!owner||owner.name===s.name?'<label class="pill" style="display:block;cursor:pointer">Import voice profile<input type="file" accept=".json,application/json" onchange="importCalls(this.files[0])"></label><small>Choose your Athena profile JSON. Processed only on this device.</small><p id="importStatus" role="status"></p>':'')+
 (!owner||owner.name===s.name?empty('For single-call wake, say “Athena” ten times when prompted. This trains a local sound pattern and keeps an existing command voice filter. Audio is discarded after each call.')+btn('Learn my Athena call','trainCallSound()','primary'):'')+
 empty('For the standard voice filter, learn from 10 new recordings in a quiet room. Athena checks every spoken request, including Talk once. Chrome may process speech online. Only voice features and selected names are saved here.')+
 empty('Experimental. Similar voices, recordings or overlapping speech can fool the filter. Anyone with browser access can reset it. Typed commands still work.')+
 (!owner||owner.name===s.name?btn(owner?'Retrain my voice':'Train my voice','trainSpeaker()','primary'):'')+
 (owner?btn('Delete voice profile','deleteSpeaker()','link'):'')+'</div>'
}
function deleteSpeaker(){
 if(!confirm('Delete the saved voice profile on this browser? Anyone can then use voice commands.'))return
 try{localStorage.removeItem(ownerKey);openPractice()}catch{pauseCalls('Could not delete the profile. Check site storage.')}
}
const ownerPrompts=['Athena','Hey Athena','Hello Athena','Hi Athena','Okay Athena','Athena, what time is it?','Hey Athena, turn on my lights','Hello Athena, when is my next meeting?','Good morning Athena','Athena, make coffee']
function trainSpeaker(){
 if(!practice||practice.running)return
 practice.samples=[];beginCalls()
}
function closeCapture(r){
 const c=r?.capture
 if(!c)return
 r.capture=null
 c.stream?.getTracks().forEach(t=>t.stop())
 if(c.node){c.node.port.onmessage=null;c.node.disconnect()}
 c.source?.disconnect();c.data.fill(0)
 c.ctx?.close().catch(()=>{})
}
async function captureSpeech(r,valid,fail){
 const c=r.capture={data:new Float32Array(16000*16),used:0}
 const active=()=>valid()&&r.capture===c
 try{
  c.ctx=new AudioContext({sampleRate:16000})
  await c.ctx.resume()
  if(!active())return
  if(c.ctx.sampleRate!==16000)throw Error()
  await c.ctx.audioWorklet.addModule('pcm.js')
  if(!active())return
  const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})
  if(!active()){stream.getTracks().forEach(t=>t.stop());return}
  c.stream=stream
  const track=stream.getAudioTracks()[0]
  track.onended=()=>{if(active())fail('audio-capture')}
  c.source=c.ctx.createMediaStreamSource(stream)
  c.node=new AudioWorkletNode(c.ctx,'athena-input')
  c.node.port.onmessage=({data})=>{
   if(!active())return
   if(c.used+data.length>c.data.length){
    c.data.copyWithin(0,16000);c.used-=16000
   }
   c.data.set(data,c.used);c.used+=data.length;callBoundary(r,c,data)
  }
  c.node.onprocessorerror=()=>{if(active())fail('audio-capture')}
  c.source.connect(c.node).connect(c.ctx.destination)
  r.start(track)
 }catch(e){
  if(active())fail(e.name==='NotAllowedError'?'not-allowed':'audio-capture')
 }
}
function voiceFrames(r){
 const c=r?.capture
 if(!c||c.ctx.state!=='running'||!c.used)return []
 try{return Speaker.extract(c.data.subarray(0,c.used))}catch{return []}
}
function verifiedTurn(r,owner,callOnly=false){
 if(!owner)return !ownerProfile()
 const current=ownerProfile()
 if(!current||current.invalid||current.name!==s.name||JSON.stringify(current)!==JSON.stringify(owner))return false
 try{
  const frames=voiceFrames(r)
  if(callOnly&&owner.portable)return Speaker.personal(owner.callVoice,owner.calls,frames)
  return Speaker.accepts(callOnly&&owner.callVoice||owner.model,frames)
 }catch{return false}
}
window.addEventListener('storage',e=>{
 if((e.key===ownerKey||e.key===null)&&listening){endConversation();hint('Voice settings changed. Restart the microphone.')}
})

// Find the end of one short call without depending on a transcript.
function callBoundary(r,c,data){
 if(!r.oncall||c.finished)return
 let energy=0
 for(const v of data)energy+=v*v
 const level=Math.sqrt(energy/data.length)
 c.peak=Math.max(level,c.peak||0)
 if(level>Math.max(.012,c.peak*.13)){c.loud=(c.loud||0)+data.length;c.last=c.used}
 if(c.loud>=960&&c.used-c.last>=7200){
  c.finished=true
  r.oncall()
  if(r.capture===c&&r.oncall&&c.finished){
   c.finished=false;c.loud=0;c.peak=0
  }
 }
}
function acousticWake(r,owner){
 if(!owner||!listening||onceMic||awake||talking||r!==rec||document.hidden)return false
 try{
  const frames=voiceFrames(r),p=Speaker.pattern(frames)
  if(!p||!Speaker.match(p,owner.calls).ok||!verifiedTurn(r,owner,true))return false
  pauseMic()
  fragment=''
  voiceTurn('Athena',[], '')
  if(!talking)resume()
  return true
 }catch{return false}
}
function trainCallSound(){
 if(!practice||practice.running)return
 practice.patterns=[];practice.samples=[]
 beginCalls()
}
function nextSound(p,valid){
 const r=p.rec={start(){if(valid())$('#callStatus').textContent='Speak now · Athena'}}
 r.oncall=()=>{
  if(!valid())return
  const frames=voiceFrames(r),pattern=Speaker.pattern(frames),sample=Speaker.describe(frames)
  if(!pattern||!sample)return pauseCalls('Please say only “Athena” clearly, then pause. Press Continue to retry.')
  if(p.patterns.length>=3&&Math.min(...p.patterns.map(t=>Speaker.cost(pattern,t)))>.43)
   return pauseCalls('That sounded different. Press Continue and repeat “Athena”.')
  p.patterns.push(pattern);p.samples.push(sample);p.calls.push('athena')
  clearTimeout(p.watch);p.rec=null;closeCapture(r)
  if(p.calls.length===10)return pauseCalls('Ten calls captured. Save to activate single-call wake.')
  p.status='Captured. Wait for the next prompt.';drawPractice()
  p.timer=setTimeout(nextCall,650)
 }
 p.watch=setTimeout(()=>{if(valid())pauseCalls('No clear call. Press Continue and try again in a quieter room.')},15000)
 captureSpeech(r,valid,code=>pauseCalls(micErrors[code]))
 return r
}

function readCalls(raw){
 const v=JSON.parse(raw),vec=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<150)
 const m=v.model
 if(v.format!=='Athena-wake-1'||!Array.isArray(v.calls)||v.calls.length<6||v.calls.length>10||
   !v.calls.every(t=>Array.isArray(t)&&t.length===12&&t.every(a=>vec(a,12)))||
   !vec(m?.center,17)||!vec(m.scales,17)||!m.scales.every((x,i)=>x>0&&x<=(i ? .24 : 2.4))||
   !Number.isFinite(m.limit)||m.limit<1.37||m.limit>1.6||!Number.isFinite(m.quality)||m.quality<.4||m.quality>.82)throw Error()
 return {calls:v.calls,model:{center:m.center,scales:m.scales,limit:m.limit,quality:m.quality}}
}
async function importCalls(file){
 const p=practice,box=$('#importStatus')
 if(!p||p.running||!file||!box)return
 try{
  if(file.size>80000)throw Error()
  const {calls,model}=readCalls(await file.text())
  if(p!==practice||p.running||p.key!==wakeKey()||!modal.open)return
  const saved=ownerProfile()
  if(saved&&(saved.invalid||saved.name!==s.name))throw Error()
  if(!confirm('Activate '+calls.length+' recorded calls for '+s.name+' on this browser? '+(saved?'This replaces the wake pattern and keeps your existing command filter.':'Your profile will also filter spoken commands.')))return
  localStorage.setItem(ownerKey,JSON.stringify({name:s.name,model:saved?.model||model,calls,callVoice:model,portable:true}))
 }catch{box.textContent='Could not import. Choose a valid Athena profile and allow site storage.';return}
 endPractice();modal.close()
 reply='Single-call wake enabled. Tap the microphone and say “Athena” once.'
 go(0)
}
