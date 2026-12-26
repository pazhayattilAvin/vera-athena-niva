// Calibrate on final browser transcripts only. No training audio or trial history is persisted.
let practice=null
const wakeKey=()=> 'athena-calls-v1:'+JSON.stringify([s.name,s.lang])
function cleanCall(text){
 return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim().replace(greetingLead,'')
}
function usableCall(x){
 return x.length>=4&&x.length<=25&&x.split(' ').length<=3&&
  !/\d|\b(hey|hi|hello|okay|please|no|yes|not|off|on|open|close|switch|turn|make|coffee|set|cancel|stop|start|lock|unlock|light|lights|fan|help|time|good|morning|the|to|this|that|and|what|how|you|me|it|my|is|can|do|call|thank|thanks)\b/.test(x)
}
function savedCalls(){
 try{
  let a=JSON.parse(localStorage.getItem(wakeKey())||'[]')
  return a.filter(x=>typeof x==='string'&&usableCall(x)&&x===cleanCall(x))
 }catch{return []}
}
// Use lower-ranked transcripts only to acknowledge a greeting, never to select a device command.
const greetingLead=/^(?:(?:hey+|hi+|hello+|hay|hai|hiya|yo|ok(?:ay)?|good (?:morning|afternoon|evening)|namaste|vanakkam|namaskaram)(?: there)?|excuse me|wake up)(?=$|[\s,.!?:;-])[\s,.!?:;-]*/i
const callPrompts=['Athena','Hey Athena','Hello Athena','Hi Athena','Okay Athena','Athena','Hey Athena','Hello Athena','Good morning Athena','Athena']
function matchCall(t){
 const body=t.trim().replace(greetingLead,'')
 const direct=body.match(wakePattern)
 if(direct)return [t,direct[1]]
 const words=Array.from(body.matchAll(/[\p{L}\p{M}\p{N}]+/gu))
 for(const alias of savedCalls().sort((a,b)=>b.length-a.length)){
  const end=words[alias.split(' ').length-1]
  if(!end)continue
  const stop=end.index+end[0].length
  if(cleanCall(body.slice(0,stop))===alias)return [t,body.slice(stop).replace(/^[\s,.!?:;-]+/,'')]
 }
 return null
}
function alternateHello(results,t){
 if(results.length!==1||!greetingLead.test(t)||t.split(/\s+/).length>4)return null
 for(const alt of Array.from(results[0]).slice(1,4)){
  let m=matchCall(alt.transcript)
  if(m&&!m[1].trim())return m
 }
 return null
}
function welcome(t){
 let time=t.match(/\bgood (morning|afternoon|evening)\b/i)
 if(time)return 'Good '+time[1].toLowerCase()+', '+s.name+'. How can I help?'
 if(/^(hello|hi|hiya)\b/i.test(t))return variation(['Hello, '+s.name+'. I’m listening.','Hi, '+s.name+'! What’s on your mind?'])
 return greeting()
}
function socialReply(q){
 if(/^(?:hey|hi|hello|good morning|good afternoon|good evening)(?: there)?$/.test(q))return welcome(q)
 if(/^(?:are you (?:there|awake|listening|online)|can you hear me|you there|can you listen to me)(?: now)?$/.test(q))
  return variation(['Yes, '+s.name+'. I can hear you.','I’m here, '+s.name+'. What do you need?'])
 if(/^(how are you(?: doing)?|how.?s it going|what.?s up)(?: today)?$/.test(q))
  return variation(['I’m doing well, '+s.name+'. How are you?','Ready to help, '+s.name+'. How’s your day going?'])
 if(/^(?:i am|i.m|im) (?:fine|good|great|doing well|okay|well)(?: thanks)?$/.test(q))return 'Glad to hear it, '+s.name+'. What shall we do next?'
 if(/^(?:can|could|would) you help me$/.test(q))return 'Of course, '+s.name+'. What would you like me to do?'
 if(/^(?:thank you|thanks|thanks a lot|thank you very much)(?: athena)?$/.test(q))return variation(['Anytime, '+s.name+'.','My pleasure, '+s.name+'.'])
}
let fragment='',fragmentUntil=0
function clearConversation(){
 awake=false;fragmentUntil=0;fragment=''
}
function endConversation(){
 feelingThread=null
 stopVoice();stopListening();topic=null;pendingRoom=null
}
function pauseHiddenConversation(){
 if(document.hidden&&listening){
  endConversation()
  hint('Microphone off because this tab was hidden. Tap the mic to start again.')
 }
}
document.addEventListener('visibilitychange',pauseHiddenConversation)
function voiceTurn(t,results,interim){
 if(fragment&&Date.now()<fragmentUntil&&!matchCall(t))t=fragment+' '+t
 fragment=''
 let m=matchCall(t)
 if(!m&&!onceMic&&!awake)m=alternateHello(results,t)
 const q=(m?m[1]:t).trim(),plain=q.toLowerCase().replace(/[?.!]+$/,'').trim()
 const stop=/^(?:stop listening|end conversation|end session|go to sleep|goodbye|bye|that.s all|thats all|never mind|nevermind)$/.test(plain)
 if(!onceMic&&!m&&!awake&&plain!=='stop listening'){
   hint('Heard “'+t.slice(0,90)+'”. Try “Hey Athena”, Train Athena or Talk once.')
   return
 }
 if(stop){
   endConversation()
   return say('Of course, '+s.name+'. The microphone is off.')
 }
 // Chrome can finalize the name while the actual request is still being transcribed.
 if(m&&!q&&interim){
   fragment=t;fragmentUntil=Date.now()+5000
   hint('Hearing “'+interim.slice(0,120)+'”');return
 }
 if(onceMic)stopListening()
 else if(m&&listening)awake=true
 micUI()
 heard='Heard “'+t.slice(0,140)+'”';hint('')
 const answer=!q?welcome(t):socialReply(plain)
 if(answer)return say(answer)
 return askVera(q,false,true)
}
function callCounts(calls){
 const counts=new Map()
 for(const x of calls)counts.set(x,1+(counts.get(x)||0))
 return [...counts].sort((a,b)=>b[1]-a[1])
}
function haltPractice(){
 const p=practice
 if(!p)return
 clearTimeout(p.timer);clearTimeout(p.watch)
 p.running=false
 const r=p.rec;p.rec=null;closeCapture(r)
 try{r?.abort()}catch{}
}
function endPractice(){haltPractice();practice=null}
function openPractice(){
 stopListening();stopVoice();endPractice()
 practice={key:wakeKey(),calls:[],running:false,chosen:new Set(savedCalls()),status:'',rec:null}
 pop('Train Athena','<div id="callLab"></div>')
 drawPractice()
}
function drawPractice(){
 const p=practice,box=$('#callLab')
 if(!p||!box)return
 const n=p.calls.length,done=n===10
 const existing=savedCalls()
 const counts=callCounts(p.calls)
 let rows=''
 if(done&&p.patterns){p.options=existing;rows=empty("10 of 10 calls ready")}else if(done){
  const choices=counts.concat(existing.filter(x=>!p.calls.includes(x)).map(x=>[x,0]))
  p.options=choices.map(([x])=>x)
  rows=choices.map(([x,count],i)=>{
   const builtIn=!!x.match(wakePattern)
   const label=builtIn?'Built in':existing.includes(x)?'Saved':count>=2?'Repeated':'Heard once'
   return '<label class="callRow">'+(builtIn?'':('<input type=checkbox '+(p.chosen.has(x)?'checked':'')+' onchange="chooseCall('+i+',this.checked)">'))+'<b>'+esc(x)+'</b><small>'+label+' · '+count+'/10</small></label>'
  }).join('')
 }else if(n){
  rows='<div class=callHistory>'+p.calls.map((x,i)=>'<span>'+(i+1)+' · '+esc(x)+'</span>').join('')+'</div>'
 }else if(existing.length)rows=empty('Saved for this profile · '+existing.map(esc).join(', '))+btn('Forget learned names','forgetCalls()','link')
 const title=p.samples?(done?'Review your voice profile':'Voice enrollment · '+Math.min(n+1,10)+' of 10'):done?'Review what Chrome heard':p.running?'Call '+(n+1)+' of 10':n?'Paused':'Practice 10 greetings'
 box.innerHTML=(!n&&!p.running&&!p.samples?voicePanel():'')+'<small>'+esc(s.name)+' · '+esc(s.lang)+'</small><h3>'+title+'</h3><progress max=10 value="'+n+'"></progress>'+
 empty(p.patterns?(done?'Your voice filter and wake pattern will be saved on this browser.':'Say “Athena” once at each Speak now prompt. Wait in silence between calls.'):done?'Select only names you want to wake Athena. Repeated names are suggested. Common words can trigger accidental replies.':'Read each prompt once in your usual voice when you see Speak now. Pause until the next prompt. Commands are disabled during training.')+
 '<div id=callStatus role=status>'+esc(p.status)+'</div>'+(embedded?'<a class=directMic target=_blank rel=noopener href="./">Open Athena in a separate tab for training ↗</a>':'')+rows+
 '<div class="flex wrap">'+(done?btn(p.patterns?'Save single-call wake':p.samples?'Save & enable voice filter':'Save & finish','saveCalls()','primary'):p.running?btn('Pause','pauseCalls()'):btn(n||p.patterns?'Continue':'Start training','beginCalls()','primary'))+
 (n&&!p.running?btn('Redo last','redoCall()')+btn('Start over','openPractice()','link'):'')+'</div>'+
 (p.samples?empty('Save after all 10 samples to enable speaker matching. Previous training stays active until you save.') : !n?empty('Use Start training for wake names only. Your browser may process speech online.'):'')
}
function chooseCall(i,on){
 const x=practice.options[i]
 if(on)practice.chosen.add(x);else practice.chosen.delete(x)
}
function forgetCalls(){
 if(!confirm('Forget the learned wake names for this profile and language?'))return
 localStorage.removeItem(wakeKey());openPractice()
}
function saveCalls(){
 const p=practice
 if(!p||p.calls.length!==10||p.key!==wakeKey())return
 const list=p.patterns?savedCalls():p.options.filter(x=>p.chosen.has(x)&&usableCall(x)&&!x.match(wakePattern))
 const model=p.samples&&Speaker.fit(p.samples)
 if(p.samples&&!model){p.status='Samples were too inconsistent. Start over in a quiet room with only you speaking.';drawPractice();return}
 try{
  if(model){
   const old=ownerProfile()
   const prior=p.patterns&&old?.name===s.name&&!old.invalid?old.model:null
   if(prior&&p.samples.filter(x=>Speaker.distance(prior,x)<=prior.limit*1.25).length<6){
    p.status='The calls differ from the saved speaker. Try again or retrain the standard voice filter first.';drawPractice();return
   }
   localStorage.setItem(ownerKey,JSON.stringify({name:s.name,model:prior||model,calls:p.patterns,callVoice:p.patterns?model:undefined}))
  }
  localStorage.setItem(p.key,JSON.stringify(list))
 }catch{p.status='Could not save. Allow site storage and try again.';drawPractice();return}
 endPractice();modal.close()
 reply=p.patterns?'Single-call wake enabled. Tap the microphone and say “Athena” once.':model?'Voice filter enabled for '+s.name+'. Tap the mic and say “Hey Athena”.':(list.length?'Saved '+list.length+' extra wake '+(list.length===1?'name':'names')+'.':'Using the built-in Athena wake word.')+' Tap the microphone to try it.'
 go(0)
}
function pauseCalls(msg=''){haltPractice();practice.status=msg;drawPractice()}
function redoCall(){
 practice.patterns?.pop();practice.samples?.pop();const removed=practice.calls.pop()
 if(!savedCalls().includes(removed)&&practice.calls.filter(x=>x===removed).length<2)practice.chosen.delete(removed)
 pauseCalls()
}
function beginCalls(){
 if(micBlocked())return pauseCalls(deniedMic)
 if(!practice?.patterns&&!SR)return pauseCalls('Speech recognition is unavailable. Open the site directly in Chrome.')
 if(!practice||practice.running||practice.calls.length>=10)return
 practice.running=true;nextCall()
}
function nextCall(){
 const p=practice
 if(!p||!p.running||p.key!==wakeKey()||!modal.open||!$('#callLab'))return endPractice()
 if(talking||document.hidden)return pauseCalls('Return to this tab and continue when it is quiet.')
 p.status='Getting ready…';drawPractice()
 let r,accepted=false
 const valid=()=>practice===p&&p.running&&p.rec===r&&modal.open&&p.key===wakeKey()&&$('#callLab')
 try{
  if(p.patterns){r=nextSound(p,()=>practice===p&&p.running&&p.rec===r&&modal.open&&p.key===wakeKey());return}
  r=p.rec=new SR();r.lang=s.lang;r.continuous=false;r.interimResults=false
  r.onstart=()=>{if(valid())$('#callStatus').textContent='Speak now · '+(p.samples?ownerPrompts:callPrompts)[p.calls.length]}
  r.onresult=e=>{
   if(!valid()||accepted)return
   const final=Array.from(e.results).slice(e.resultIndex).find(v=>v.isFinal)
   if(!final)return
   const phrase=cleanCall(final[0].transcript)
   const x=p.samples?phrase.split(/ (?:what|turn|when|make) /)[0]:phrase
   if(!usableCall(x)||(/^(\S+) \1(?: \1)?$/u.test(x))||(x.match(wakePattern)?.[1]))
    return pauseCalls('Heard “'+x.slice(0,45)+'”. Try the greeting once.')
   if(p.samples){
    const sample=Speaker.describe(voiceFrames(r))
    if(!sample)return pauseCalls('Too little clear speech. Come closer and repeat the prompt.')
    p.samples.push(sample)
    closeCapture(r)
   }
   accepted=true;p.calls.push(x)
   if(p.calls.filter(v=>v===x).length===2&&!x.match(wakePattern))p.chosen.add(x)
   if(p.calls.length===10)return pauseCalls()
   p.status='Heard “'+x+'”. Wait for the next prompt.';drawPractice()
  }
  r.onerror=e=>{if(valid()&&!accepted)pauseCalls(micErrors[e.error]||'Speech error · '+e.error)}
  r.onend=()=>{
   if(!valid())return
   clearTimeout(p.watch);p.rec=null;closeCapture(r)
   if(!accepted)return pauseCalls('No clear speech detected. Click Continue to retry.')
   p.timer=setTimeout(nextCall,650)
  }
  p.watch=setTimeout(()=>{if(valid())pauseCalls('Recognition timed out. Check microphone access and continue.')},20000)
  if(p.samples)captureSpeech(r,valid,code=>pauseCalls(micErrors[code]))
  else r.start()
 }catch{pauseCalls('Could not start the microphone. Check permissions and try again.')}
}
modal.addEventListener('close',()=>{if(!modal.open)endPractice()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&practice?.running)pauseCalls('Training paused while the tab was hidden.')})
