const base=process.env.SAMPLE_DIR
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let nodes={},durable=new Map()
let src=['commands','engine','console','model','understand','voices/samples','natural','voice','schedule','learn','habits','call-model','speaker','feeling-model','feelings','vera','wake'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;')
let test=`
;(async()=>{
 let now=+new Date(2026,10,2,7,55);Date.now=()=>now;s.muted=true


 s.consent=true
 function sendVoice(transcript,isFinal=true){
   const entry=Object.assign([{transcript}],{isFinal})
   rec.onresult({resultIndex:0,results:[entry]})
 }

 modal.append=()=>{};modal.open=true
 const voice=source=>{let b=fs.readFileSync(base+'v12'+source);return new Float32Array(b.buffer,b.byteOffset,b.length/4)}
 let sample
 captureSpeech=r=>{
  const data=voice(sample)
  r.capture={ctx:{state:'running',close:async()=>{}},data,used:data.length}
  r.start()
 }
 openPractice();sample='kal160';trainSpeaker()
 for(let i=0;i<10;i++){
  let r=practice.rec
  r.onstart()
  r.onresult({resultIndex:0,results:[Object.assign([{transcript:ownerPrompts[i]}],{isFinal:true})]})
  r.onend()
  if(i<9){sample='kal16'+(i+1);timers.get(650)()}
 }
 assert.equal(practice.samples.length,10)
 saveCalls();assert(ownerProfile().model)
 assert(!s.devices[2])
 sample='slt11';listen();rec.onstart();sendVoice('Hey Athena');assert(!awake);assert(!rec)
 sample='kal1611';timers.get(320)();rec.onstart();sendVoice('Hey Athena');assert(awake);rec.onend()
 sample='slt13';timers.get(320)();rec.onstart();sendVoice('turn on the kitchen lights');assert(!s.devices[2])
 sample='kal1613';timers.get(320)();rec.onstart();sendVoice('turn on the kitchen lights');assert(s.devices[2])
 stopListening();sample='slt12';listen(true);rec.onstart();sendVoice('turn off the kitchen lights');assert(s.devices[2]);assert(!listening)
 openPractice();sample='kal160';trainCallSound()
 for(let i=0;i<10;i++){
  let r=practice.rec
  callBoundary(r,r.capture,new Float32Array(1024).fill(.08))
  r.capture.used+=7600
  callBoundary(r,r.capture,new Float32Array(128))
  if(i<9)timers.get(650)()
 }
 assert.equal(practice.patterns.length,10)
 saveCalls();assert.equal(ownerProfile().calls.length,10)
 sample='kal1610';listen();rec.onstart();rec.oncall();assert(awake);assert(!rec)
 stopListening();listen();rec.onstart();sendVoice('some other spelling');assert(awake)
 stopListening();sample='slt10';listen();rec.onstart();rec.oncall();assert(!awake);stopListening()
 console.log('Ten local calls, single wake without transcript, misheard name and guest checks passed')
 s.name='Guest';listen();assert(!listening)
 console.log('End-to-end speaker enrollment, owner, guest, wake, follow-up, Talk once and profile isolation passed')
})()
`
const timers=new Map()
let context={base,fs,console,assert,timers,SpeechSynthesisUtterance:class{},window:{
 SpeechRecognition:class{start(){} abort(){this.onend()}},
 speechSynthesis:{getVoices(){return []},cancel(){},speak(u){context.window.current=u}},
 addEventListener(){}},document:{querySelectorAll:()=>[],querySelector:k=>nodes[k]??={form:{q:{value:''}},setAttribute(){},close(){},showModal(){},addEventListener(){}},addEventListener(){},body:{append(){}}},localStorage:{getItem:k=>durable.get(k),setItem:(k,v)=>durable.set(k,v)},setInterval(){},setTimeout(fn,ms){timers.set(ms,fn);return ms},clearTimeout(ms){timers.delete(ms)},scrollTo(){}}
vm.runInNewContext(src+test,context).catch(err=>{console.error(err);process.exitCode=1})
