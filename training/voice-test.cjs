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
 listen()
 assert.equal($('#mode').textContent,'CONNECTING')
 rec.onstart()
 assert.equal($('#mode').textContent,'AWAITING ATHENA')

 const names=['Athena','Hey Athena','Hello, Athena!','Hi Athena','Good morning Athena','Good evening, Athena','Yo Athena','Wake up Athena','Okay Athena','Hey there Athena','Namaste Athena','Excuse me Athena','Hey A Thena','Hey, Athina','Hi Atheena','Hello Athena Niva']
 for(const name of names){
   clearConversation();sendVoice(name);assert(awake,name)
   assert.equal(s.devices[2],0)
 }
 clearConversation()
 sendVoice('we were talking about Athena, turn on the kitchen lights')
 assert.equal(s.devices[2],0)
 let alternatives=Object.assign([{transcript:'Hey a Tina'},{transcript:'Hey Athena'}],{isFinal:true})
 rec.onresult({resultIndex:0,results:[alternatives]});assert(awake)
 clearConversation()
 alternatives[1].transcript='Hey Athena turn on the kitchen lights'
 rec.onresult({resultIndex:0,results:[alternatives]});assert(!awake);assert(!s.devices[2])
 sendVoice('Hello Athena, can you hear me?');assert.match(reply,/hear you|here/)
 now+=5000;sendVoice('turn on the kitchen lights');assert(s.devices[2])
 sendVoice('Could you dim them to forty percent?');assert.equal(s.lab['kitchen · lights'].brightness,'40%')
 now+=70000;sendVoice('turn them off');assert(!s.devices[2])
 assert.equal($('#endVoiceButton').hidden,false)
 now+=600000;sendVoice('turn on the kitchen lights');assert(s.devices[2])
 sendVoice('thanks');assert(awake)
 rec.onerror({error:'no-speech'});rec.onend();timers.get(320)();rec.onstart()
 now+=600000;sendVoice('make coffee');assert(s.devices[12])
 sendVoice('switch off the coffee maker');assert(!s.devices[12])
 document.hidden=true;pauseHiddenConversation();assert(!awake&&!listening);document.hidden=false
 listen();rec.onstart();sendVoice('turn off the kitchen lights');assert(s.devices[2])
 sendVoice('Hello Athena, turn off the kitchen lights');assert(!s.devices[2])
 clearConversation()
 rec.onresult({resultIndex:0,results:[Object.assign([{transcript:'Hey Athena'}],{isFinal:true}),Object.assign([{transcript:'turn on'}],{isFinal:false})]})
 assert(!awake);sendVoice('turn on the kitchen lights');assert(s.devices[2])
 sendVoice('turn them off');assert(!s.devices[2])
 sendVoice('Stop listening');assert(!listening&&!awake);assert($('#endVoiceButton').hidden)
 listen();rec.onstart()
 console.log(names.length,'greetings, split phrases, alternatives, continuous conversation, silence and stop passed')
 sendVoice('Athena, turn on the kitchen lights',false)
 assert.equal(s.devices[2],0)
 sendVoice('Vera, turn on the kitchen lights')
 assert.equal(s.devices[2],0)
 assert.match(voiceHint,/Talk once/)
 sendVoice('Hey Athena, turn on the kitchen lights')
 assert.equal(s.devices[2],1)
 now+=30000;sendVoice('dim them to thirty percent')
 assert.equal(s.lab['kitchen · lights'].brightness,'30%')
 listen(true);rec.onstart()
 sendVoice('turn off the kitchen lights')
 assert.equal(s.devices[2],0);assert(!listening)
 for(const code of ['not-allowed','network','audio-capture','service-not-allowed','language-not-supported']){
   listen();rec.onerror({error:code})
   assert(!listening);assert.equal(voiceHint,micErrors[code])
 }
 listen(true);rec.onend();assert(!listening);assert.match(voiceHint,/No speech/)
 s.muted=false
 listen();rec.onstart();let old=rec
 sendVoice('Athena')
 assert(talking&&!rec);old.onend()
 for(let i=0;i<5&&talking;i++){window.current.onend();if(talking)timers.get(135)()}
 assert(listening)
 timers.get(320)()
 assert(rec!==old);rec.onstart();assert.equal($('#mode').textContent,'LISTENING')
 sendVoice('make coffee')
 assert(s.devices[12]);window.current.onerror()
 assert(awake);assert(!talking);assert.match(voiceHint,/Speech unavailable/)
 let stale=timers.get(320);stopListening();stale();assert(!rec)
 globalThis.Audio=class{
  constructor(path){this.path=path}
  play(){return Promise.resolve()}
  pause(){this.stopped=true}
 }
 playSample('bf_emma')
 let clip=voiceAudio
 assert.equal(clip.path,'voices/bf_emma0.mp3')
 playSample('af_heart')
 assert(clip.stopped)
 assert.equal(voiceAudio.path,'voices/af_heart0.mp3')
 voiceAudio.onended();assert(!talking)
 speak(instantLines[2]);voiceAudio.onerror();assert(talking);window.current.onend();assert(!talking)
 globalThis.Worker=class{postMessage(data){this.last=data}terminate(){}}
 globalThis.AudioContext=class{
  state='running'
  createBuffer(){return {copyToChannel(){}}}
  createBufferSource(){return {connect(){},disconnect(){},start(){},stop(){}}}
 }
 s.fullVoice=true;s.athenaVoice='bf_emma'
 loadNatural()
 const w=speechWorker
 w.onmessage({data:{type:'ready'}})
 speak('You have a meeting at noon.')
 assert.equal(w.last.voice,'bf_emma')
 let packet={data:{type:'audio',id:w.last.id,audio:new Float32Array(10),rate:24000}}
 stopVoice();w.onmessage(packet);assert(!voiceSource)
 speak('You have a meeting at five.')
 packet.data.id=w.last.id;w.onmessage(packet);assert(talking)
 voiceSource.onended();assert(!talking)
 speak('Checking fallback.')
 w.onerror();assert(!s.fullVoice);window.current.onend();assert(!talking)
 console.log('Neural previews, interruption, late packets, custom speech and fallback passed')
 console.log('Voice input, wake gating, push to talk, errors, speech output and restart passed')
})()
`
const timers=new Map()
let context={console,assert,timers,SpeechSynthesisUtterance:class{},window:{
 SpeechRecognition:class{start(){} abort(){this.onend()}},
 speechSynthesis:{getVoices(){return []},cancel(){},speak(u){context.window.current=u}},
 addEventListener(){}},document:{querySelectorAll:()=>[],querySelector:k=>nodes[k]??={form:{q:{value:''}},setAttribute(){},close(){},showModal(){},addEventListener(){}},addEventListener(){},body:{append(){}}},localStorage:{getItem:k=>durable.get(k),setItem:(k,v)=>durable.set(k,v)},setInterval(){},setTimeout(fn,ms){timers.set(ms,fn);return ms},clearTimeout(ms){timers.delete(ms)},scrollTo(){}}
vm.runInNewContext(src+test,context).catch(err=>{console.error(err);process.exitCode=1})
