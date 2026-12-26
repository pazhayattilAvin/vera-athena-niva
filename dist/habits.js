// Online, per-profile observations. Persist structured requests, not the full conversation.
const HDAY=86400000, hMinute=t=>new Date(t).getHours()*60+new Date(t).getMinutes()
const hDate=t=>new Date(t).toLocaleDateString('sv-SE'),hWeek=t=>[0,6].includes(new Date(t).getDay())
const hDist=(a,b)=>((a-b+2160)%1440)-720
const hTime=m=>new Date(2026,0,1,0,Math.round(m)).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})
const hZone=()=>live?'hub:'+hub:'demo'
const hKey=()=> 'vera-habits-1:'+encodeURIComponent(s.name)
let turnNumber=0,historyData,habitOwner,unresolved=null,offer=null,habitList=[],habitReplay=false
function hLoad(){
 if(habitOwner!==hKey()){
 habitOwner=hKey();historyData=JSON.parse(localStorage.getItem(habitOwner)||'null')||{events:[],paused:false,skips:[]}
 unresolved=offer=null;habitList=[]
 }
 return historyData
}
function hSave(){localStorage.setItem(habitOwner,JSON.stringify(historyData))}
function hPrune(now){
 let d=hLoad(),before=d.events.length+d.skips.length
 d.events=d.events.filter(x=>x.t>=now-28*HDAY).slice(-900)
 d.skips=d.skips.filter(x=>x.t>=now-14*HDAY)
 if(before!==d.events.length+d.skips.length)hSave()
}
function hAction(k,a={}){
 let args=Object.fromEntries(Object.entries(a).filter(([,v])=>v!=null).sort(([x],[y])=>x.localeCompare(y)))
 return {k,a:args,id:JSON.stringify([k,args])}
}
function hTitle(x){
 let a=x.a,room=a.room?a.room+' ':'',dev=a.device||'lights'
 return ({
 'coffee.on':'Make coffee','coffee.off':'Turn off coffee maker','scene':a.scene,
 'light.on':'Turn on '+room+dev,'light.off':'Turn off '+room+dev,
 'light.brightness':room+'lights at '+a.percent+'%','light.color':room+'lights in '+a.color,
 'ac.temperature':room+'AC at '+a.celsius+'°C','fan.speed':room+'fan at speed '+a.level,
 'media.play':'Play '+a.audio+' in the '+room,'media.volume':room+'volume at '+a.percent+'%',
 'cover.position':room+dev+' at '+a.percent+'%','cover.open':'Open '+room+dev,'cover.close':'Close '+room+dev,
 'appliance.on':'Turn on '+room+dev,'appliance.off':'Turn off '+room+dev,'routine.run':a.routine+' routine',
 'vacuum.clean':'Vacuum the '+room,'timer.start':a.minutes+' minute timer','home.status':'Check home status',
 'sensor.temperature':room+'temperature','sensor.humidity':room+'humidity','sensor.air_quality':room+'air quality',
 'hub':a.name+' · '+String(a.op).replaceAll('_',' ')+(a.temp?' '+a.temp+'°':'')
 })[x.k]?.trim()||x.k
}
function hControl(j,on){
 let mode=on?'on':'off'
 if(j===12)return hAction('coffee.'+mode)
 if([0,1,2,13].includes(j))return hAction('light.'+mode,{room:devices[j].replace(' lights','').toLowerCase(),device:'lights'})
 if([3,6,7].includes(j))return hAction('appliance.'+mode,{room:'living room',device:({3:'AC',6:'fan',7:'TV'})[j]})
 if(j===8)return hAction(on?'cover.open':'cover.close',{room:'living room',device:'curtains'})
}
function hObserve(x,automatic=false,owner=hKey(),zone=hZone()){
 let d=hLoad()
 if(!x||automatic||habitReplay||d.paused||owner!==habitOwner||zone!==hZone())return
 let t=Date.now();hPrune(t)
 let pending=unresolved;unresolved=null
 let alias=pending&&pending.turn+1===turnNumber&&pending.zone===zone&&t-pending.t<75000?pending.key:null
 let last=d.events.at(-1)
 if(!alias&&last?.x.id===x.id&&last.zone===zone&&t-last.t<90000)return
 d.events.push({t,x,zone,alias})
 d.events=d.events.slice(-900);hSave();hRefresh()
}
function hRecordRow(row,scheduled){
 if(!row)return
 let [,k,a]=row
 if(!/^(light\.(on|off|brightness|color)|cover\.(open|close|position)|appliance\.(on|off)|media\.(play|volume)|sensor\.(humidity|temperature|air_quality)|routine\.run|ac\.temperature|fan\.speed|vacuum\.clean|timer\.start)$/.test(k))return
 if(live&&k!=='timer.start')return
 hObserve(hAction(k,a),scheduled)
}
function hAnalyze(now=Date.now()){
 hPrune(now)
 let d=hLoad(),rows=d.events.filter(v=>v.zone===hZone()&&v.t<=now)
 let groups=new Map(),pairs=new Map(),aliases=new Map(),prev
 function add(map,key,e){if(!map.has(key))map.set(key,[]);map.get(key).push(e)}
 for(let e of rows){
 add(groups,e.x.id,e)
 if(e.alias)add(aliases,e.alias,e)
 if(prev&&prev.x.id!==e.x.id&&e.t-prev.t<=15*60000)add(pairs,prev.x.id,e)
 prev=e
 }
 let days=events=>new Set(events.map(e=>hDate(e.t))).size
 function weight(e){return Math.pow(.5,(now-e.t)/(7*HDAY))*(hWeek(e.t)===hWeek(now)?1.5:1)}
 function distinct(events){return [...new Map(events.map(e=>[hDate(e.t),e])).values()]}
 function score(events){return distinct(events).reduce((a,e)=>a+weight(e),0)}
 function winner(events,n=3){
 let m=new Map()
 for(let e of distinct(events))add(m,e.x.id,e)
 let best=[...m.values()].sort((a,b)=>score(b)-score(a))[0]
 if(!best||best.length<n||score(best)<.68*score(events)||now-best.at(-1).t>8*HDAY)return
 return {x:best.at(-1).x,count:best.length}
 }
 let profiles=[],suggestions=[]
 for(let entries of groups.values()){
 let x=entries.at(-1).x,count=days(entries),best=null
 for(let center of entries){
 let base=hMinute(center.t)
 let hits=distinct(entries.filter(e=>Math.abs(hDist(hMinute(e.t),base))<=45))
 if(hits.length<3||now-hits.at(-1).t>8*HDAY)continue
 let strength=score(hits),minute=(base+hits.reduce((v,e)=>v+weight(e)*hDist(hMinute(e.t),base),0)/strength+1440)%1440
 if(!best||best.strength<strength)best={strength,minute,count:hits.length}
 }
 let profile={x,count,best,last:entries.at(-1).t}
 profiles.push(profile)
 if(best&&Math.abs(hDist(hMinute(now),best.minute))<=35&&now-profile.last>90*60000){
 let weekend=entries.filter(e=>Math.abs(hDist(hMinute(e.t),best.minute))<=45)
 if(weekend.some(e=>hWeek(e.t)===hWeek(now)))suggestions.push({x,why:'Around '+hTime(best.minute)+' on '+best.count+' days',strength:best.strength/(1+Math.abs(hDist(hMinute(now),best.minute))/15)})
 }
 }
 let targets=prev?(pairs.get(prev.x.id)||[]):[]
 let opportunities=prev?days((groups.get(prev.x.id)||[]).filter(e=>now-e.t>15*60000)):0
 let after=prev&&now-prev.t<=15*60000&&days(targets)>=opportunities*.50?winner(targets):null
 if(after)suggestions.unshift({x:after.x,why:'After “'+hTitle(prev.x)+'” on '+after.count+' days',strength:100})
 suggestions=suggestions.filter(({x})=>{
 let skips=d.skips.filter(a=>a.id===x.id&&a.zone===hZone())
 return !skips.some(a=>hDate(a.t)===hDate(now))&&skips.filter(a=>!a.accepted).length<3&&!rows.some(e=>e.x.id===x.id&&now-e.t<90*60000)
 }).sort((a,b)=>b.strength-a.strength)
 let meanings=[]
 for(let [key,events] of aliases){let got=winner(events,2);if(got)meanings.push({key,...got})}
 return {profiles:profiles.sort((a,b)=>b.last-a.last),meanings,suggestion:d.paused||d.skips.some(a=>!a.accepted&&a.zone===hZone()&&now-a.t<600000)?null:suggestions[0],usual:kind=>winner(rows.filter(e=>kind.includes(e.x.k))),days:days(rows)}
}
function hMiss(q){
 let d=hLoad(),k=phraseKey(q)
 if(!d.paused&&k.split(' ').length<=6&&k.length>=3&&k.length<=65&&!/\d|@|\b(password|address|pin|secret|name|call|message|email|schedule|meeting|medicine|payment|bank|money|health|budget|never|not|dont|cancel|stop|no|how|when|who|what|where|why)\b/.test(k))unresolved={turn:turnNumber,t:Date.now(),key:k,zone:hZone()}
}
function hExecute(x,reinforce=false){
 habitReplay=true;unresolved=null
 try{
 if(x.k==='hub'){
 let idx=live?.findIndex(r=>r.entity_id===x.a.entity)
 if(idx==null||idx<0)return say('That device is no longer connected.')
 shownStates=live;return act(idx,x.a.op,!reinforce,x.a.temp)
 }
 if(reinforce&&!x.k.startsWith('coffee.')){habitReplay=false;hObserve(x);habitReplay=true}
 if(x.k==='scene'||x.k==='home.status')return askVera(x.a.scene||'home status',true)
 if(x.k.startsWith('coffee.')){habitReplay=false;return coffeeAction(x.k,!reinforce)}
 return handleRow([hTitle(x),x.k,x.a])
 }finally{habitReplay=false}
}
function hRespond(q){
 let d=hLoad(),key=phraseKey(q)
 if(/^(my habits|show (me )?(my )?habits|what have you learned( about me)?|habit settings)$/.test(key)){habitPanel();return true}
 if(/^(pause|stop|resume|start) (habit learning|learning my habits|learning)$/.test(key)){hPause(!/^(resume|start)/.test(key));say(d.paused?'Habit learning is paused.':'Habit learning is back on.');return true}
 if(d.paused)return false
 if(offer&&offer.user===hKey()&&offer.zone===hZone()&&offer.expires>Date.now()&&/^(yes|yes please|no|skip|go ahead|do it)$/.test(key)){hRun(!/^(no|skip)$/.test(key));return true}
 if(offer){offer=null;hRefresh()}
 let requested=key.match(/^(?:set |play |use |run |do |start )?(?:my |the )?usual(?: (?:settings? for )?(.*))?$/)
 if(requested){
 let kind=requested[1]||'',groups={temperature:['ac.temperature'],ac:['ac.temperature'],'ac temperature':['ac.temperature'],music:['media.play'],volume:['media.volume'],'fan speed':['fan.speed'],brightness:['light.brightness'],timer:['timer.start'],routine:['routine.run','scene']}
 let a=hAnalyze(),x=kind?a.usual(groups[kind]||[])?.x:a.suggestion?.x
 if(!x)say('I haven’t seen a consistent pattern for that yet. Keep using your regular commands.')
 else hExecute(x,true)
 return true
 }
 if(/^(suggest a routine|what do i usually do now|what do i usually do)$/.test(key)){
 let item=hAnalyze().suggestion
 say(item?'You usually request '+hTitle(item.x)+' around now. Say “do the usual” to use it.':'I don’t see a reliable pattern for this time yet.')
 return true
 }
 if(!d.events.some(e=>e.alias===key))return false
 let match=hAnalyze().meanings.find(x=>x.key===key)
 if(!match)return false
 // Repeated rephrasings are predictions, not manually confirmed shortcuts.
 if(!live&&/^(light\.|media\.|sensor\.|fan\.speed|ac\.temperature|home\.status)/.test(match.x.k))hExecute(match.x)
 else{
 offer={...match,zone:hZone(),user:hKey(),expires:Date.now()+30000}
 say('Do you mean “'+hTitle(match.x)+'”? Say “yes” or tap Run.')
 hRefresh()
 }
 return true
}
function hPause(paused){
 let d=hLoad();d.paused=paused;unresolved=offer=null;hSave();hRefresh()
}
function habitPanel(){
 let d=hLoad(),a=hAnalyze()
 habitList=a.profiles
 pop('Habit learning',line('<b>'+esc(s.name)+'</b> · '+(d.paused?'Paused':'Learning automatically'),btn(d.paused?'Resume':'Pause','toggleHabitLearning()'))+
 empty('Vera uses the last 28 days of activity on this browser. Repeated home actions, timers and short rephrased commands count. Scheduled runs and personal logs are excluded.')+
 '<h3>Learned phrases</h3>'+(a.meanings.map((m,i)=>line(esc(m.key)+'<br><small>'+esc(hTitle(m.x))+'</small>',btn('Forget','hForgetPhrase('+i+')','link'))).join('')||empty('If a phrase is unfamiliar, rephrase it right away. Matching corrections on two separate days help Vera learn.'))+
 '<h3>Recent patterns</h3>'+empty('Try “Athena, set my usual temperature” or “Athena, what do I usually do now?”')+(habitList.map(({x,count,best},i)=>line(esc(hTitle(x))+'<br><small>'+count+(count===1?' day':' days')+(best?' · Usually '+hTime(best.minute):'')+'</small>',btn('Forget','hForget('+i+')','link'))).join('')||empty('Use Vera as usual. Suggestions start after three separate days with a similar pattern.'))+
 empty('This view covers '+(live?'your connected home':'the demo home')+'. Clearing habits removes all habit data for this profile, including other connections. Manually taught phrases stay saved.')+btn('Clear habit history','resetHabits()'))
}
function toggleHabitLearning(){hPause(!hLoad().paused);habitPanel()}
function hForgetPhrase(i){let m=hAnalyze().meanings[i];if(!m)return;for(let e of hLoad().events)if(e.zone===hZone()&&e.alias===m.key)e.alias=null;offer=null;hSave();hRefresh();habitPanel()}
function hForget(i){let id=habitList[i].x.id,d=hLoad();d.events=d.events.filter(e=>e.zone!==hZone()||e.x.id!==id);offer=null;hSave();hRefresh();habitPanel()}
function resetHabits(){if(!confirm('Clear all automatically learned habits for '+s.name+'?'))return;let d=hLoad();d.events=[];d.skips=[];unresolved=offer=null;hSave();hRefresh();habitPanel()}
function hBox(){
 let d=hLoad(),a=hAnalyze(),hint=offer&&offer.expires>Date.now()&&offer.user===hKey()&&offer.zone===hZone()?offer:a.suggestion
 if(d.paused)hint=null
 let line1=d.paused?'Learning paused':hint?hTitle(hint.x):'Learning your habits'
 let line2=d.paused?'Resume whenever you like.':hint?hint.why||'Based on how you rephrased “'+hint.key+'”':a.days? a.days+' active '+(a.days===1?'day':'days')+' · '+a.profiles.length+' distinct '+(a.profiles.length===1?'action':'actions'):'Time-based suggestions start after three similar days.'
 return '<div class="habitBar '+(hint?'suggested':'')+'"><button onclick="habitPanel()">'+ic('Activity')+'<span><b>'+esc(line1)+'</b><small>'+esc(line2)+'</small></span></button><div class=flex>'+(hint?btn('Run','hRun(true)','primary')+btn('Skip','hRun(false)','link'):btn('Habits','habitPanel()','link'))+'</div></div>'
}
function hRun(run){
 let d=hLoad(),o=offer&&offer.expires>Date.now()&&offer.user===hKey()&&offer.zone===hZone()?offer:hAnalyze().suggestion
 offer=null
 if(!o||d.paused){hRefresh();return}
 d.skips.push({id:o.x.id,t:Date.now(),zone:hZone(),accepted:run});hSave()
 if(run)hExecute(o.x,true)
 hRefresh()
}
function hRefresh(){for(let el of document.querySelectorAll('.habitSlot')){let html=hBox();if(el.dataset.habit!==html){el.dataset.habit=html;el.innerHTML=html}}}
function initHabits(){hLoad();setInterval(hRefresh,30000);window.addEventListener('storage',e=>{if(e.key===hKey()){habitOwner=null;hRefresh()}})}
