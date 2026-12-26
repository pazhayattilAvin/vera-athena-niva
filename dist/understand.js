// Same tokenization, masking, TF-IDF and multinomial softmax as training/train.py.
const lexRE=new RegExp('\\b(?:'+Object.keys(intentModel.lex).sort((a,b)=>b.length-a.length).join('|')+')\\b','g')
function predictIntent(text){
 const {bias,features,classes,lex}=intentModel
 let words=(text.toLowerCase().replace(/['’]/g,'').replace(/%/g,' percent ').replace(/°/g,' degrees ').match(/[a-z]+|[0-9]+/g)||[]).join(' ').replace(lexRE,w=>lex[w]).replace(/\d+/g,'number').split(' ')
 let tf=new Map(),vec=[],norm=0,logits=bias.slice()
 function add(w){if(Object.hasOwn(features,w))tf.set(w,(tf.get(w)||0)+1)}
 words.forEach((w,i)=>{add(w);if(i)add(words[i-1]+' '+w)})
 for(let [k,n] of tf){let f=features[k],v=f[0]*(1+Math.log(n));norm+=v*v;vec.push([v,f])}
 for(let [v,f] of vec)for(let j=0;j<logits.length;j++)logits[j]+=v*f[j+1]/Math.sqrt(norm)
 let best=Math.max(...logits),p=logits.map(v=>Math.exp(v-best)),sum=p.reduce((a,b)=>a+b,0)
 return classes.map((label,i)=>({label,p:p[i]/sum})).sort((a,b)=>b.p-a.p)
}
const keys=Object.fromEntries(Object.entries(intentModel.values).map(([k,arr])=>[k,arr.map(v=>[normalize(v),v]).sort((a,b)=>b[0].length-a[0].length)]))
function slot(q,k){return keys[k]?.find(([w])=>(' '+q+' ').includes(' '+w+' '))?.[1]}
function rephrase(q){
 return asDigits(normalize(q)).replace(/\b(?:would you mind|could you kindly|would you be so kind as to|can you|could you|would you|kindly|for me|right now|pretty please|a bit|real quick)\b/g,' ')
 .replace(/\b(?:it is |its |it feels |feels )?(?:too dark|really dark|quite dark|pitch black|a little dark|dark in here|hard to see)\b/g,'turn on lights').replace(/\bmake (?:it|things) brighter\b/g,'turn on lights').replace(/\b(?:get some air going|start circulating air)\b/g,'turn on fan').replace(/\b(?:i want to |lets )?watch (?:tv|television)\b/g,'turn on tv')
 .replace(/\b(?:lounge room|sitting room|front room|drawing room|livingroom)\b/g,'living room').replace(/\b(?:master bedroom|master suite)\b/g,'main bedroom').replace(/\b(?:kids bedroom|childrens room)\b/g,'kids room').replace(/\b(?:bed room)\b/g,'bedroom')
 .replace(/\b(?:lamps?|bulbs?|lighting)\b/g,'lights').replace(/\b(?:air con|aircon|air conditioner|a c)\b/g,'ac').replace(/\b(?:t v|telly|television)\b/g,'tv').replace(/\bdrapes\b/g,'curtains').replace(/\bshades\b/g,'blinds')
 .replace(/\b(?:half an hour|half hour)\b/g,'30 minutes').replace(/\b(?:a quarter of an hour|a quarter hour)\b/g,'15 minutes').replace(/\b(?:an hour|1 hour)\b/g,'60 minutes').replace(/\bmins?\b/g,'minutes').replace(/\bper cent\b/g,'percent').replace(/\bhalfway\b/g,'50 percent').replace(/\b(?:a|one) minute\b/g,'1 minute')
 .replace(/\b(?:extinguish|deactivate|shut off|shut down|power down|cut out|cut power to|turn out|switch out|knock off)\b/g,'turn off').replace(/\b(?:activate|enable|power up|power on|fire up|flip on|switch on)\b/g,'turn on').replace(/\b(?:brighten up|illuminate)\b/g,'light up').replace(/\b(?:curtain|blind)\b/g,'$&s')
 .replace(/\b(?:chilly|warm|hot|cold) is it\b/g,'warm is it').replace(/\b(?:how many degrees|whats the temp)\b/g,'what is the temperature').replace(/\bhow damp\b/g,'how humid')
 .replace(/\b(?:grocery run|shopping basket)\b/g,'shopping list').replace(/\b(?:tunes|tracks)\b/g,'music').replace(/\b(?:jot down|toss|pop|throw|stick)\b/g,'add').replace(/\s+/g,' ').trim()
}
let pendingRoom=null
function understand(raw){
 let q=rephrase(raw)
 if(/\b(next week|next month|every day|every morning|every night)\b/.test(q)&&/\b(alarm|remind|reminder|wake|awake|get me up)\b/.test(q))return {message:'For a specific date or repeating schedule, please use Reminders or Routines.'}
 if(!q||/^(good morning|good night|movie time|leaving home|home status|help|commands|command library)$/.test(q)||/\b(?:budget|finance|remember|news|weather|spent|expense|log|drank|health|medication)\b/.test(q))return null
 let room=slot(q,'room'),item=slot(q,'item'),color=slot(q,'color'),audio=slot(q,'audio'),door=slot(q,'door'),period=slot(q,'period'),routine=slot(q,'routine'),task=slot(q,'task')
 let ranks=predictIntent(q),{label,p}=ranks[0],type=label.split('.')[0],n=Number(q.match(/\b\d+\b/)?.[0]),duration=Number(q.match(/\b(\d+) minutes?\b/)?.[1])
 let appliance=slot(q.replace(/\b(?:living room|bedroom)\b/g,' '),'device'),light=/\b(lights?|spotlights|brightness|dim|dark|glow|brighten|darken)\b/.test(q)
 let device=/\b(ceiling fan|fan|ac|tv|air cooler|humidifier|air purifier)\b/.test(q)?appliance:null
 let cover=slot(q,'device'),hasCover=['blinds','curtains'].includes(cover)
 let clock=q.match(/\b(\d{1,2})(?: (\d\d))? ?(am|pm)\b/)
 let time=clock&&+clock[1]>=1&&+clock[1]<=12&&+(clock[2]||0)<60?Number(clock[1])+(clock[2]&&clock[2]!=='00'?':'+clock[2]:'')+' '+clock[3].toUpperCase():null
 let action=(k,slots)=>({row:[raw,k,slots],p}),ask=message=>({message}),unclear=()=>ask('I’m not quite sure. Could you name the device and what you’d like me to do?')
 let roomNeeded=()=>{pendingRoom={q:raw,until:Date.now()+20000};return ask('Just to check, which room did you mean?')}
 let question=/^(is|are|did|do|has|was|were|how|what|whats|check|tell me if)\b/.test(q),off=/\b(off|out|kill|cut|dark|darken|stop|disable)\b/.test(q),on=/\b(on|light up|brighten|start|going)\b/.test(q)
 if(/\b(remind|reminder|nudge)\b/.test(q)){
 if(!time||duration)return null
 let work=task||q.replace(clock[0],'').replace(/^\s*(?:at\s+)?(?:(?:i need |create |set |give me )?(?:a )?reminder (?:for |to |about )?|(?:remind|nudge) me (?:to |about )?)/,'').replace(/^\s*(?:to|about)\s+/,'').replace(/\s*(?:at |for )?tomorrow\s*$/,'').replace(/\s+at\s*$/,'').trim()
 if(!work||/reminder|remind me/.test(work))return null
 return action('reminder.create',{time,task:work})
 }
 if(/\b(alarm|wake|awake|get me up)\b/.test(q)){
 if(!time)return duration?null:ask('What time should I use? Please include AM or PM and repeat the request.')
 if(/\b(cancel|delete|forget|clear|scrap|disable|remove|stop|anymore)\b/.test(q))return action('alarm.cancel',{time})
 if(question||p<.32||label!=='alarm.set')return ask('Would you like to set or cancel an alarm? Please include the time.')
 return action(label,{time})
 }
 if(/\b(chore|chores|task|to do)\b/.test(q)&&task)return action('chores.add',{task})
 if(item&&/\b(list|shopping|groceries|grocery|buy|need|pick up|pantry|supply|left|stock|any|have|low|add|drop)\b/.test(q)){
 if(/\b(remove|drop|cross|delete|take|off)\b/.test(q)&&!question)return action('shopping.remove',{item})
 if(question&&/\b(list|shopping|groceries|grocery)\b/.test(q))return action('shopping.check',{item})
 if(!question&&/\b(add|put|need|buy|pick up|include)\b/.test(q))return action('shopping.add',{item})
 if(type==='inventory'||label==='shopping.check')return action(label,{item})
 return ask('Would you like me to check the pantry or change your shopping list?')
 }
 if(door&&(/lock|secure|gate|status/.test(q))&&question)return action('lock.status',{door})
 if(period&&/\b(power|electricity|energy|consume|usage)\b/.test(q)&&slot(q,'device'))return action('energy.usage',{device:slot(q,'device'),period})
 if(routine&&/\b(mode|routine|scene)\b/.test(q)&&!question&&type==='routine')return action(label,{routine})
 if(duration&&!device&&!light&&!hasCover&&/\b(countdown|count down|timer|ping|alert|ring|let me know)\b/.test(q)&&!question&&duration<=1440)return action('timer.start',{minutes:duration})
 if(/\b(all|every|everything|whole house)\b/.test(q))return null
 if(!room&&((light&&(/\b(dim|glow|brighten|darken)\b/.test(q)||color||Number.isFinite(n)))||hasCover||audio||type==='vacuum'&&/vacuum|hoover/.test(q)))return roomNeeded()
 if(!room&&/\b(watch|lamp|lamps|bulbs?|dark|brighter|air going)\b/i.test(raw)&&/\b(tv|lights|fan)\b/.test(q))return roomNeeded()
 if(!room&&/\b(turn on lights|turn off lights)\b/.test(q)&&/\b(here|in the|in my)\b/.test(q))return roomNeeded()
 if(!room&&type==='sensor'&&p>.42&&/humid|warm|temperature|hot|cold|air quality|aqi/.test(q))return roomNeeded()
 if(!room&&/\b(fan|ac|tv|lights?|humidifier|purifier)\b/.test(q)&&!/^.*\b(all|every|everything)\b/.test(q)&&!/^((switch|turn|power) (on|off) (the )?(lights?|fan|tv|ac)|(lights?|fan|tv|ac) (on|off))$/.test(q)){
 if(/\b(lamp|lights?|fan|tv|ac|humidifier|purifier)\b/.test(q)&&!/(degrees|ac to|ac at)/.test(q))return roomNeeded()
 }
 if(!room)return null
 if(type==='sensor'&&p>.32&&/humidity|humid|muggy|air quality|aqi|clean.*air|temperature|warm|cold|hot|degrees/.test(q)&&!Number.isFinite(n))return action(label,{room})
 if(label==='vacuum.clean'&&p>.32&&/vacuum|robot|hoover/.test(q)&&!question&&!off)return action(label,{room})
 if(audio&&!question&&!off&&type==='media')return action('media.play',{room,audio})
 if(/\b(volume|speaker|sound)\b/.test(q)&&n>=0&&n<=100&&!question)return action('media.volume',{room,percent:n})
 if(light){
 if(/\b(too bright|too dim|too much light|too light)\b/.test(q))return ask('What brightness would you prefer? Please include the room and a percentage.')
 if(question)return ask('For a lighting status check, open Home and select Lighting.')
 if(color)return action('light.color',{room,color})
 if(duration)return ask('I can schedule a fan or TV shutoff. Timed lighting isn’t available yet.')
 if(n>=0&&n<=100)return action('light.brightness',{room,percent:n})
 if(/\b(dim|brightness)\b/.test(q)||Number.isFinite(n))return ask('Please give me the room and a brightness between zero and 100 percent.')
 if(off===on)return unclear()
 let dev=['ceiling lights','wall lights','spotlights'].includes(appliance)?appliance:'lights'
 if(p<.27||!['light','appliance'].includes(type))return unclear()
 return action(off?'light.off':'light.on',{room,device:dev})
 }
 if(hasCover||type==='cover'&&/daylight/.test(q)){
 if(question)return unclear()
 if(n>=0&&n<=100)return action('cover.position',{room,device:cover,percent:n})
 if(!['cover.open','cover.close'].includes(label)||p<.32||Number.isFinite(n))return unclear()
 return action(label,{room,device:hasCover?cover:'curtains'})
 }
 if((!device||device==='AC')&&(type==='ac'||/\b(ac|thermostat|degrees|temperature)\b/.test(q))&&Number.isFinite(n)&&!duration&&!question){
 if(n<16||n>30)return ask('Please repeat the room and a temperature between 16 and 30 degrees.')
 return action('ac.temperature',{room,celsius:n})
 }
 if(device){
 if(question||/\b(status|whether|still running)\b/.test(q))return action('appliance.status',{room,device})
 if(duration&&off&&duration<=1440)return action('appliance.off_after',{room,device,minutes:duration})
 if(/fan/.test(device)&&n>=1&&n<=5&&!duration)return action('fan.speed',{room,level:n})
 if(duration||Number.isFinite(n)||off===on||p<.25||type!=='appliance')return unclear()
 return action(off?'appliance.off':'appliance.on',{room,device})
 }
 return null
}
