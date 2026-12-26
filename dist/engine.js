const normalize=x=>x.toLowerCase().replace(/^(hey )?(athena|athina|vera|veera)\b/,'').replace(/\bplease\b/g,'').replace(/(\d+)\s*%/g,'$1 percent').replace(/°c?/g,' degrees ').replace(/([ap])\.?\s*m\.?\b/g,'$1m').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const spokenNumbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen']
function asDigits(q){
 return q.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?: (one|two|three|four|five|six|seven|eight|nine))?\b/g,(_,a,b)=>10*(2+['twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'].indexOf(a))+(b?spokenNumbers.indexOf(b):0)).replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\b/g,x=>spokenNumbers.indexOf(x))
}
const library=new Map(),rooms=new Set(),patterns=new Map()
for(const row of dataRows){
 let [phrase,intent,a]=row
 library.set(normalize(phrase),row)
 if(a.room)rooms.add(normalize(a.room))
}
const roomRE=new RegExp('\\b('+[...rooms].sort((a,b)=>b.length-a.length).join('|')+')\\b')
for(const row of dataRows){
 let [text,type,a]=row,q=normalize(text)
 if(!a.room||q.match(roomRE)?.[0]!==normalize(a.room))continue
 patterns.set(q.replace(roomRE,'@'),row)
}
function findRow(text){
 let q=normalize(text),r=library.get(q)
 if(r)return r
 q=asDigits(q);if(library.has(q))return library.get(q)
 let room=q.match(roomRE)?.[0],base=room&&patterns.get(q.replace(roomRE,'@'))
 if(base)return [text,base[1],{...base[2],room:room==='kids room'?"kids' room":room}]
}
function commandLibrary(){
 let opts=[...new Set(dataRows.map(x=>x[1]))].sort()
 pop('Command library','<p>10,000 phrases · 31 actions. Select a phrase to load it into the console, then send to run.</p><input id=query autofocus placeholder="Search by room, device or task" oninput="results()"><select id=types aria-label="Filter by action" onchange="results()"><option value="">All actions</option>'+opts.map(x=>'<option value="'+x+'">'+x.replace(/[._]/g,' ')+'</option>').join('')+'</select><div id=results></div>')
 results()
}
function results(offset=0){
 let words=normalize($('#query').value).split(' '),kind=$('#types').value,rows=[]
 for(let i=0;i<dataRows.length;i++){let [q,k]=dataRows[i];if((!kind||k===kind)&&words.every(w=>normalize(q).includes(w)))rows.push(i)}
 $('#results').innerHTML=line(rows.length.toLocaleString('en-US')+' matches','<div class=flex>'+(offset?btn('Prev','results('+(offset-10)+')'):'')+(offset+10<rows.length?btn('Next','results('+(offset+10)+')'):'')+'</div>')+rows.slice(offset,offset+10).map(i=>btn(esc(dataRows[i][0]),'fillRequest('+i+')','choice')).join('')
}
function fillRequest(i){go(0);let f=$('.ask input');f.value=dataRows[i][0];micUI();f.focus()}
function nextTime(str){let [,h,m,pm]=str.match(/(\d+)(?::(\d+))? (AM|PM)/),d=new Date();d.setHours(+h%12+(pm==='PM'?12:0),+(m||0),0,0);if(d<=new Date())d.setDate(d.getDate()+1);return +d}
function stateIndex(room,device){
 if(/lights/.test(device))return ({'living room':0,bedroom:1,kitchen:2,porch:13})[room]
 if(room==='living room')return ({AC:3,fan:6,'ceiling fan':6,TV:7,curtains:8,speaker:5})[device]
}
function updateDevice(room,device,values){
 let key=room+' · '+device
 s.lab[key]={...s.lab[key],...values}
 let i=stateIndex(room,device)
 if(i!=null&&'on' in values)s.devices[i]=+values.on
 if(i===3&&values.target)s.temp=values.target
}
function labView(){pop('Demo device states',empty('Changes made using the command library. Delayed actions run in an active tab.')+(Object.entries(s.lab).map(([k,v])=>{let [room,dev]=k.split(' · '),i=stateIndex(room,dev);return line(esc(k),'<small>'+esc(Object.entries(v).map(([a,b])=>a==='on'?((i==null?b:s.devices[i])?'On':'Off'):a==='until'&&b?'Off at '+date(b):a==='until'?'':a+' '+b).filter(Boolean).join(' · '))+'</small>')}).join('')||empty('No device changes yet.')))}
function chores(){pop('Chores',rows('chores')+entry('chores',15,'New chore',field('q','Task'),'this.q.value'))}
function handleRow(row){
 let [phrase,intent,a]=row,[type,action]=intent.split('.'),{room,device,item,time,task,minutes,percent,level,color,celsius,audio,routine,door,period}=a
 let done=t=>{save();render();say(t)},sim=t=>done('In the demo home, '+t+'.'),match=x=>normalize(x)===normalize(item)
 if(type==='shopping'||type==='inventory'){
 let stock=type==='inventory',list=stock?s.food.map(f=>f.name):s.list,have=list.some(match)
 if(action==='add'&&!have)s.list.push(item)
 if(action==='remove'&&have)s.list=list.filter(x=>!match(x))
 return done(action==='add'&&!have?'Certainly. I have added '+item+' to your shopping list.':action==='remove'&&have?'I have removed '+item+' from your shopping list.':(have?'I found ':'I could not find ')+item+(stock?' in your pantry records.':' on your shopping list.'))
 }
 if(type==='chores'){if(!s.chores.includes(task))s.chores.push(task);return done('Of course. Your chore list now includes “'+task+'”.')}
 if(type==='timer'){alarm(minutes+' minute timer',Date.now()+minutes*60000);return done('Certainly. Your '+minutes+' minute timer has started. Keep this tab open.')}
 if(type==='alarm'||type==='reminder'){
 if(action==='cancel'){let i=s.alarms.findIndex(x=>x.clock===time||(/^alarm|^set .*alarm/.test(x.name)&&Math.abs(nextTime(time)-x.at)<60000));if(i<0)return done('I found no alarm for '+time+'.');s.alarms.splice(i,1);return done('Your alarm for '+time+' is cancelled.')}
 let at=nextTime(time);if(/\btomorrow\b/i.test(phrase)){let d=new Date(at),tom=new Date();tom.setDate(tom.getDate()+1);d.setFullYear(tom.getFullYear(),tom.getMonth(),tom.getDate());at=d.getTime()}s.alarms.push({name:task||'Alarm at '+time,at,clock:task?null:time});return done('Certainly. '+(task?'I shall remind you to '+task:'Your alarm is set')+' at '+time+(new Date(at).toDateString()===new Date().toDateString()?' today':' tomorrow')+'. Keep this tab open.')
 }
 if(live){
 let domain=({ac:'climate',light:'light',lock:'lock',sensor:'sensor',media:'media_player',vacuum:'vacuum',cover:'cover',routine:'scene',fan:'fan',energy:'sensor'})[type]
 let terms=normalize(door||routine||room||device||'').split(' ')
 let hits=x=>(!domain||x.entity_id.startsWith(domain+'.'))&&terms.every(w=>normalize(entityName(x)).split(' ').includes(w))
 if(live.some(hits)){hubView(0,hits);return say('Please review the matching hub devices and choose a supported control. No live action has been sent.')}
 return say('I could not match that request to a connected device. Nothing was changed.')
 }
 let set=(dev,vals)=>updateDevice(room,dev,vals)
 switch(type){
 case 'light':{let dev=device||'lights',on=action!=='off'&&percent!==0;set(dev,{on,...(color?{color}:{}),...(percent!=null?{brightness:percent+'%'}:{})});return sim('the '+room+' '+dev+' are '+(color|| (percent!=null?'at '+percent+'% brightness':action)))}
 case 'ac':set('AC',{on:true,target:celsius});return sim('the '+room+' AC is set to '+celsius+' degrees')
 case 'fan':set('fan',{on:true,speed:level});return sim('the '+room+' fan is at speed '+level)
 case 'cover':{let pos=percent??(action==='open'?100:0);set(device,{on:pos>0,position:pos+'%'});return sim('the '+room+' '+device+' are '+pos+'% open')}
 case 'appliance':{
 let key=room+' · '+device,i=stateIndex(room,device),on=i!=null?s.devices[i]:s.lab[key]?.on
 if(action==='off_after'){set(device,{until:Date.now()+minutes*60000});return sim('the '+room+' '+device+' will switch off in '+minutes+' minutes if this tab is active')}
 if(action!=='status'){on=action==='on';set(device,{on,until:0})}
 return sim('the '+room+' '+device+' is '+(on?'on':'off'))}
 case 'media':set('speaker',audio?{on:true,track:audio}:{volume:percent+'%'});return sim(audio?audio+' is playing in the '+room:'volume is set to '+percent+'% in the '+room)
 case 'vacuum':set('vacuum',{on:true,until:Date.now()+600000});return sim('a ten minute cleaning cycle has started in the '+room)
 case 'sensor':return sim('the '+room+' '+action.replace('_',' ')+' is '+({temperature:'26 degrees Celsius',humidity:'58 percent',air_quality:'good, AQI 32'})[action])
 case 'energy':{let days=({'this week':new Date().getDay()||7,'last week':7,'this month':new Date().getDate(),'last month':new Date(new Date().getFullYear(),new Date().getMonth(),0).getDate()})[period]||1;return sim('estimated '+device+' use for '+period+' is '+(days*({'induction stove':.9,fridge:1.2,'water pump':.25,'bedroom AC':3.6,geyser:.8,'living room TV':.3,'kitchen exhaust fan':.05,dishwasher:.65,'air purifier':.25,'washing machine':.4})[device]).toFixed(2)+' kilowatt hours')}
 case 'lock':return sim('the '+door+' is '+(door==='front door'&&!s.devices[4]?'unlocked':'locked'))
 case 'routine':{
 let rest=/bedtime|nap|energy saving/.test(routine),active=/party|music|gaming|workout|yoga|meditation|relaxation|movie night/.test(routine)
 Object.assign(s.devices,{0:+!rest,5:+active,7:+/movie night|gaming/.test(routine),8:+!rest})
 if(rest){s.devices[1]=s.devices[2]=s.devices[13]=0;s.devices[4]=1}
 if(routine==='energy saving')s.devices[3]=s.devices[6]=0
 if(/breakfast|dinner|good morning/.test(routine))s.devices[2]=1
 s.scene=routine;return sim('your '+routine+' routine is active')}
 }
}
function initEngine(){
 s.lab??={};s.chores??=[]
 setInterval(()=>{if(live)return;for(let [k,v] of Object.entries(s.lab))if(v.until&&v.until<=Date.now()){updateDevice(...k.split(' · '),{on:false,until:0});log('Demo · '+k+' switched off');if(!$('.ask input')?.value)render()}},1000)
}
