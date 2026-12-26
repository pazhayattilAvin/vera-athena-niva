// English voice playback. The optional worker generates custom replies on this device.
const voiceList={af_heart:'Heart · American English',bf_emma:'Emma · British English'}
let speechWorker=null,voiceReady=false,voiceMessage='',voiceAudio=null,voiceContext=null,voiceSource=null,workerTimeout,voiceRequest=0,pendingVoice=null
function preferredVoice(){return Object.hasOwn(voiceList,s.athenaVoice)?s.athenaVoice:'af_heart'}
function setVoiceMessage(text){
 voiceMessage=text
 const node=$('#naturalStatus')
 if(node)node.textContent=text
 const badge=$('#voiceBadge')
 if(badge)badge.textContent=text
}
function voiceStudio(){
 const items=Object.entries(voiceList).map(([id,label])=>line(esc(label),btn('Hear sample',"playSample('"+id+"')",'pill')+' '+btn(s.athenaVoice!=='device'&&preferredVoice()===id?'Selected':'Use voice',"pickVoice('"+id+"')",s.athenaVoice!=='device'&&preferredVoice()===id?'primary':'pill'))).join('')
 pop('Athena’s voice','<div class="studio">'+empty('Choose a voice for greetings and common replies. Enable the full model for custom sentences, meeting reminders and AI chat.')+items+
 line('System voice',btn(s.athenaVoice==='device'?'Selected':'Use system',"pickVoice('device')"))+
 '<label>Speaking speed <output id="speedRead">'+Number(s.rate).toFixed(2)+'×</output><input type=range min=.75 max=1.2 step=.01 value="'+s.rate+'" oninput="s.rate=+this.value;save();document.querySelector(&quot;#speedRead&quot;).textContent=s.rate.toFixed(2)+&quot;×&quot;"></label>'+
 '<div class="flex wrap">'+btn('Stop audio','cancelSample()')+btn('Voice settings','prefs()')+'</div>'+
 '<h3>Full neural voice</h3>'+empty('Optional download of about 115 MB including the Kokoro model from Hugging Face. Your browser can cache the files. Speech is generated locally. The system voice covers other replies while loading or if generation fails.')+
 btn(s.fullVoice?'Turn off full voice':'Enable full voice','toggleFullVoice()','primary')+'<p role=status id=naturalStatus>'+esc(voiceMessage)+'</p></div>')
}
function pickVoice(id){
 cancelSample()
 s.athenaVoice=id;s.muted=false
 if(id==='device'){s.fullVoice=false;unloadVoice();setVoiceMessage('Using your system voice.')}
 else if(voiceReady)setVoiceMessage("Full voice ready · "+voiceList[id])
 else if(!s.fullVoice)setVoiceMessage('Selected '+voiceList[id]+'.')
 save();topbar();voiceStudio()
}
function playSample(id){
 s.muted=false;save();topbar();speak(instantLines[0],'',id)
}
function cancelSample(){stopVoice();micUI();resume()}
function stopNatural(){
 voiceRequest++
 if(voiceAudio){voiceAudio.onended=voiceAudio.onerror=null;clearTimeout(voiceAudio.guard);voiceAudio.pause();voiceAudio=null}
 if(voiceSource){voiceSource.onended=null;try{voiceSource.stop()}catch{}voiceSource.disconnect();voiceSource=null}
 if(pendingVoice){clearTimeout(pendingVoice.timeout);pendingVoice=null}
}
function unloadVoice(){
 clearTimeout(workerTimeout);speechWorker?.terminate();speechWorker=null;voiceReady=false
}
function failedVoice(){
 const pending=pendingVoice
 pendingVoice=null;clearTimeout(pending?.timeout)
 unloadVoice();s.fullVoice=false;save()
 setVoiceMessage('Full voice unavailable. Using instant clips and system speech. Retry in Voices.')
 pending?.fallback()
}
function loadNatural(){
 if(speechWorker||!s.fullVoice||s.athenaVoice==='device')return
 try{
  const w=speechWorker=new Worker('voices/worker.mjs',{type:'module'})
  setVoiceMessage('Preparing voice…')
  workerTimeout=setTimeout(failedVoice,180000)
  w.onerror=()=>{if(w===speechWorker)failedVoice()}
  w.onmessage=({data:d})=>{
   if(w!==speechWorker)return
   if(d.type==='progress')return setVoiceMessage(d.percent>=100?'Starting the voice model…':'Downloading voice · '+d.percent+'%')
   if(d.type==='ready'){clearTimeout(workerTimeout);voiceReady=true;setVoiceMessage('Full voice ready · '+voiceList[preferredVoice()]);return}
   if(d.type==='failed'&&d.id==null)return failedVoice()
   if(!pendingVoice||d.id!==pendingVoice.id)return
   let job=pendingVoice;clearTimeout(job.timeout);pendingVoice=null
   if(d.type!=='audio'||!d.audio?.length)return job.fallback()
   try{
    const buffer=voiceContext.createBuffer(1,d.audio.length,d.rate)
    buffer.copyToChannel(d.audio,0)
    const source=voiceSource=voiceContext.createBufferSource()
    source.buffer=buffer;source.connect(voiceContext.destination)
    source.onended=()=>{if(voiceSource===source){voiceSource=null;source.disconnect();job.next()}}
    source.start()
   }catch{job.fallback()}
  }
  w.postMessage({type:'load'})
 }catch{failedVoice()}
}
function toggleFullVoice(){
 cancelSample()
 if(s.fullVoice){unloadVoice();s.fullVoice=false;setVoiceMessage('Full voice off.')}
 else{
  if(s.athenaVoice==='device')s.athenaVoice='af_heart'
  s.fullVoice=true;s.muted=false;topbar();prepareSound();loadNatural()
 }
 save();voiceStudio()
}
function prepareSound(){
 if(!s.fullVoice||typeof AudioContext==='undefined')return
 try{voiceContext??=new AudioContext();if(voiceContext.state==='suspended')voiceContext.resume().catch(()=>{})}catch{}
}
function naturalSpeech(text,cleaned,tone,preview,id,done,fallback){
 if(typeof Audio==='undefined'||!preview&&(s.athenaVoice==='device'||!/^en/.test(s.lang)))return false
 const voice=preview||preferredVoice()
 const index=instantLines.indexOf(text.trim().replace(/[’]/g,"'"))
 const active=()=>id===speechID&&talking
 const pace=['sadness','worry','regret','frustration'].includes(tone)?.96:tone==='joy'?1.03:1
 if(index>=0&&index!==1){
  const a=voiceAudio=new Audio('voices/'+voice+index+'.mp3')
  a.playbackRate=Math.min(1.2,Math.max(.8,s.rate/.96*pace))
  const drop=()=>{if(active()&&a===voiceAudio){stopNatural();fallback()}}
  a.onended=()=>{if(active()&&a===voiceAudio){clearTimeout(a.guard);voiceAudio=null;done(false)}}
  a.guard=setTimeout(drop,20000)
  a.onerror=drop
  a.play().catch(drop)
  return true
 }
 if(!s.fullVoice)return false
 prepareSound();loadNatural()
 if(!voiceReady||voiceContext?.state!=='running')return false
 const parts=cleaned.match(/.{1,128}(?:[.!?](?=\s|$)|$)|.{1,120}(?:\s|$)|.{1,120}/g)||[cleaned]
 let i=0
 function next(){
  if(!active())return
  if(i===parts.length)return done(false)
  const token=++voiceRequest,part=parts[i++].trim()
  const retry=()=>{if(active()){setVoiceMessage('Using system voice for this reply.');fallback(parts.slice(i-1).join(' '))}}
  pendingVoice={id:token,next,fallback:retry,timeout:setTimeout(failedVoice,60000)}
  speechWorker.postMessage({id:token,type:'say',text:part,voice,speed:Math.min(1.24,Math.max(.78,s.rate/.96*pace))})
 }
 next();return true
}
