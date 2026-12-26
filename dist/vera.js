const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const paths={
Assistant:'M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4',Home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',Routines:'M13 2 4 14h7l-1 8 10-13h-8Z',Activity:'M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-1v6l4 2',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2m-7 9v3',sound:'M3 9h4l5-4v14l-5-4H3Zm13 0q3 3 0 6m3-9q6 6 0 12',silent:'M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5',settings:'M10 2h4l.8 2.5 2 .9 2.6-.8 2 3.5-1.9 2v3.8l1.9 2-2 3.5-2.6-.8-2 .9L14 22h-4l-.8-2.5-2-.9-2.6.8-2-3.5 1.9-2v-3.8l-1.9-2 2-3.5 2.6.8 2-.9Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',bulb:'M9 18c0-5-4-4-4-9a7 7 0 0 1 14 0c0 5-4 4-4 9Zm1 3h4',temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 9v8',shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6',music:'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',leaf:'M5 19Q-2 5 21 3q0 22-16 16Zm-2 3 12-12',heart:'M12 21 3 12C-2 4 8 0 12 7 16 0 26 4 21 12Z',bag:'M4 7h16l1 14H3Zm5 2V5a3 3 0 0 1 6 0v4',close:'M6 6l12 12M6 18 18 6',cash:'M3 5h18v15H3Zm18 5h-7v5h7',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l5 3',send:'M5 12 12 5l7 7m-7-7v15'}
Object.assign(paths,{drop:'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z',air:'M3 8h11a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3',book:'M4 4h16v16H4Zm4 0v16m4-11h5m-5 4h5'})
const ic=n=>'<svg aria-hidden=true viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width="1.75" stroke-linecap=round stroke-linejoin=round><path d="'+paths[n]+'"/></svg>',tabs=['Assistant','Home','Routines','Activity','Schedule']
let s=JSON.parse(localStorage.getItem('vera1')||'null')||{name:'Avin',lang:'en-IN',temp:24,devices:[1,1,0,1,1,0,0,0,1,0,0,0,0,0],log:[],alarms:[],food:[],list:[],ledger:[],health:[],budget:10000,plans:[],rate:.93,users:['Avin'],memory:[],price:7},page=0,reply='',listening=false,talking=false,live=null,token='',hub='',timer,awake=false,rec,voices=[],model=null
const devices=['Living room lights','Bedroom lights','Kitchen lights','Air conditioner','Front door lock','Music','Fan','Television','Curtains','Window','Water pump','Sprinklers','Coffee maker','Porch lights'],colors=['#ffd499','#a5d5ff','#a1e2c0','#c4acff','#f9b592','#fd9aaa','#b8bfff','#abe4ab'],modules=['Lighting','Climate','Security','Entertainment','Appliances','Safety','Energy','Garden & water','Kitchen','Wellness','Finance','Reminders','Intelligence','Connected home'],icons=['bulb','temp','shield','music','Home','shield','Routines','leaf','bag','heart','cash','clock','Assistant','settings'],groups=[[0,1,2,13],[3,6,8,9],[4],[5,7],[12],[],[],[10,11]]
function save(){localStorage.setItem('vera1',JSON.stringify({...s,events:undefined}))}
function log(x){s.log.unshift([Date.now(),x]);s.log.length=Math.min(150,s.log.length);save()}
function toast(x){$('#toast').textContent=x;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',4800)}
function pop(title,html){let alertBox=$('#meetingAlert');if(alertBox)document.body.append(alertBox);modal.innerHTML='<div class=row><h2>'+title+'</h2><button class=round aria-label="Close" onclick="modal.close()">'+ic('close')+'</button></div>'+html;if(!modal.open)modal.showModal();if(alertBox&&!alertBox.hidden)modal.append(alertBox)}
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
const btn=(x,f,k='pill')=>'<button class="'+k+'" onclick="'+f+'">'+x+'</button>',pill=(i,t)=>btn(ic(i)+t,"askVera('"+t+"')",'chip'),line=(x,y='')=>'<div class="line row"><div>'+x+'</div>'+y+'</div>',empty=x=>'<p>'+x+'</p>',sw=v=>'<span class="switch '+(v?'on':'')+'"></span>',date=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}),title=()=>'<div class=title><h2>Home overview</h2><span class=tag>'+(live?'Hub connected':'Demo home')+'</span></div>'
function mute(){s.muted=!s.muted;if(s.muted){stopVoice();resume()}save();topbar();voiceStatus()}
function topbar(){$('#sound').innerHTML=ic(s.muted?'silent':'sound');$('#settings').innerHTML=ic('settings');$('#profile').textContent=s.name[0].toUpperCase();$('nav').innerHTML=[0,4,1,2,3].map(i=>btn(ic(tabs[i])+tabs[i],'go('+i+')',page==i?'active':'')).join('')}
function go(p){if(p!==0){stopListening();if(chatMode){resetChat();reply=''}}page=p;modal.close();render();scrollTo(0,0)}
function render(){
 topbar()
 let d=s.devices,h=new Date().getHours(),summary=[[0,1,2,13].filter(i=>d[i]).length+([0,1,2,13].filter(i=>d[i]).length===1?' light on':' lights on'),d[3]?s.temp+'°C · Cooling':'AC off',d[4]?'Front door locked':'Front door unlocked',d[5]?'Music playing':d[7]?'TV on':'Standby','Coffee maker '+(d[12]?'on':'off'),'Check sensors','Usage & solar',d[10]?'Pump on':'Water & irrigation',s.food.length+' pantry items','Daily log','Monthly budget',s.alarms.length+' upcoming','Insights & memory',live?live.length+' entities':'Connect a hub']
 let cards='<div class=grid>'+modules.slice(0,page===0?4:14).map((x,i)=>'<button class=card onclick="detail('+i+')"><div class=row><span class=icon style="--c:'+colors[i%8]+'">'+ic(icons[i])+'</span>'+(i===2&&!live?'<small>'+['','',d[4]?'Locked':'Unlocked',''][i]+'</small>':'')+'</div><h3>'+x+'</h3><small>'+esc(live&&i<8?'View hub devices':summary[i])+'</small></button>').join('')+'</div>'
 if(page===0)main.innerHTML=consoleView()+'<div class=habitSlot>'+hBox()+'</div>'+'<div id="nextSlot">'+nextSlot()+'</div>'
 if(page===4)main.innerHTML=agendaView()
 if(page===1)main.innerHTML='<section><div class=row>'+title()+btn(live?'Refresh':'Connect hub',live?'refresh()':'connect()')+'</div>'+empty(live?'Select a category to see your hub. Personal logs stay on this browser.':'Device controls and sensor readings are simulated. Your personal logs are saved on this browser.')+'<div class="flex wrap">'+btn('Command library','commandLibrary()')+btn('Chores · '+s.chores.length,'chores()')+(!live?btn('Demo device states','labView()'):'')+'</div>'+cards+'</section>'
 if(page===2)main.innerHTML='<section><div class=row><h2>Routines</h2>'+btn('Add routine','plan()','primary')+'</div><div class=habitSlot>'+hBox()+'</div>'+empty('Daily schedules run while Vera is open and active. Built-in scenes control the demo home.')+Object.entries(scenes).map(([k,v])=>'<div class="panel row"><div><h3>'+k+'</h3><small>'+v[0]+'</small></div>'+btn('Run',"askVera('"+k+"')")+'</div>').join('')+rows('plans',a=>esc(a.time+' · '+a.text))+'</section>'
 if(page===3)main.innerHTML='<section><div class=row><h2>Activity</h2>'+btn('Clear history','s.log=[];save();render()')+'</div>'+empty('Recent requests and changes on this browser.')+s.log.map(a=>line(esc(a[1]),'<small>'+date(a[0])+'</small>')).join('')+'</section>'
 micUI()
}
function rows(k,fmt=esc){return s[k].map((x,i)=>line(fmt(x),btn(ic('close'),'removeItem(\''+k+'\','+i+')','round'))).join('')}
function removeItem(k,i){s[k].splice(i,1);save();render();if(k==='chores')return chores();if(modal.open)detail(({food:8,list:8,health:9,ledger:10,alarms:11,memory:12})[k])}
const scenes={'Good morning':['Open curtains, turn on kitchen lights and start music.',{8:1,2:1,5:1}],'Good night':['Switch off lights and entertainment, close curtains and lock the front door.',{0:0,1:0,2:0,13:0,5:0,7:0,8:0,4:1}],'Movie time':['Dim the room by switching off living room lights, close curtains and turn on TV.',{0:0,8:0,7:1}],'Leaving home':['Turn off lights, cooling, fan and entertainment, then lock the front door.',{0:0,1:0,2:0,3:0,4:1,5:0,6:0,7:0,13:0}]}
function plan(){pop('New daily routine','<form onsubmit="event.preventDefault();s.plans.push({time:this.t.value,text:this.q.value});save();go(2)"><label>Time<input type=time required name=t></label><label>Scene or Vera command<input name=q required placeholder="Good morning"></label><button class=primary>Save routine</button></form>')}
function change(i,v){s.devices[i]=+v;log('Demo · '+devices[i]+' '+(v?'enabled':'disabled'));render()}
function toggle(i,m){turnNumber++;change(i,!s.devices[i]);hObserve(hControl(i,s.devices[i]));detail(m)}
function adjust(n){s.temp=Math.max(16,Math.min(30,s.temp+n));s.devices[3]=1;save();render();detail(1)}
function entry(k,m,label,fields,expr){return '<form class=panel onsubmit="event.preventDefault();s.'+k+'.push('+expr+');save();render();detail('+m+')"><h3>'+label+'</h3>'+fields+'<button class=primary>Add</button></form>'}
const field=(name,label,type='text',extra='required')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+extra+'></label>',num=(name,label)=>field(name,label,'number','required min=0 step=any'),today=()=>new Date().toLocaleDateString('sv-SE')
function detail(i){if(i===15)return chores();
 let d=s.devices,b= i<8?empty('Demo home · Simulated controls and readings'):''
 if(i===13)return connect()
 if(live&&i<8)return hubView(i)
 if(i<8)b+=groups[i].map(j=>line(devices[j],btn(sw(d[j]),'toggle('+j+','+i+')','round').replace('<button','<button aria-label="'+devices[j]+'"'))).join('')
 if(i===4)b+=btn('Coffee maker setup','coffeeSetup()');if(i===1)b+=line('Target temperature','<div class=flex>'+btn('−','adjust(-1)')+s.temp+'°C'+btn('+','adjust(1)')+'</div>')+line('Humidity','58%')+line('Air quality','Good')+line('Living room','Occupied')
 if(i===2)b+=line('Entrance motion','Idle')+line('Window',d[9]?'Open':'Closed')+empty('Cameras, visitor alerts and face recognition require a compatible hub integration. No camera is connected.')
 if(i===5)b+=['Smoke','LPG leak','Water leak','Overload','Fall'].map(x=>line(x+' sensor','Demo · Clear')).join('')+btn('Simulate overload',"s.devices[12]=0;log('Test overload · demo coffee maker switched off');render();say('Test alert. I have switched off the simulated coffee maker.');detail(5)") +empty('Test only. No emergency service is contacted.')
 if(i===6)b+=line('Today','8.4 kWh')+line('Solar generation','2.1 kWh')+line('Largest load','AC · 3.6 kWh')+line('30-day estimate','₹'+(8.4*30*s.price).toFixed(0))+field('price','Cost per kWh (₹)','number','min=0 value="'+s.price+'" onchange="s.price=Math.max(0,+this.value);save();detail(6)"')+empty(d[3]&&d[9]?'The window is open while cooling is on. Close it to conserve energy.':'Cooling accounts for 43% of this sample usage.')
 if(i===7)b+=line('Tank level','76%')+line('Soil moisture','32%')+line('Rain','Dry')+line('Water used today','115 L')+btn('Run watering check',"change(11,true);detail(7);say('The simulated soil is dry. I have started the demo sprinklers.')")
 if(i===8)b+=btn('Build restock list','restock()')+line('Demo refrigerator','4°C')+empty('Expiry dates are reminders only. A spoilage sensor requires a hub.')+rows('food',x=>esc(x.name)+' · '+(x.exp<=today()?'Check expiry ':'Expires ')+esc(x.exp))+entry('food',8,'Pantry',field('q','Food')+field('e','Expiry','date'),'{name:this.q.value,exp:this.e.value}')+'<h3>Shopping list</h3>'+rows('list')+entry('list',8,'Shopping',field('q','Item'),'this.q.value')+btn('Suggest a recipe',"askVera('recipe')")+btn('Cooking timer','detail(11)')
 if(i===9)b+=line('Water today',s.health.filter(a=>a.day===today()&&a.kind==='Water (ml)').reduce((n,a)=>n+a.n,0)+' ml')+rows('health',a=>esc(a.day+' · '+a.kind+' · '+a.n))+entry('health',9,'Wellness log','<select name=k><option>Water (ml)</option><option>Sleep (hours)</option><option>Exercise (min)</option><option>Steps</option></select>'+num('v','Amount'),'{kind:this.k.value,n:+this.v.value,day:today()}')+btn('Medication or water reminder','detail(11)')
 if(i===10){let total=spent();let cats=['Groceries','Bills','Subscription','Other'].map(k=>[k,spent(k)]).sort((a,b)=>b[1]-a[1]);if(total)b+=empty('Largest expense category · '+cats[0][0]+' ('+Math.round(100*cats[0][1]/total)+'%)')+cats.map(([k,v])=>line(k,'₹'+v)).join('');b+='<div class=stat>₹'+total+' spent this month</div>'+field('budget','Monthly budget (₹)','number','min=0 value="'+s.budget+'" onchange="s.budget=Math.max(0,+this.value);save();detail(10)"')+empty('₹'+Math.abs(s.budget-total)+(total>s.budget?' over budget':' remaining')+' · Groceries ₹'+spent('Groceries'))+rows('ledger',a=>esc(a.day+' · '+a.k+' · '+a.name+' · ₹'+a.n))+entry('ledger',10,'Expense','<select name=k><option>Groceries</option><option>Bills</option><option>Subscription</option><option>Other</option></select>'+field('q','Description')+num('v','Amount (₹)'),'{k:this.k.value,name:this.q.value,n:+this.v.value,day:today()}')+btn('Bill reminder','detail(11)')}
 if(i===11)b+=empty('Alarms and timers need this tab to stay open and active.')+rows('alarms',a=>esc(a.name)+' · '+date(a.at))+'<form onsubmit="event.preventDefault();let t=new Date(this.t.value).getTime();if(t<=Date.now())return alert(\'Please choose a future time.\');alarm(this.q.value,t);detail(11)">'+field('q','Reminder or alarm')+field('t','When','datetime-local')+'<button class=primary>Save reminder</button></form><br>'+btn('5 min timer',"askVera('timer for 5 minutes')")+btn('10 min timer',"askVera('timer for 10 minutes')")
 if(i===12){b+=btn('My habits','habitPanel()')+' '+btn('Teach Vera','teacher()','primary')+' '+btn('Coffee maker','coffeeSetup()');b+=empty('Vera learns from your repeated home commands in this browser. You can pause learning or forget individual patterns in My habits.')+btn('Manage routines','go(2)')+empty('A trained language classifier handles new phrasings for 34 home actions on this device. The command library and rules help with exact matches and details. Optional browser AI can answer general questions on supported devices. Camera, gesture, predictive maintenance and identity events require external integrations.')+btn(model?'Local AI ready':'Enable browser AI','loadAI()')+'<p id=aiState></p><h3>Household memory</h3>'+rows('memory')+entry('memory',12,'Remember a preference',field('q','Note'),'this.q.value')}
 pop(modules[i],b)
}
function restock(){let n=0;for(let item of s.food)if(item.exp<=today()&&!s.list.includes(item.name)){s.list.push(item.name);n++}save();detail(8);say(n?'I added '+n+' items with reached expiry dates to your shopping list.':'No new expired items to add.')}
function spent(k){return s.ledger.filter(a=>a.day.slice(0,7)===today().slice(0,7)&&(!k||a.k===k)).reduce((n,a)=>n+a.n,0)}
function alarm(name,at){s.alarms.push({name,at});log('Reminder · '+name+' · '+date(at));render()}
setInterval(()=>{let now=Date.now(),due=s.alarms.filter(a=>a.at<=now);if(due.length){s.alarms=s.alarms.filter(a=>a.at>now);save();render();let msg='Pardon me, '+s.name+'. Your reminder is due. '+due.map(a=>a.name).join(', ');say(msg);pop('Reminder',empty(esc(msg))+btn('Dismiss','modal.close()'))}
 for(let a of s.plans)if(a.time===new Date().toTimeString().slice(0,5)&&a.last!==today()){a.last=today();save();askVera(a.text,true)}},1000)
