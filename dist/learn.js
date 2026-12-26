// A personal, incremental example index. Only confirmed labels influence later requests.
const coffeeExamples=[
 ['make coffee','coffee.on',{}],['turn the coffee maker off','coffee.off',{}],['is the coffee maker on','coffee.status',{}]
]
const coffeeLabels=['Turn on coffee maker','Turn off coffee maker','Check coffee maker']
const phraseKey=t=>normalize(t).replace(/^(?:(?:can|could|would|will) you |kindly |go ahead and )+/,'').replace(/ (?:for me|right now|thanks|thank you)$/,'').trim()
let recentPhrase='',teachOptions=[],pendingTeach=null
function lessons(){return (s.lessons||[]).filter(a=>a.user===s.name)}
function saveLesson(phrase,target){
 const key=phraseKey(phrase)
 if(!key||key.length>160||!target||/\b(dont|do not|never|not|cancel|except|unless|without|instead of)\b/.test(key))return false
 s.lessons=(s.lessons||[]).filter(a=>a.user!==s.name||a.key!==key)
 s.lessons.push({user:s.name,key,target})
 save();return true
}
function similarLesson(q){
 const words=t=>new Set(t.split(' ').filter(x=>!['a','the','some','my','me','now','for','just','to','of','i'].includes(x)))
 let w=words(q),best=null,high=.70
 for(let x of lessons()){
 let v=words(x.key),n=[...v].filter(t=>w.has(t)).length
 let similarity=2*n/(v.size+w.size)
 if(n>=2&&similarity>high){best=x;high=similarity}
 }
 return best
}
function lessonLabel(target){let j=coffeeExamples.findIndex(x=>x[1]===target[1]);return j>=0?coffeeLabels[j]:target[0]}
function openTeacher(){
 let input=$('.ask input')?.value.trim()
 if(input)return teachForm(input)
 teacher()
}
function teacher(){
 pop('Teach Vera',empty('Give me a phrase and choose the action it means. I’ll remember your examples for '+esc(s.name)+' in this browser.')+(recentPhrase?line('Last phrase<br><small>'+esc(recentPhrase)+'</small>',btn('Teach this','teachForm(recentPhrase)','link')):'')+btn('Teach a phrase','teachForm()','primary')+' '+btn('Coffee maker','coffeeSetup()')+'<div class=stack>'+lessons().map((a,i)=>line('<b>'+esc(a.key)+'</b><br><small>'+esc(lessonLabel(a.target))+'</small>','<div class=flex>'+btn('Edit','editLesson('+i+')','link')+btn('Forget','forgetLesson('+i+')','link')+'</div>')).join('')+'</div>'+empty('Try “Athena, when I say morning fuel, make coffee.” Teaching saves an example without running it.'))
}
function forgetLesson(i){let item=lessons()[i];s.lessons=s.lessons.filter(a=>a!==item);save();teacher()}
function editLesson(i){let a=lessons()[i];teachForm(a.key,a.target);$('#phraseLearn').readOnly=true}
function teachForm(phrase='',target=null){
 pendingTeach=target
 pop('Teach a phrase','<form onsubmit="event.preventDefault();commitLesson()"><label>When I say<input required maxlength=160 id=phraseLearn placeholder="Morning fuel" value="'+esc(phrase)+'"></label><label>Find an action<input id=actionSearch placeholder="Try kitchen lights or coffee" oninput="actionChoices()"></label><label>Vera should<select id=actionLearn required></select></label><p id=teachNote>Saving a phrase won’t run the action.</p><button class=primary>Save phrase</button></form>')
 actionChoices()
}
function actionChoices(){
 let q=normalize($('#actionSearch').value),words=q.split(' '),all=[...coffeeExamples,...dataRows]
 let list=q?all.filter(r=>{let t=normalize(r[0]+' '+lessonLabel(r));return words.every(w=>t.includes(w))}).slice(0,100):[...coffeeExamples,...['light.on','light.off','appliance.on','appliance.off','media.play','vacuum.clean','routine.run'].map(k=>dataRows.find(x=>x[1]===k))]
 teachOptions=!q&&pendingTeach?[pendingTeach,...list.filter(r=>r[0]!==pendingTeach[0])]:list
 $('#actionLearn').innerHTML=(!q&&pendingTeach?'':'<option value="">Choose an action</option>')+teachOptions.map((r,i)=>'<option value="'+i+'">'+esc(lessonLabel(r))+'</option>').join('')
 $('#teachNote').textContent=!list.length?'No matches. Try a device or a room.':'Choose an action from the command library. Saving won’t run it.'
}
function commitLesson(){
 let phrase=$('#phraseLearn').value,choice=$('#actionLearn').value,target=teachOptions[choice]
 if(!saveLesson(phrase,target)){$('#teachNote').textContent='Please use a short, positive phrase and select an action.';return}
 modal.close();recentPhrase='';say('Got it. When you say “'+phraseKey(phrase)+'”, I’ll understand “'+lessonLabel(target)+'”.');if(page!==0)teacher()
}
function teachRequest(q){
 let k=phraseKey(q)
 if(['teach athena','teach vera','teach a phrase','learned commands','show learned commands','my phrases'].includes(k)){teacher();return true}
 let m=q.match(/^(?:remember (?:that )?|learn (?:that )?)?when i say (.+?)(?:,\s*| (?:then |you should |i mean |it means )| (?=(?:make|brew|turn|switch|start|play|stop|open|close|set)\b))(.+)$/i)||q.match(/^(?:learn |remember )?(.+?) means (.+)$/)
 if(m){
 let t=m[2].replace(/^(?:you should |i mean |then )/,'')
 let target=coffeeExamples.find(r=>phraseKey(r[0])===phraseKey(t))||findRow(t)
 if(!target){let a=coffeeIntent(t);target=coffeeExamples.find(r=>r[1]===a)}
 if(!target){let row=understand(t)?.row;if(row){row[0]=t;target=row}}
 teachForm(m[1],target);say('Check the phrase and action, then tap Save phrase.');return true
 }
 let lesson=lessons().find(x=>x.key===k)
 if(lesson){runExample(lesson.target);return true}
 return false
}
function runExample(row){if(typeof hRecordRow==='function')hRecordRow(row,false);return row[1].startsWith('coffee.')?coffeeAction(row[1]):handleRow(row)}
function coffeeIntent(q){
 let t=phraseKey(q).replace(/\bcoffeemaker\b/g,'coffee maker')
 if(!/\b(coffee|espresso|brewing)\b/.test(t))return null
 if(/\b(dont|not|never|no|without|avoid|cancel|instead|except|unless|shouldnt|stop making)\b/.test(t))return 'skip'
 if(/\b(remind|reminder|alarm|timer|calendar|schedule|meeting|buy|order|shopping|grocery|groceries|pantry|stock|inventory|list|beans|supply|left|need more|pick up|out of|do we have|any coffee|have we got)\b/.test(t))return null
 if(/\b(how to|how do|how can|how would|recipe|why|explain|teach|should|instructions|steps|learn|about|if|later|tomorrow|minutes?|hours?|tonight|yesterday|and|or|before|after|at|instead|milk|sugar)\b/.test(t))return 'clarify'
 if(/^(is|are|was|did|check|has|does|what|whats|tell me)\b|\bstatus\b/.test(t))return 'coffee.status'
 if(/\b(off|stop|shut down|power down|disable)\b/.test(t))return 'coffee.off'
 if(/^(?:the )?(?:coffee maker|coffee machine|espresso machine) on$/.test(t))return 'coffee.on'
 let top=predictIntent(t)[0]
 if(/^(make|brew|prepare|get|put|start|turn|switch|power|activate|run|fire up|i want|id like|i would like)\b/.test(t)&&!(/\b(fan|tv|lights?|table|cake|tea|ice cream|shop|clean|wash)\b/.test(t))&&((top.label==='coffee.on'&&top.p>.45)||/\b(coffee maker|coffee machine|espresso machine)\b/.test(t)))return 'coffee.on'
 return 'clarify'
}
function coffeeRequest(q,scheduled){
 let result=coffeeIntent(q)
 if(!result){
 let t=phraseKey(q)
 if(/\bcoffee\b/.test(t)&&!/(remind|alarm|timer|meeting|schedule)/.test(t)){
 if(/\b(buy|pick up|order|need more)\b/.test(t)&&!/(how|where|not|dont|remove|did|can i|should|why|do i|do we)/.test(t)){handleRow([t,'shopping.add',{item:'coffee'}]);return true}
 if(/\b(pantry|stock|inventory|left|have we got|do we have|out of|any coffee)\b/.test(t)&&!/list/.test(t)){handleRow([t,'inventory.check',{item:'coffee'}]);return true}
 }
 return false
 }
 if(result==='skip'){say('I’ve left the coffee maker as it was.');return true}
 if(result==='clarify'){
 if(/\b(how|recipe|why|steps|instructions|explain)\b/.test(q)){say('If you’d like to brew coffee, check the instructions for your machine. I’ve left it unchanged.');return true}
 say('Please say “make coffee” to start the coffee maker. I haven’t changed anything.')
 if(!scheduled&&typeof hMiss==='function')hMiss(q)
 return true
 }
 if(scheduled&&live){say('A live coffee request needs your confirmation.');return true}
 coffeeAction(result,scheduled);return true
}
function coffeeSetup(){
 if(!live)return pop('Coffee maker',empty('Demo switch · '+(s.devices[12]?'On':'Off'))+empty('Connect Home Assistant and choose a switch for your coffee maker. Only use equipment designed for remote operation. Powering on may not begin brewing.')+btn('Connect Home Assistant','connect()','primary'))
 let options=live.filter(x=>/^switch\./.test(x.entity_id))
 pop('Coffee maker',empty('Choose the Home Assistant switch for a machine designed for remote operation. Each live change requires confirmation.')+'<form onsubmit="event.preventDefault();s.coffeeLink={host:hub,id:this.machine.value};save();modal.close();say(\'Coffee maker setting saved.\')"><label>Device<select name=machine><option value="">No device linked</option>'+options.map(a=>'<option value="'+esc(a.entity_id)+'" '+(s.coffeeLink?.host===hub&&s.coffeeLink.id===a.entity_id?'selected':'')+'>'+esc(entityName(a)+' · '+a.entity_id)+'</option>').join('')+'</select></label><button class=primary>Save device</button></form>')
}
async function coffeeAction(intent,automatic=false){
 let track=typeof hObserve==='function',owner=track?hKey():null,zone=track?hZone():null
 let record=()=>{if(track&&intent!=='coffee.status')hObserve(hAction(intent),automatic,owner,zone)}
 let status=intent==='coffee.status',on=intent==='coffee.on',word=on?'on':'off'
 if(!live){
 record();if(!status&&s.devices[12]!==+on)change(12,on)
 say(status?'The demo coffee maker is '+(s.devices[12]?'on':'off')+'.':on?'Coffee time, '+s.name+'! The demo coffee maker is on.':'The demo coffee maker is off.')
 return
 }
 let id=s.coffeeLink?.host===hub?s.coffeeLink.id:null,appliance=live.find(a=>a.entity_id===id&&/^switch\./.test(a.entity_id))
 if(!appliance){coffeeSetup();say('Please link the coffee maker switch first. Nothing has been turned on.');return}
 if(status){try{let current=await api('states/'+encodeURIComponent(id));say('Your coffee maker switch reports '+current.state+'.')}catch{say('I couldn’t verify the coffee maker’s state.')}return}
 if(!confirm('Turn '+word+' the live coffee maker?\n'+entityName(appliance)+' · '+id+(on?'\nCheck the machine is ready for remote use.':''))){say('Cancelled. I sent no command.');return}
 try{
 await api('services/switch/turn_'+word,{entity_id:id})
 let current=await api('states/'+encodeURIComponent(id))
 if(live)live=live.map(x=>x.entity_id===id?current:x)
 if(current.state===word)record()
 log('Hub · '+id+' · '+current.state)
 say(current.state===word?'The coffee maker switch is '+word+'.':'The switch reports '+current.state+'. Please check the machine.')
 }catch{say('I couldn’t verify the switch. Please check the machine before trying again.')}
}
// Rank local examples by inverse document frequency. Uncertain matches are drafts only.
let frequencies=null
function candidateFor(phrase){
 if(!frequencies){
 frequencies=new Map()
 for(let [text] of dataRows)for(let w of new Set(normalize(text).split(' ')))frequencies.set(w,(frequencies.get(w)||0)+1)
 }
 const tokens=t=>new Set(phraseKey(t).split(' ').filter(w=>w&&!/^(a|the|my|in|on|to|of|i|an|me|for|it|some|you|please|want|is|can)$/.test(w)))
 let q=tokens(phrase),result=null,high=.46
 if(q.size<2)return null
 let weight=w=>Math.log(1+dataRows.length/(frequencies.get(w)||1))
 let total=set=>[...set].reduce((n,w)=>n+weight(w),0)
 let norm=total(q)
 let guesses=predictIntent(phraseKey(phrase)).slice(0,3).map(r=>r.label)
 for(let row of [...coffeeExamples,...dataRows]){
 if(!guesses.includes(row[1]))continue
 let words=tokens(row[0]),same=[...words].filter(w=>q.has(w))
 if(same.length<2)continue
 let score=2*total(same)/(norm+total(words))
 if(score>high){high=score;result=row}
 }
 return result
}
