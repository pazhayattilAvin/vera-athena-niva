const MIN=60000,localZone=Intl.DateTimeFormat().resolvedOptions().timeZone
const digits=n=>String(n).padStart(2,'0'),stamp=t=>{let d=new Date(t);return d.getFullYear()+'-'+digits(d.getMonth()+1)+'-'+digits(d.getDate())},hm=t=>{let d=new Date(t);return digits(d.getHours())+':'+digits(d.getMinutes())}
const clockAt=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',hour12:true}),dayAt=t=>new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}),shift=(t,n)=>{let d=new Date(t);d.setDate(d.getDate()+n);return +d},dayStart=t=>new Date(t).setHours(0,0,0,0)
let chosenDay=null,alertQueue=[],lastView='',editing=null
function initSchedule(){
 paths.Schedule='M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h2m4 0h2'
 s.events=JSON.parse(localStorage.getItem('vera-meetings')||'[]')
 window.addEventListener('storage',ev=>{if(ev.key==='vera-meetings'){s.events=JSON.parse(ev.newValue||'[]');if(page===4&&!modal.open)render();if($('#nextSlot'))$('#nextSlot').innerHTML=nextSlot()}})
 modal.addEventListener('close',()=>{let box=$('#meetingAlert');if(box)document.body.append(box)})
 setInterval(scheduleTick,2000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleTick()})
}
function storeEvents(){localStorage.setItem('vera-meetings',JSON.stringify(s.events))}
function ordered(){return [...s.events].sort((a,b)=>a.start-b.start)}
function nextMeet(now=Date.now()){return ordered().find(e=>e.end>now)}
function dayLabel(t){return stamp(t)===stamp(Date.now())?'Today':stamp(t)===stamp(shift(Date.now(),1))?'Tomorrow':dayAt(t)}
function nextSlot(){
 let e=nextMeet()
 return e?'<button class="upnext" onclick="chooseDate('+dayStart(e.start)+')">'+ic('Schedule')+'<b>'+(e.start<=Date.now()?'Now':'Up next')+'</b><span>'+esc(e.name)+'</span><small>'+dayLabel(e.start)+' · '+clockAt(e.start)+'</small></button>':''
}
function chooseDate(t){chosenDay=t;go(4)}
function monthWeek(){
 let base=chosenDay??Date.now(),first=shift(dayStart(base),-((new Date(base).getDay()+6)%7))
 return '<div class="row"><button aria-label="Previous week" class=round onclick="chooseDate('+shift(first,-7)+')">‹</button><b>'+new Date(base).toLocaleDateString('en-GB',{month:'long',year:'numeric'})+'</b><button aria-label="Next week" class=round onclick="chooseDate('+shift(first,7)+')">›</button></div><div class=week>'+Array.from({length:7},(_,i)=>{
 let t=shift(first,i),n=s.events.filter(e=>dayStart(e.start)===t).length
 return '<button aria-label="'+dayAt(t)+', '+n+' events" class="'+(chosenDay===t?'picked':dayStart(Date.now())===t?'current':'')+'" onclick="chooseDate('+t+')"><small>'+dayAt(t).slice(0,3)+'</small><strong>'+new Date(t).getDate()+'</strong><i class="'+(n?'has':'')+'"></i></button>'
 }).join('')+'</div>'
}
function agendaView(){
 let now=Date.now(),list=ordered().filter(e=>chosenDay==null?e.end>now:dayStart(e.start)===chosenDay)
 let prompt='Schedule a team meeting tomorrow at 3 PM for 45 minutes and remind me 10 minutes before'
 return '<section class=planner><div class="row wrap"><div><h2>Schedule</h2><small>'+esc(localZone)+' · This browser</small></div>'+btn('+ New event','eventForm()','primary')+'</div><form class="quick" onsubmit="event.preventDefault();quickPlan(this.phrase.value)">'+ic('Assistant')+'<input required name=phrase aria-label="Schedule with Vera" placeholder="Team meeting tomorrow at 3 PM"><button class=primary>Plan</button></form><div class=plannerGrid><div><article>'+monthWeek()+'<div class="flex wrap">'+btn('Today','chooseDate(dayStart(Date.now()))')+btn('Upcoming','chooseDate(null)',chosenDay===null?'primary':'pill')+'</div></article><article><h3>Meeting alerts</h3><p>Vera announces events while this tab is active. For alerts after closing Vera, save a copy to your calendar and check its notifications.</p>'+notifyButton()+'</article></div><article><div class="row wrap"><h3>'+(chosenDay===null?'Upcoming events':dayAt(chosenDay))+'</h3><small>'+list.length+' scheduled</small></div>'+(list.length?list.map(eventCard).join(''):'<div class=free>'+ic('Schedule')+'<h3>No events scheduled</h3><p>Try typing or saying “Athena, '+prompt.toLowerCase()+'.”</p>'+btn('Find a free 30 minutes','freeSlot()')+'</div>')+'</article></div></section>'
}
function eventCard(e){
 let id=e.id,ended=e.end<=Date.now(),now=!ended&&e.start<=Date.now()
 return '<div class=event><small>'+(chosenDay==null?dayLabel(e.start)+' · ':'')+clockAt(e.start)+' – '+clockAt(e.end)+(now?' · In progress':ended?' · Ended':'')+'</small><h3>'+esc(e.name)+'</h3><small>'+esc(e.place)+(e.place?' · ':'')+(e.lead?e.lead+' min before + at start':'At start')+'</small><div class="flex wrap">'+joinButton(e)+(!ended?btn('Edit',"eventForm('"+id+"')"):'')+btn('Calendar copy',"copyEvent('"+id+"')")+btn('Remove',"removeEvent('"+id+"')",'link')+'</div></div>'
}
function notifyButton(){return !('Notification' in window)?'<small>Desktop notifications unavailable</small>':Notification.permission==='granted'?'<small>Desktop alerts enabled</small>':Notification.permission==='denied'?'<small>Notifications blocked in browser settings</small>':btn('Enable desktop alerts','allowAlerts()')}
async function allowAlerts(){try{await Notification.requestPermission();render()}catch{toast('Notifications unavailable in this browser.')}}
function conflict(start,end,id){return ordered().find(e=>e.id!==id&&start<e.end&&e.start<end)}
function freeTime(t,dur=30){
 let start=Math.max(new Date(t).setHours(9,0,0,0),Math.ceil((Date.now()+MIN)/(15*MIN))*15*MIN)
 for(let e of ordered())if(e.start<start+dur*MIN&&e.end>start)start=e.end
 return start
}
function freeSlot(){let t=freeTime(chosenDay??Date.now());eventForm(null,{start:t})}
function eventForm(id=null,draft={}){
 let e=s.events.find(x=>x.id===id)||draft
 editing=id
 let t=e.start??freeTime(chosenDay??Date.now()),dur=e.duration||Math.round((e.end-e.start)/MIN)||30
 pop(id?'Edit event':'New event','<form id=eventEditor onsubmit="event.preventDefault();commitEvent(this)"><label>Title<input required name=subject maxlength=120 placeholder="Team meeting" value="'+esc(e.name)+'"></label><div class=duo><label>Date<input required type=date name=day value="'+stamp(t)+'"></label><label>Time<input required type=time name=hour value="'+(e.askTime?'':hm(t))+'"></label></div><div class=duo><label>Length (min)<input name=duration type=number required min=1 max=1440 value="'+dur+'"></label><label>Remind before (min)<input name=lead type=number required min=0 max=10080 value="'+(e.lead??15)+'"></label></div><label>Place or meeting link<input name=place maxlength=500 value="'+esc(e.place)+'" placeholder="Office or video link"></label><small>'+esc(localZone)+' · Also alerts at start. Saved on this browser.</small><p id=planNote role=status></p><button class=primary>Save event</button></form>')
 $('#eventEditor').oninput=eventCheck;eventCheck()
}
function detailsOf(f){
 let start=+new Date(f.day.value+'T'+f.hour.value)
 return {name:f.subject.value.trim(),place:f.place.value.trim(),start,end:start+Number(f.duration.value)*MIN,lead:Number(f.lead.value)}
}
function eventCheck(){
 let e=detailsOf($('#eventEditor')),c=conflict(e.start,e.end,editing)
 $('#planNote').textContent=!isFinite(e.start)?'Choose a start time.':e.start<=Date.now()?'Choose a future start time.':c?'Overlaps with '+c.name+' at '+clockAt(c.start)+'.':e.lead&&e.start-e.lead*MIN<=Date.now()?'The advance reminder will appear immediately.':''
}
function commitEvent(f){
 let e=detailsOf(f)
 if(!e.name||!(e.start>Date.now())||!isFinite(e.end)){eventCheck();if(!e.name)$('#planNote').textContent='Enter a title.';return}
 if(conflict(e.start,e.end,editing)&&!confirm('This overlaps another event. Save both?'))return
 e.id=editing||crypto.randomUUID();if(alertQueue.some(a=>a.id===e.id)){alertQueue=alertQueue.filter(a=>a.id!==e.id);showEventAlert()}
 s.events=s.events.filter(x=>x.id!==e.id);s.events.push(e);storeEvents();log('Scheduled · '+e.name+' · '+date(e.start));chosenDay=dayStart(e.start);modal.close();render()
 say('You’re scheduled for '+e.name+' on '+dayAt(e.start)+' at '+clockAt(e.start)+'.')
 if(page!==4)toast('Saved. Open Schedule for calendar export.')
}
function removeEvent(id){
 if(!confirm('Remove this event and its Vera alerts? Calendar copies stay unchanged.'))return
 s.events=s.events.filter(e=>e.id!==id);if(alertQueue.some(a=>a.id===id)){alertQueue=alertQueue.filter(a=>a.id!==id);showEventAlert()}storeEvents();render();toast('Event removed')
}
function quickPlan(t){askVera('schedule '+t.trim().replace(/^schedule\s+/i,''))}
const dayNames=['sunday','monday','tuesday','wednesday','thursday','friday','saturday']
function requestDate(q){
 let today=dayStart(Date.now()),d=q.match(/\b(\d{4}-\d\d-\d\d)\b/)
 if(d)return +new Date(d[1]+'T00:00')
 if(/\btomorrow\b/.test(q))return shift(today,1)
 if(/\btoday\b/.test(q))return today
 let i=dayNames.findIndex(x=>q.includes(x))
 if(i!==-1){let diff=(i-new Date().getDay()+7)%7;return shift(today,diff||(/next/.test(q)?7:0))}
 return null
}
function parsePlan(q){
 let d=requestDate(q),text=asDigits(q.replace(/([ap])\.m\.?/g,'$1m').replace(/\bnoon\b/g,'12 pm').replace(/\bmidnight\b/g,'12 am').replace(/\bhalf an hour\b/g,'30 minutes').replace(/\ban hour\b/g,'1 hour'))
 let lead=15,duration=30
 text=text.replace(/(?:and )?(?:remind me |alert me )?(\d+) (min(?:ute)?s?|hours?) (?:before(?:hand)?|early|in advance)/,(m,n,u)=>{lead=+n*(u.startsWith('h')?60:1);return ''}).replace(/\bfor (\d+) (min(?:ute)?s?|hours?)\b/,(m,n,u)=>{duration=+n*(u.startsWith('h')?60:1);return ''})
 let m=text.match(/\b(?:at |from |for )?(\d{1,2})(?:[: ](\d{2}))?\s*([ap])\.?m\.?\b/)||text.match(/\b(?:at |from |for )?(\d{1,2}):(\d\d)\b/),start=d??dayStart(Date.now()),askTime=true
 if(m&&+m[1]<(m[3]?13:24)&&+(m[2]||0)<60){
 let h=m[3]?+m[1]%12+(m[3]==='p'?12:0):+m[1]
 start=new Date(start).setHours(h,+(m[2]||0),0,0)
 if(d==null&&start<=Date.now())start=shift(start,1)
 text=text.replace(m[0],'');askTime=false
 }
 let relative=text.match(/\bin (\d+) (minutes?|hours?)\b/)
 if(relative&&!m&&+relative[1]>0){start=Math.ceil(Date.now()/MIN)*MIN+MIN*(+relative[1])*(relative[2].startsWith('h')?60:1);text=text.replace(relative[0],'');askTime=false}
 let name=text.replace(/\b(?:on )?(?:today|tomorrow|(?:next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|\d{4}-\d\d-\d\d)\b/g,'').replace(/^(?:can you |could you |i need to |i have |i have a |i’ve got )?/,'').replace(/^(?:schedule|book|arrange|add|set up|create|plan|remind me (?:of|about|to))\s*/,'').replace(/^(?:a |an |my |the )/,'').replace(/\s*(?:to my (?:calendar|schedule)|called |titled )/g,' ').replace(/[, .]+$/,'').replace(/\s+/g,' ').trim()
 return {name:name.charAt(0).toUpperCase()+name.slice(1),start,duration,lead,askTime}
}
function scheduleRequest(q){
 if(!/\b(meetings?|appointments?|schedule|calendar|agenda|events?|classes|interview|plan my day|free slot|free time|what.s next|up next|set up a call|book a call)\b/.test(q))return false
 if(/^(?:schedule )?.*(switch off|turn off|lamp|lights|appliance|curtains|sprinkler|fan off|tv off)\b/.test(q)&&!/meeting|calendar/.test(q))return false
 let d=requestDate(q)
 if(/\b(cancel|remove|delete|move|reschedule|edit|change|don.t|do not)\b/.test(q)){chooseDate(d);say('Select the event to edit or remove it.');return true}
 if(/\b(free slot|free time|am i free)\b/.test(q)){let t=freeTime(d??Date.now());say('I found 30 minutes on '+dayAt(t)+' at '+clockAt(t)+'.');eventForm(null,{start:t});return true}
 if(/^(?:what|when|show|read|list|tell|do i|any|how many|give me|whens|is there|check|open|view|up next|plan my day|my next|next meeting)/.test(q)||/^(?:my )?(?:schedule|calendar|agenda|meetings?|events?)(?: today| tomorrow)?$/.test(q)){
 let list=ordered().filter(e=>e.end>Date.now()&&(d===null||dayStart(e.start)===d))
 let next=/next|when/.test(q)
 if(/\bmeetings?\b/.test(q)){
 let meetings=list.filter(e=>/\b(meetings?|call|conference|standup|sync|review)\b/i.test(e.name)||joinButton(e))
 if(meetings.length)list=meetings
 }
 let withName=q.match(/\bwith (.+?)(?: today| tomorrow| on |$)/)
 if(withName)list=list.filter(e=>e.name.toLowerCase().includes(withName[1]))
 if(!next)chooseDate(d)
 say(!list.length?'I have no upcoming events for you'+(d!==null?' on '+dayAt(d):'')+'.':(next?'Next on your schedule. ':'You have '+list.length+' upcoming '+(list.length===1?'event. ':'events. '))+list.slice(0,next?1:4).map(e=>e.name+', '+dayLabel(e.start)+' at '+clockAt(e.start)).join('. ')+'.')
 return true
 }
 let draft=parsePlan(q);if(!isFinite(draft.start)){draft.start=Date.now();draft.askTime=true}
 say(draft.askTime?'Please choose the date and time, then save your event.':'I’ve prepared the event for '+dayAt(draft.start)+' at '+clockAt(draft.start)+'. Review it and tap Save event.')
 eventForm(null,draft);return true
}
function joinButton(e){try{let u=new URL(e.place);if(u.protocol==='https:')return '<a class=pill rel="noopener noreferrer" target=_blank href="'+esc(u.href)+'">Join meeting</a>'}catch{}return ''}
function scheduleTick(){
 const now=Date.now(),dayKey=stamp(now)+'-'+Math.floor(now/MIN)
 let dirty=false
 for(let e of ordered()){
 if(e.end<=now)continue
 let phase=!e.started&&now>=e.start?'start':e.snooze&&now>=e.snooze?'snooze':e.lead&&!e.early&&now>=e.start-e.lead*MIN&&now<e.start?'soon':''
 if(!phase)continue
 if(phase==='start')e.started=true
 e.early=true;e.snooze=0;dirty=true
 alertQueue=alertQueue.filter(a=>a.id!==e.id)
 let mins=Math.ceil((e.start-now)/MIN)
 let text=e.name+(mins>90?' starts '+dayLabel(e.start).toLowerCase()+' at '+clockAt(e.start):mins>0?' starts in '+mins+' minute'+(mins===1?'':'s')+' at '+clockAt(e.start):now<e.start+MIN?' starts now':' is in progress')+'.'
 alertQueue.push({id:e.id,text})
 if('Notification' in window&&Notification.permission==='granted')try{new Notification('Vera · Schedule',{body:text,tag:e.id})}catch{}
 }
 if(dirty){storeEvents();showEventAlert()}
 if(lastView!==dayKey){
 lastView=dayKey
 if($('#nextSlot'))$('#nextSlot').innerHTML=nextSlot()
 if(page===4&&!modal.open&&!$('.quick input')?.value&&document.activeElement?.tagName!=='INPUT')render()
 }
}
function showEventAlert(){
 let box=$('#meetingAlert'),a=alertQueue[0];document.body.append(box)
 if(!a){box.hidden=true;return}
 let e=s.events.find(x=>x.id===a.id)
 if(!e){alertQueue.shift();return showEventAlert()}
 box.hidden=false;box.innerHTML='<b>Vera · Meeting reminder</b><p>'+esc(a.text)+'</p><div class="flex wrap">'+joinButton(e)+(e.end>Date.now()+5*MIN?btn('Snooze 5 min','dismissAlert(true)'):'')+btn('Dismiss','dismissAlert(false)','primary')+'</div>'
 if(modal.open)modal.append(box)
 say(a.text)
}
function dismissAlert(snooze){
 let a=alertQueue.shift(),e=s.events.find(x=>x.id===a.id)
 if(snooze&&e){e.snooze=Date.now()+5*MIN;storeEvents()}
 stopVoice();resume();showEventAlert()
}
function utc(t){return new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'}
function icsText(t){return t.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&')}
function icsLine(line){
 let out='',n=0,enc=new TextEncoder()
 for(let c of line){let count=enc.encode(c).length;if(n+count>74){out+='\r\n ';n=1}out+=c;n+=count}return out
}
function calendarData(e){
 let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vera Athena Niva//Schedule//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+e.id+'@vera.local','DTSTAMP:'+utc(Date.now()),'DTSTART:'+utc(e.start),'DTEND:'+utc(e.end),'SUMMARY:'+icsText(e.name),'LOCATION:'+icsText(e.place)]
 for(let lead of e.lead?[e.lead,0]:[0])lines.push('BEGIN:VALARM','TRIGGER:'+(lead?'-PT'+lead+'M':'PT0S'),'ACTION:DISPLAY','DESCRIPTION:'+icsText(e.name),'END:VALARM')
 return [...lines,'END:VEVENT','END:VCALENDAR',''].map(icsLine).join('\r\n')
}
function downloadEvent(id){
 let e=s.events.find(x=>x.id===id),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([calendarData(e)],{type:'text/calendar;charset=utf-8'}));a.download='Vera-'+stamp(e.start)+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function copyEvent(id){
 let e=s.events.find(x=>x.id===id)
 let url='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:e.name,dates:utc(e.start)+'/'+utc(e.end),location:e.place})
 pop('Calendar copy',empty(esc(e.name)+' · '+date(e.start))+'<div class=stack>'+btn('Download calendar file (.ics)',"downloadEvent('"+id+"')",'primary')+'<a class=pill href="'+esc(url)+'" target=_blank rel="noopener noreferrer">Open in Google Calendar</a></div>'+empty('Import the file or save the Google Calendar draft. Check the alerts in your calendar app. The file includes your reminder settings. Copies do not sync with later edits.'))
}
