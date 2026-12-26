const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let nodes={},durable=new Map()
let src=['commands','engine','console','model','understand','voices/samples','natural','voice','schedule','learn','habits','call-model','speaker','feeling-model','feelings','vera','wake'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;')
let test=`
;(async()=>{
 let now=+new Date(2026,10,2,7,55);Date.now=()=>now;s.muted=true
 let start=now,day=n=>{now=start+n*HDAY}
 let query=async q=>await askVera(q)
 await query('make coffee');await query('brew me a cup of coffee')
 assert.equal(hLoad().events.length,1)
 await askVera('Make coffee',true);await askVera('turn the kitchen lights on',true)
 assert.equal(hLoad().events.length,1)
 for(let i=0;i<3;i++){
 day(i);await query(['make coffee','brew me some coffee','make me a coffee'][i])
 now+=4*60000;await query('turn on kitchen lights')
 now+=30*60000;await query('set the bedroom ac to 23 degrees')
 }
 day(3)
 let a=hAnalyze();assert.equal(a.suggestion.x.k,'coffee.on');assert.equal(a.profiles.length,3)
 await query('make coffee');assert.equal(hAnalyze().suggestion.x.k,'light.on')
 hRun(false);assert(!hAnalyze().suggestion)
 await query('set my usual temperature');assert.match(reply,/23/)
 let before=hLoad().events.length;await query('pause habit learning');await query('turn off the bedroom lights')
 assert.equal(hLoad().events.length,before)
 await query('resume habit learning')
 for(let i=4;i<6;i++){
 day(i);await query('sunrise fuel');now+=30000;await query('make coffee')
 }
 assert.equal(hAnalyze().meanings[0].key,'sunrise fuel')
 day(6);s.devices[12]=0;await query('sunrise fuel');assert(offer);assert(!s.devices[12]);await query('yes');assert(s.devices[12])
 s.name='Test2';assert.equal(hLoad().events.length,0)
 s.name='Avin';assert(hLoad().events.length);live=[];assert.equal(hAnalyze().profiles.length,0);live=null
 day(7);let saved=hLoad().events.length;hAnalyze();assert.equal(hLoad().events.length,saved)
 assert.equal(hAnalyze().suggestion.x.k,'coffee.on');hRun(true);assert.equal(hLoad().events.length,saved+1)
 day(40);assert.equal(hAnalyze().profiles.length,0)
 day(41);await query('good night');assert(hLoad().events.length)
 console.log('Habit, sequence, correction, isolation, expiry and pause tests passed')
})()
`
let context={console,assert,window:{addEventListener(){}},document:{querySelectorAll:()=>[],querySelector:k=>nodes[k]??={form:{q:{value:''}},setAttribute(){},close(){},showModal(){},addEventListener(){}},addEventListener(){},body:{append(){}}},localStorage:{getItem:k=>durable.get(k),setItem:(k,v)=>durable.set(k,v)},setInterval(){},setTimeout(){},clearTimeout(){},scrollTo(){}}
vm.runInNewContext(src+test,context).catch(err=>{console.error(err);process.exitCode=1})