const synth=window.speechSynthesis,SR=window.SpeechRecognition||window.webkitSpeechRecognition
function loadVoices(){voices=(synth?.getVoices()||[]).filter(a=>a.lang.slice(0,2)===s.lang.slice(0,2)).sort((a,b)=>score(b)-score(a))}
function score(a){return 4*Number(/natural|neural|premium|enhanced|online/i.test(a.name))+2*Number(/google uk english female|microsoft (sonia|aria|jenny|neerja)|samantha/i.test(a.name))+20*Number(/female|zira|samantha|victoria|karen|moira|tessa|veena|sonia|aria|heera|neerja|susan|hazel|serena|ava\b|allison|jenny|natasha|raveena|sara|siri.*female/i.test(a.name))+Number(a.lang===s.lang)}
if(synth){loadVoices();synth.onvoiceschanged=loadVoices}
function person(){pop('Household profiles',empty('Select who Vera addresses. Household logs are shared on this browser.')+s.users.map((x,i)=>btn(esc(x),'switchUser('+i+')')).join(' ')+'<form onsubmit="event.preventDefault();if(this.q.value.trim()){s.users.push(this.q.value.trim());switchUser(s.users.length-1)}">'+field('q','New name','text','required maxlength=32')+'<button class=primary>Add profile</button></form>')}
function switchUser(i){feelingThread=null;endConversation();resetChat();pendingRoom=null;recentPhrase='';s.name=s.users[i];reply='';save();go(0)}
function prefs(){
 loadVoices()
 pop('Voice & settings',empty('Wake word · Athena. Try “Hello Athena” or “Hey Athena, brief me”. Wake Athena once per session. All nearby speech can be interpreted as commands until you stop or hide the tab. Say “stop listening” to turn off the microphone. Keep this tab active. Your browser may process speech online.')+line('Spoken replies',btn(sw(!s.muted),'mute();prefs()'))+btn('Choose Athena’s voice','voiceStudio()','primary')+voiceControls()+'<label>Recognition language<select onchange="stopListening();s.lang=this.value;s.voice=null;save();prefs()">'+['en-IN','en-GB','en-US','ml-IN','ta-IN'].map(x=>'<option '+(x===s.lang?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>System fallback voice<select onchange="s.voice=this.value;save()"><option value="">Automatic · prefer female</option>'+voices.map(a=>'<option value="'+esc(a.voiceURI)+'" '+(a.voiceURI===s.voice?'selected':'')+'>'+esc(a.name+' · '+a.lang)+'</option>').join('')+'</select></label><small>'+(!voices.length?'No matching voices detected. Check your device speech settings.':score(voices[0])<20?'Female voice could not be identified. Select and test an installed voice.':'Automatic choice · '+esc(voices[0].name))+'</small><div id=voiceNotice role=status></div><label>Speaking speed<input type=range min=.7 max=1.2 step=.01 value="'+s.rate+'" onchange="s.rate=+this.value;save()"></label>'+btn('Test voice',"demoSpeech()",'primary')+empty('English commands and replies. Malayalam and Tamil support basic lighting, greetings and time requests.')+'<div class=stack>'+btn('My habits','habitPanel()')+btn('Teach Vera','teacher()')+btn('Coffee maker setup','coffeeSetup()')+btn('Voice command guide','guide()')+btn('Household profiles','person()')+btn('Home Assistant connection','connect()')+btn('Intelligence & memory','detail(12)')+'</div>')
}
function guide(){pop('Try saying “Athena…”',empty('Tap a phrase to run it.')+'<div class=stack>'+['Turn on the kitchen lights','Set the AC to 23 degrees','Lock the front door','Open the curtains','Movie time','Set a timer for 10 minutes','Remind me to drink water in 30 minutes','Add milk to my shopping list','Show my reminders','What is my budget?','Log 250 ml of water','How much energy did we use?','Show security','What time is it?','What is the weather?','Show news','What do you remember?'].map(x=>btn(x,"askVera('"+x+"')")).join('')+'</div>')}
let speechID=0
function stopVoice(){speechID++;talking=false;stopNatural();synth?.cancel()}
function say(text){text=playful(text);reply=text;if($('#reply'))$('#reply').textContent=text;else toast(text);log('Vera · '+text);speak(text)}
let readyMic=false,onceMic=false,voiceHint='',heard='',restartTimer,startTimer,shortEnds=0
function micBlocked(){return document.featurePolicy?.allowsFeature?.('microphone')===false}
const embedded=typeof window.top!=='undefined'&&window.self!==window.top
const deniedMic=embedded?'Microphone blocked in the preview. Open Athena in a separate Chrome tab, allow microphone access and try again.':'Microphone blocked. In Chrome, open the site controls beside the address, allow Microphone and reload. Check Windows microphone access too.'
const micErrors={
 'not-allowed':deniedMic,
 'service-not-allowed':'Speech recognition is blocked. Open the site directly in Chrome or use Windows voice typing (Win + H) in the command field.',
 'audio-capture':'No microphone available. Check the Windows input device and close other apps using it.',
 'network':'Chrome could not reach speech recognition. Check your connection or use Win + H in the command field.',
 'language-not-supported':'Select another recognition language in Settings.',
 'no-speech':'No speech detected. Check your input with Test mic, then try again.',
 'aborted':'Listening stopped. Tap the microphone to restart.'
}
function voiceStatus(){
 if($("#voiceBadge"))$("#voiceBadge").textContent=voiceMessage
 const note=$('#voiceHint'),line=$('#heard'),one=$('#oneMic')
 if(note)note.textContent=voiceHint||(s.muted?'Spoken replies are muted. Tap Test voice to unmute.':'')
 if(line)line.textContent=heard
 const status=$('#speakerBadge'),owner=ownerProfile()
 if(status)status.textContent=owner?(owner.invalid?'Voice profile unavailable':(owner.calls?'Single-call wake · ':'Voice filter · ')+owner.name):'Voice filter off · Train Athena to enroll'
 const cue=$('#listenCue')
 if(cue)cue.textContent=listening&&!onceMic?(awake?'Conversation active · Say “Stop listening” to finish':'Say “Athena” once. Nearby speech can then trigger commands.'):''
 const end=$('#endVoiceButton')
 if(end)end.hidden=!awake
 if(one)one.textContent=onceMic?'Cancel':'Talk once'
}
function hint(message){voiceHint=message;voiceStatus()}
function micUI(){
 modeUI();voiceStatus()
 let b=$('#mic');if(!b)return
 let input=b.form.q,send=input.value.trim()
 b.innerHTML=ic(send?'send':'mic')
 b.title=send?'Send':listening?'Stop listening':'Enable wake word Athena'
 b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',listening)
 input.placeholder=listening?(readyMic?(onceMic||awake?'Speak now…':'Say “Athena” to wake me…'):'Connecting…'):'Type a command…'
}
function pauseMic(){
 clearTimeout(restartTimer);clearTimeout(startTimer)
 const old=rec;rec=null;readyMic=false;closeCapture(old)
 try{old?.abort()}catch{}
}
function stopListening(){
 listening=onceMic=false;clearConversation();pauseMic();heard=voiceHint='';micUI()
}
function micFailure(code){
 stopListening();hint(micErrors[code]||'Could not start speech recognition ('+code+'). Try Test mic or Windows voice typing (Win + H).')
}
function resume(){
 if(!listening||talking||rec)return
 clearTimeout(restartTimer)
 restartTimer=setTimeout(()=>{if(listening&&!talking&&!rec)startRecognition()},320)
}
function listen(single=false){
 prepareSound()
 if(listening){let cancel=!single||onceMic;endConversation();if(cancel)return}
 const owner=ownerProfile()
 if(owner&&(owner.invalid||s.name!==owner.name))return hint('Voice input restricted. '+(owner.invalid?'Reset the voice profile under Train Athena.':'Select the '+owner.name+' profile.'))
 if(!SR)return hint('Speech recognition unavailable. Open this page directly in Chrome or click the text field and press Win + H.')
 if(micBlocked())return hint(deniedMic)
 if(!s.consent)return pop('Enable voice listening',empty('Your browser may send audio to its speech service, including speech before “Athena”. After you say “Athena”, nearby speech can trigger commands until you stop or hide the tab. Talk once accepts one command without a wake word. Tap the microphone again to stop.')+btn('Enable microphone','s.consent=true;save();modal.close();listen('+!!single+')','primary'))
 stopVoice();heard=voiceHint='';onceMic=!!single;shortEnds=0;listening=true;startRecognition()
}
function startRecognition(){
 const owner=ownerProfile()
 if(owner&&(owner.invalid||owner.name!==s.name))return micFailure('profile unavailable')
 let r,started=Date.now(),checked=false
 try{
 r=rec=new SR();r.lang=s.lang;r.maxAlternatives=4;r.continuous=!owner&&!onceMic;r.interimResults=!owner
 micUI()
 r.onstart=()=>{
  if(r!==rec)return
  clearTimeout(startTimer);readyMic=true;micUI()
  if(onceMic)hint('Speak one command now. No wake word needed.')
 }
 if(owner&&!onceMic&&!awake)r.oncall=()=>{if(!checked)acousticWake(r,owner)}
 r.onspeechstart=()=>{if(r===rec)hint('Hearing speech…')}
 r.onresult=e=>{
  if(r!==rec||talking||checked)return
  shortEnds=0
  let results=Array.from(e.results).slice(e.resultIndex)
  let interim=results.filter(v=>!v.isFinal).map(v=>v[0].transcript).join(' ').trim()
  let t=results.filter(v=>v.isFinal).map(v=>v[0].transcript).join(' ').trim()
  if(!t){if(interim)hint('Hearing “'+interim.slice(0,120)+'”');return}
  if(owner||ownerProfile()){
   if(!matchCall(t)&&!/^stop listening[.!?]?$/i.test(t)&&acousticWake(r,owner))return
   checked=true
   if(!verifiedTurn(r,owner,!onceMic&&!awake&&matchCall(t)?.[1]==='')){
    const single=onceMic
    if(single)stopListening();else{pauseMic();micUI();resume()}
    hint('Voice not matched. Try speaking alone, closer to the mic.')
    return
   }
   closeCapture(r)
  }
  voiceTurn(t,results.filter(v=>v.isFinal),interim)
 }
 r.onerror=e=>{
  if(r!==rec)return
  if(e.error==='no-speech'&&!checked&&acousticWake(r,owner))return
  if(e.error==='no-speech'&&!onceMic){hint(awake?'':micErrors[e.error]);return}
  micFailure(e.error)
 }
 r.onend=()=>{
  if(r!==rec)return
  if(!checked&&acousticWake(r,owner))return
  clearTimeout(startTimer);readyMic=false;rec=null;closeCapture(r)
  if(onceMic)return micFailure('no-speech')
  shortEnds=Date.now()-started<1400?shortEnds+1:0
  if(shortEnds>=3)return micFailure('aborted')
  micUI();resume()
 }
 startTimer=setTimeout(()=>{if(r===rec&&!readyMic)micFailure('start timeout')},18000)
 if(owner)captureSpeech(r,()=>rec===r,micFailure)
 else r.start()
 }catch(e){micFailure(e.name==='NotAllowedError'?'not-allowed':e.name)}
}
async function testMic(){
 stopListening();stopVoice()
 pop('Microphone test','<p id=micTest role=status>Allow microphone access, then speak for five seconds. This test measures volume locally and runs no commands.</p><meter id=micMeter min=0 max=1 value=0></meter>')
 const note=$('#micTest'),meter=$('#micMeter')
 let stream,ctx,frame,timeout,closed=false
 function closeTest(){
  closed=true;clearTimeout(timeout);cancelAnimationFrame(frame)
  stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{})
  modal.removeEventListener('close',closeTest)
 }
 modal.addEventListener('close',closeTest)
 try{
  ctx=new AudioContext();await ctx.resume()
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(closed||!modal.open||note!==$('#micTest'))return closeTest()
  let analyser=ctx.createAnalyser(),samples=new Float32Array(analyser.fftSize),peak=0
  ctx.createMediaStreamSource(stream).connect(analyser)
  note.textContent='Speak now. Watch the input level for five seconds.'
  function sample(){
   analyser.getFloatTimeDomainData(samples)
   let rms=Math.sqrt(samples.reduce((a,b)=>a+b*b,0)/samples.length)
   meter.value=Math.min(1,rms*12);peak=Math.max(peak,rms);frame=requestAnimationFrame(sample)
  }
  sample()
  timeout=setTimeout(()=>{
   note.textContent=peak>.008?'Audio detected. Close this test and use Talk once to check speech recognition.':'Very low input. Check your microphone mute switch and Windows Sound input device.'
   meter.value=Math.min(1,peak*12);closeTest()
  },5000)
 }catch(e){note.textContent=e.name==='NotAllowedError'?deniedMic:micErrors['audio-capture']+' ('+e.name+')';closeTest()}
}
const wakePattern=/^\s*(?:(?:hey|hi|hello|ok|okay)[\s,.!?]+)?(?:athena[ -]niva|athena|athina|atheena|athenaa|a[\s-]+th(?:e|ee|i)na|അഥീന|അതീന|அதீனா|அத்தீனா)(?=$|[,.!?:;\s-])[,!.?:;\s-]*(.*)/i
let topic=null,chatMode=false,busyAI=false,aiEpoch=0
function resetChat(){
 aiEpoch++;topic=null;chatMode=busyAI=false
 model?.destroy?.();model=null
}
function homeBriefing(){
 const now=Date.now()
 let upcoming=(s.events||[]).filter(e=>e.end>now).sort((a,b)=>a.start-b.start)[0]
 let reminder=s.alarms.filter(a=>a.at>now).sort((a,b)=>a.at-b.at)[0]
 let notes=[live?'Your last hub update shows '+live.filter(a=>a.state==='unavailable').length+' unavailable devices.':'In the demo home, '+[0,1,2,13].filter(i=>s.devices[i]).length+' of four main lights are on.']
 if(upcoming)notes.push((upcoming.start<=now?'In progress, ':'Next up, ')+upcoming.name+(upcoming.start<=now?'':', '+date(upcoming.start))+'.')
 if(reminder)notes.push('Next reminder, '+reminder.name+', '+date(reminder.at)+'.')
 if(!upcoming&&!reminder)notes.push('No upcoming meetings or reminders here.')
 let due=s.food.filter(a=>a.exp<=today()).length
 if(due)notes.push('Pantry items to check today, '+due+'.')
 say(notes.join(' '))
}
function aiPanel(){
 pop('Advanced AI',empty('Home mode remembers the last supported device for two minutes. Say “Athena” once, then speak naturally between replies.')+
 btn('Brief me','askVera("brief me")','primary')+' '+btn('My habits','habitPanel()')+
 feelingSettings()+'<h3>Try a conversation</h3>'+empty('“Athena, turn on the bedroom lights.”<br>“Athena, dim them to 30%.”<br>“Athena, same in the kitchen.”')+
 '<h3>Ask AI</h3>'+empty('Ask open questions and follow up in a dedicated chat. Uses your browser’s built-in language model if available. Device commands are paused in chat. Chat turns stay out of the household log.')+
 btn(chatMode?'Return to home mode':'Start AI chat','toggleAI()','primary')+' <span id=aiState role=status></span>')
}
async function toggleAI(){
 if(chatMode){resetChat();reply='Home mode is back. How may I help?';go(0);return}
 if(!model)await loadAI()
 if(!model||!modal.open||!$('#aiState'))return
 chatMode=true;topic=null;pendingRoom=null;reply='Ask me anything. Home commands are paused until you exit chat.';go(0)
}
async function chatAnswer(raw){
 if(!model)return say('Open Advanced AI to enable browser chat on a supported device.')
 if(busyAI)return
 let session=model,epoch=aiEpoch
 busyAI=true
 if($('#reply'))$('#reply').textContent='Thinking…'
 try{
   const answer=await session.prompt(raw)
   if(epoch!==aiEpoch)return
   reply=String(answer).trim()||'Could you ask that another way?'
   if($('#reply'))$('#reply').textContent=reply
   speak(reply)
 }catch{
   if(epoch===aiEpoch){resetChat();reply='Chat stopped. Please start a new chat.';render()}
 }finally{if(epoch===aiEpoch)busyAI=false}
}
function rememberTarget(row){
 let [,action,slots]=row
 if(!slots.room||! /^(light\.(on|off|color|brightness)|ac\.temperature|fan\.speed|media\.volume|cover\.(open|close|position)|appliance\.(on|off))$/.test(action))return
 if(action.startsWith('appliance.')&&!/^(fan|ceiling fan|TV|AC)$/i.test(slots.device))return
 topic={action,slots:{...slots},until:Date.now()+120000,user:s.name,zone:hZone()}
}
function contextual(q){
 let t=topic,x=asDigits(normalize(q)).replace(/^(?:(?:can|could|would) you |kindly |now |and then |then )+/,'').replace(/ (?:for me|now)$/,'')
 if(/[+\-]|\d[.,]\d/.test(q))return
 const same=x.match(/^(?:do )?(?:the )?same (?:thing )?(?:in |for )(?:the )?(.+?)(?: too)?$/)
 const power=x.match(/^(?:turn|switch) (?:(it|them) (on|off)|(on|off) (it|them))$/)
 const value=x.match(/^(?:dim|set|make|change|raise|lower) (?:it|them)(?: to)? (\d+)(?: (percent|degrees|speed))?$/)
 const adjust=x.match(/^(?:make it )?(?:(\d+) degrees? )?(cooler|warmer)$/)
 const check=/^(?:is it|are they) (?:still )?(?:on|off)$/.test(x)
 if(!same&&!power&&!value&&!adjust&&!check)return
 const ask=message=>({message})
 if(!t||t.user!==s.name||t.zone!==hZone()||Date.now()>=t.until)return ask('Which device and room did you mean?')
 let {action,slots}=t,a={...slots},type=action.split('.')[0]
 const row=(k,b)=>({row:[q,k,b]})
 if(same){
   let room=slot(rephrase(same[1]),'room')
   if(!room||normalize(room)!==rephrase(same[1]))return ask('Please name one room for that action.')
   return row(action,{...a,room})
 }
 let device=a.device||({light:'lights',ac:'AC',fan:'fan',media:'speaker'})[type]
 let key=a.room+' · '+device,room=a.room,i=stateIndex(room,device)
 if(check){
   if(live)return ask('Please check the latest state in Home.')
   let on=i!=null?s.devices[i]:s.lab[key]?.on
   return ask(on==null?'I have no power reading for that device.':'In the demo home, the '+room+' '+device+(/s$/.test(device)?' are ':' is ')+(on?'on':'off')+'.')
 }
 if(power&&['light','fan','ac','appliance'].includes(type))return row((type==='light'?'light':'appliance')+'.'+(power[2]||power[3]),{room,device})
 if(adjust&&type==='ac'&&!live){
   let base=i===3?s.temp:s.lab[key]?.target
   let n=base+(adjust[2]==='cooler'?-1:1)*Number(adjust[1]||1)
   return n>=16&&n<=30?row('ac.temperature',{room,celsius:n}):ask('Please specify a temperature from 16 to 30 degrees.')
 }
 if(value){
   let n=+value[1],unit=value[2]
   if((!unit||unit==='percent')&&n<=100&&['light','media','cover'].includes(type))
     return row(({light:'light.brightness',media:'media.volume',cover:'cover.position'})[type],{room,device,percent:n})
   if(device==='AC'&&(!unit||unit==='degrees')&&n>=16&&n<=30)return row('ac.temperature',{room,celsius:n})
   if(/fan/.test(device)&&(!unit||unit==='speed')&&n>=1&&n<=5)return row('fan.speed',{room,level:n})
 }
 return ask('I can’t apply that to the '+room+' '+device+'. Please specify the device and setting.')
}
async function loadAI(){if(model||busyAI)return;let epoch=aiEpoch;busyAI=true;try{if(!window.LanguageModel)throw Error();let a=await LanguageModel.availability();if(a==='unavailable')throw Error();if(a!=='available'&&!confirm('Download the browser’s AI model? This can use several GB.'))return;$('#aiState').textContent='Preparing local model…';let created=await LanguageModel.create({initialPrompts:[{role:'system',content:'You are Vera Athena Niva, a gentle, concise female butler. Answer in two polite sentences. You cannot perform actions, access home data, or claim current information.'}]});if(epoch!==aiEpoch){created.destroy?.();return}model=created;if($('#aiState'))$('#aiState').textContent='Ready'}catch{if($('#aiState'))$('#aiState').textContent='Browser AI is unavailable here. Built-in commands still work.'}finally{if(epoch===aiEpoch)busyAI=false}}
function connect(){pop('Home Assistant',live?empty('Connected to '+esc(hub)+' · '+live.length+' entities. Live controls require confirmation. Demo commands are paused.')+line('Monitor sensor changes',btn(sw(watching),'watching=!watching;connect()'))+empty('Checks active binary sensors, including doors, motion and safety alerts, every 30 seconds while open. This is supplementary monitoring only.')+btn('Refresh','refresh()')+btn('Disconnect','watching=false;token=hub="";live=null;modal.close();render()'):'<form onsubmit="event.preventDefault();linkHub(this.url.value,this.key.value)">'+empty('Use your own trusted HTTPS Home Assistant URL and access token. Your hub must allow this site’s origin. The token stays in memory until disconnect or reload.')+field('url','Hub URL','url','required placeholder="https://home.example.com"')+field('key','Access token','password','required autocomplete=off')+'<button class=primary>Connect</button><p id=error></p></form>')}
async function api(path,data){let r=await fetch(hub+'/api/'+path,{method:data?'POST':'GET',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();return r.json()}
async function linkHub(url,key){try{let u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)throw Error();hub=u.origin;token=key;let states=await api('states');if(!Array.isArray(states))throw Error();live=states;go(1)}catch{hub=token='';if($('#error'))$('#error').textContent='Connection failed. Check HTTPS, token and allowed origins.'}}
let watching=false
setInterval(async()=>{
 if(!live||!watching||document.hidden)return
 let prev=live
 try{let next=await api('states');if(prev!==live||!watching)return
 let old=new Map(prev.map(a=>[a.entity_id,a.state]))
 let alerts=next.filter(a=>a.entity_id.startsWith('binary_sensor.')&&a.state==='on'&&old.get(a.entity_id)!=='on')
 live=next
 if(alerts.length){let msg='Please check these active sensors. '+alerts.map(entityName).join(', ');say(msg);if(!modal.open)pop('Sensor update',empty(esc(msg))+btn('Dismiss','modal.close()'))}
 }catch{watching=false;say('I have lost contact with the hub. Sensor checks have stopped.')}
},30000)
async function refresh(){try{live=await api('states');modal.close();render();toast('Hub updated')}catch{alert('Unable to refresh. Displayed states may be stale.')}}
const entityName=a=>a.attributes.friendly_name||a.entity_id
let shownStates;function hubView(i,filter){shownStates=live;let re=[/^light\./,/^(climate|fan|cover)\./,/^(lock|camera|person|alarm_control_panel|binary_sensor)\./,/^media_player\./,/^(switch|scene|input_boolean|automation)\./,/^(binary_sensor|alert)\./,/^sensor\./,/^(valve|switch|sensor)\./][i];let html=live.map((a,j)=>{if(filter?!filter(a):!re.test(a.entity_id))return '';let domain=a.entity_id.split('.')[0],ops=({light:['turn_on','turn_off'],switch:['turn_on','turn_off'],fan:['turn_on','turn_off'],lock:['lock'],cover:['open_cover','close_cover'],scene:['turn_on'],media_player:['media_play','media_pause'],climate:['set_temperature']})[domain]||[];return line(esc(entityName(a))+'<br><small>'+esc(a.state+' '+(a.attributes.unit_of_measurement||''))+'</small>','<div class="flex wrap">'+ops.map(x=>btn(x.replaceAll('_',' '),"act("+j+",'"+x+"')")).join('')+'</div>')}).join('');pop('Hub · '+modules[i],empty('Last fetched states. Refresh for updates.')+btn('Refresh','refresh()')+(html||empty('No matching entities.')))}
async function act(j,op,automatic=false,temp){let owner=hKey(),zone=hZone();if(!live||!shownStates)return;let a=shownStates[j],data={entity_id:a.entity_id};if(op==='set_temperature'){let n=temp??prompt('Target temperature in hub units');if(!n||!isFinite(+n))return;data.temperature=+n}if(!confirm('Live home · '+entityName(a)+' · '+op+' '+(data.temperature??'')+'?'))return;try{await api('services/'+a.entity_id.split('.')[0]+'/'+op,data);if(!/^(lock|scene)\./.test(a.entity_id)&&/^(turn_on|turn_off|set_temperature|open_cover|close_cover|media_play|media_pause)$/.test(op))hObserve(hAction('hub',{entity:a.entity_id,name:entityName(a),op,temp:data.temperature}),automatic,owner,zone);log('Hub request · '+op+' '+entityName(a));await refresh();say('Your request has been sent. Please check the updated state.')}catch{alert('Hub request could not be verified.')}}
async function askVera(raw,scheduled=false,spoken=false){
 if(!scheduled&&!spoken&&!chatMode){
  const call=matchCall(raw)
  if(call){
   let response=call[1]?socialReply(call[1].toLowerCase().replace(/[?.!]+$/,'')):welcome(raw)
   if(response)return say(response)
   raw=call[1]
  }
 }
 let q=raw.trim().replace(/^(?:hey )?(?:athena|athina|atheena|a thena|ve+ra)\b[, ]*/i,'').replace(/[?.!]+$/,'').toLowerCase().replace(/\bplease\b/g,'').trim()
 if(!scheduled)modal.close();if(!q&&raw.trim()==='')return
 if(!scheduled&&handleFeeling(q))return
 if(!scheduled&&chatMode){
   if(/^(exit( ai)? chat|home mode|stop chatting)$/.test(q))return toggleAI()
   return chatAnswer(raw)
 }
 if(!scheduled&&/^(advanced ai|ask ai|start ai chat)$/.test(q))return aiPanel()
 if(!scheduled&&/^(what needs my attention|brief me|give me (a |my )?(home |daily )?briefing|morning briefing)$/.test(q))return homeBriefing()
 if(!scheduled&&/^(explain |how (do i|can i|does|would) |why |teach me |tell me about )/.test(q))return chatAnswer(raw)
 log('You · '+raw)
 let follow=scheduled?null:pendingRoom;if(!scheduled)pendingRoom=null
 if(!scheduled){
 turnNumber++;recentPhrase=q
 let next=contextual(q)
 if(next?.message)return say(next.message)
 if(next?.row){rememberTarget(next.row);hRecordRow(next.row,false);return handleRow(next.row)}
 topic=null
 if(teachRequest(q))return
 if(hRespond(q))return
 }
 if(follow&&Date.now()<follow.until){
 let place=rephrase(q).replace(/^(in )?(the )?/,'')
 if(/^(cancel|never mind|forget it)$/.test(place))return say('Of course. I’ve left things as they were.')
 if(normalize(slot(place,'room')||'')===place&&place){q=follow.q.replace(/\bin here\b/gi,'')+' in the '+place;raw=q}
 }
 if(!scheduled&&scheduleRequest(q))return
 let row=findRow(raw)
 if(row){if(!scheduled)rememberTarget(row);hRecordRow(row,scheduled);return handleRow(row)}
 if(coffeeRequest(q,scheduled))return
 if(/\b(don['’]?t|do not|never|not|avoid|instead of|except|unless|shouldn['’]?t|without)\b/.test(q))return say('Understood. I haven’t changed anything.')
 if(/\b(and then|then|and|or)\b/.test(q)&&/\b(turn|lights?|fan|ac|lamp|bulb|tv|shut|switch|curtains|blinds)\b/.test(q)&&!q.startsWith('go ahead and '))return say('One request at a time, please. Which device should we start with?')
 let parsed=understand(q)
 if(parsed?.message){if(!scheduled&&pendingRoom)hMiss(q);return say(parsed.message)}
 if(parsed?.row){if(!scheduled)rememberTarget(parsed.row);hRecordRow(parsed.row,scheduled);return handleRow(parsed.row)}
 if(/\b(too dark|brighter in here|pitch black|hard to see)\b/.test(q))return say('Would you like me to turn on the lights? Please include a room.')
 if(/\b(is|are|was|were)\b/.test(q)&&/\b(on|off)\b/.test(q)&&/^(is|are|was|were|what|which|how)\b/.test(q))return say('Please open Home to check the device status.')
 if(/command library/.test(q))return commandLibrary()
 if(/chores/.test(q))return chores()
 let m,who=s.name,show=(i,t)=>{detail(i);say(t||'Certainly. Here is your '+modules[i].toLowerCase()+' overview.')},demo=t=>say('In the demo home, '+t)
 if(/സമയം|நேரம்/.test(q))return say((s.lang==='ml-IN'?'ഇപ്പോൾ സമയം ':'இப்போது நேரம் ')+new Date().toLocaleTimeString())
 if(/നമസ്കാരം|வணக்கம்/.test(q))return say(s.lang==='ml-IN'?'നമസ്കാരം. എന്താണ് വേണ്ടത്?':'வணக்கம். எப்படி உதவலாம்?')
 if(/ലൈറ്റ്|விளக்கு|லைட்/.test(q))q=/ഓഫ്|அணை|ஆஃப்/.test(q)?'lights off':'lights on'
 if(!q||/^(hello|hey|hi|how are you)\b/.test(q))return say(greeting())
 if(/(?:love|like) your voice/.test(q))return say('Thank you, '+who+'. I’ll take that as a standing ovation.')
 if(/tell me a joke|make me laugh/.test(q))return say(variation(['Why did the light bulb go to school? To get a little brighter.','I told the fan a joke. It was blown away.','My vacuum just quit. It was tired of picking up after everyone.']))
 if(/thank/.test(q))return say('It is my pleasure, '+who+'.')
 if(/who are you|your name/.test(q))return say('I am Vera Athena Niva, your home assistant. You may call me Athena.')
 if(/help|commands/.test(q)){guide();return say('Of course. Here are a few things you may ask me.')}
 if(/what time|what is the time|what.s the time|tell me the time|^time$|date today/.test(q))return say('It is '+new Date().toLocaleString([],{weekday:'long',hour:'numeric',minute:'2-digit',day:'numeric',month:'long'})+'.')
 if(m=q.match(/(?:timer|remind me|alarm).*?\b(\d+|a|one|two|three|five|ten|fifteen|twenty|thirty) (second|minute|hour)s?/)){
 let n=+m[1]||({a:1,one:1,two:2,three:3,five:5,ten:10,fifteen:15,twenty:20,thirty:30})[m[1]],at=Date.now()+n*({second:1000,minute:60000,hour:3600000})[m[2]]
 if(n&&Number.isFinite(new Date(at).getTime())){if(/timer/.test(q)&&m[2]!=='second')hObserve(hAction('timer.start',{minutes:n*(m[2]==='hour'?60:1)}),scheduled);alarm(q.replace(/^remind me to /,'').replace(/ in [^ ]+ (minutes?|hours?|seconds?)$/,''),at);return say('Certainly, '+who+'. I shall remind you in '+n+' '+m[2]+(n===1?'':'s')+'. Please keep this tab open.')}}
 if(m=q.match(/(?:alarm|remind me).*?\b(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/)){let a=new Date(),h=+m[1],min=+(m[2]||0);if(h<24&&min<60){if(m[3])h=h%12+(m[3]==='pm'?12:0);a.setHours(h,min,0,0);if(a<=new Date()||q.includes('tomorrow'))a.setDate(a.getDate()+1);alarm(q,+a);return say('Of course. Your reminder is set for '+date(+a)+'. Please keep this tab open.')}}
 if(/remind|alarm|timer|schedule/.test(q))return show(11,s.alarms.length?'Your next reminder is '+[...s.alarms].sort((a,b)=>a.at-b.at)[0].name+'.':'When would you like me to remind you?')
 if(m=q.match(/^add (.+?) to (?:my |the )?(?:shopping|grocery) list/)){s.list.push(m[1]);save();return say('Certainly. I have added '+m[1]+' to your shopping list.')}
 if(/recipe|what can i cook/.test(q)){let f=s.food.filter(a=>a.exp>today()).map(a=>a.name).join(' ').toLowerCase();return say(/egg/.test(f)?'May I suggest an omelette? Beat your eggs with salt and cook until set.':/rice/.test(f)?'I suggest a rice bowl with sautéed vegetables and your favourite seasoning.':/bread/.test(f)?'How about toasted bread with butter and herbs?':'Please add eggs, rice or bread to your pantry for a matching suggestion.')}
 if(/restock/.test(q))return restock();if(/pantry|grocer|shopping|expiry|fridge/.test(q)&&!/(spent|paid|expense)/.test(q))return show(8,'You have '+s.list.length+' shopping items and '+s.food.filter(a=>a.exp<=today()).length+' expiry dates to check.')
 if(m=q.match(/(?:log|drank|add) (\d+)\s*(?:ml|millilit)/)){s.health.push({day:today(),n:+m[1],kind:'Water (ml)'});save();return say('I have logged '+m[1]+' millilitres for you.')}
 if(/wellness|health|sleep log|hydration/.test(q))return show(9)
 if(m=q.match(/(?:spent|expense|paid) (?:₹|rs )?(\d+(?:\.\d+)?)\s*(.*)/)){s.ledger.push({day:today(),n:+m[1],name:m[2]||'Expense',k:/grocer/.test(q)?'Groceries':'Other'});save();return say('I have recorded that expense of '+m[1]+' rupees.')}
 if(/budget|finance|expenses|spending/.test(q))return show(10,'You have spent '+spent()+' rupees of your '+s.budget+' rupee budget this month.')
 if(q.startsWith('remember ')){s.memory.push(q.slice(9));save();return say('I have made a note of that, '+who+'.')}
 if(/remember|memory|preferences/.test(q))return show(12,s.memory.join('. ')||'I have no saved notes yet.')
 if(/weather|news/.test(q)){let w=live?.find(a=>a.entity_id.startsWith('weather.'));if(w&&q.includes('weather'))return say('Your hub reports '+w.state+' and '+w.attributes.temperature+' degrees.');let news=q.includes('news');pop(news?'News':'Weather','<p><a target=_blank rel=noopener href="'+(news?'https://news.google.com/':'https://www.google.com/search?q=local+weather')+'">Open '+(news?'Google News':'local weather')+'</a></p>');return say('I have opened a link for you. I cannot read live updates here.')}
 let scene=Object.keys(scenes).find(x=>q.includes(x.toLowerCase()))
 if(/home status|house status|home report/.test(q))hObserve(hAction('home.status'),scheduled)
 if(/home status|house status|home report/.test(q))return live?say('Your hub reports '+live.filter(a=>a.state==='on').length+' active entities and '+live.filter(a=>a.state==='unavailable').length+' unavailable.'):demo([0,1,2,13].filter(i=>s.devices[i]).length+' lights are on, the front door is '+(s.devices[4]?'locked':'unlocked')+' and cooling is '+(s.devices[3]?'set to '+s.temp+' degrees.':'off.'))
 if(live){let hits=a=>q.includes(entityName(a).toLowerCase());if(live.some(hits)){hubView(0,hits);return say('I found a match. Please confirm the desired action on screen.')}if(scene)return say('Please use the exact name of a scene configured on your hub.')}
 if(!live&&scene){hObserve(hAction('scene',{scene}),scheduled);Object.assign(s.devices,scenes[scene][1]);render();return say(scene+', '+who+'. I have applied the scene in your demo home.')}
 let on=/\b(on|start|play|open|lock|enable)\b/.test(q),off=/\b(off|stop|pause|close|unlock|disable|shut)\b/.test(q),ids=/light|lamp/.test(q)?[/bed/.test(q)?1:/kitchen/.test(q)?2:/porch/.test(q)?13:/living/.test(q)?0:-1]:[/air condition|\bac\b|temperature|degrees/.test(q)?3:/door|lock/.test(q)?4:/music/.test(q)?5:/fan/.test(q)?6:/television|\btv\b/.test(q)?7:/curtain/.test(q)?8:/window/.test(q)?9:/pump/.test(q)?10:/sprinkler/.test(q)?11:/coffee/.test(q)?12:-2]
 if(ids[0]===-1)ids=[0,1,2,13]
 if(ids[0]>=0){let j=ids[0],i=groups.findIndex(g=>g.includes(j));if(live)return show(i,'Please select the device on your hub.')
 if(j===3&&(m=q.match(/\b(\d\d)\b/))){if(+m[1]<16||+m[1]>30)return say('Please choose between 16 and 30 degrees.');s.temp=+m[1];hObserve(hAction('ac.temperature',{room:'living room',celsius:s.temp}),scheduled);change(3,1);return demo('cooling is now set to '+s.temp+' degrees.')}
 if(j===4&&/open|close/.test(q))return show(2,'The demo door supports locking and unlocking only.')
 if((on||off)&&!(/\b(don.t|never|not)\b/.test(q))){if(on&&off)return say('Please give me one action at a time.');if(ids.length===1)hObserve(hControl(j,on),scheduled);ids.forEach(k=>change(k,on));return demo((ids.length>1?'all lights are ':'the '+devices[j].toLowerCase()+(/s$/.test(devices[j])?' are ':' is '))+(j===4?on?'locked':'unlocked':j===8||j===9?on?'open':'closed':on?'on':'off')+'.')}
 return show(i,j===3?'Demo cooling is set to '+s.temp+' degrees.':'Here is the demo status.')}
 let cat=[/lighting/,/climate|humidity|air quality/,/security|camera|motion/,/entertainment/,/appliance/,/safety|smoke|leak/,/energy|solar|electric/,/garden|tank|soil|irrigation/,/kitchen/].findIndex(x=>x.test(q))
 if(cat>=0)return show(cat,cat===6&&!live?'The demo shows 8.4 kilowatt hours today.':undefined)
 if(!scheduled&&q){
 hMiss(q)
 let near=similarLesson(phraseKey(q))
 if(near)return say('Did you mean “'+lessonLabel(near.target)+'”? Try saying it another way.')
 }
 if(model&&!scheduled)return chatAnswer(raw)
 say(instantLines[26])
}
initEngine();initSchedule();initHabits();render()
if(s.fullVoice && typeof Worker!=='undefined')loadNatural()
