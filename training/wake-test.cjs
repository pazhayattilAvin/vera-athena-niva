const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let nodes={},durable=new Map()
let src=['commands','engine','console','model','understand','voices/samples','natural','voice','schedule','learn','habits','call-model','speaker','feeling-model','feelings','vera','wake'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;')
let test=`
;(async()=>{
 let now=+new Date(2026,10,2,7,55);Date.now=()=>now;s.muted=true



 modal.append=()=>{};modal.open=true;s.consent=true
 openPractice();beginCalls()
 const hear=(text)=>{
   let r=practice.rec;r.onstart()
   const event={resultIndex:0,results:[Object.assign([{transcript:text}],{isFinal:true})]}
   r.onresult(event);r.onresult(event);r.onend()
   if(practice.running)timers.get(650)()
 }
 hear('turn on the kitchen lights')
 assert.equal(s.devices[2],0);assert.equal(practice.calls.length,0)
 beginCalls();practice.rec.onerror({error:'no-speech'});assert(!practice.running)
 beginCalls()
 for(const x of ['Adina','hey Adina!','Hello Athena','Hi a tina','Okay A Tina','adina','Hey Athena','Hello Tina','Good morning athena','Atina'])hear(x)
 assert.equal(practice.calls.length,10);assert(!practice.running)
 assert.deepEqual([...practice.chosen],['adina','a tina'])
 assert(!matchCall('Adina, make coffee'))
 redoCall();beginCalls();hear('adina')
 chooseCall(practice.options.indexOf('a tina'),false)
 saveCalls()
 assert.equal(matchCall('Hey Adina, dim them to 30%')[1],'dim them to 30%')
 assert(!matchCall('Tina'));assert(!matchCall('a tina'));assert(!matchCall('Adinas'))
 assert(!matchCall('I saw Adina today'))
 assert.equal(matchCall('Adina')[1],'');assert.equal(matchCall('Good afternoon Adina, brief me')[1],'brief me')
 assert.equal(matchCall('Athena, hello')[1],'hello')
 const lang=s.lang;s.lang='en-GB';assert(!matchCall('Adina'));s.lang=lang
 const owner=s.name;s.name='Guest';assert(!matchCall('Adina'));s.name=owner
 listen();rec.onstart()
 rec.onresult({resultIndex:0,results:[Object.assign([{transcript:'Adina, turn on the kitchen lights'}],{isFinal:true})]})
 assert(s.devices[2])
 openPractice();modal.open=true;beginCalls();let stale=practice.rec;endPractice();stale.onend()
 assert.equal(practice,null)
 console.log('Ten calls, duplicates, retries, disabled commands, manual review, real wake routing, isolation and teardown passed')
})()
`
const timers=new Map()
let context={console,assert,timers,SpeechSynthesisUtterance:class{},window:{
 SpeechRecognition:class{start(){} abort(){this.onend()}},
 speechSynthesis:{getVoices(){return []},cancel(){},speak(u){context.window.current=u}},
 addEventListener(){}},document:{querySelectorAll:()=>[],querySelector:k=>nodes[k]??={form:{q:{value:''}},setAttribute(){},close(){},showModal(){},addEventListener(){}},addEventListener(){},body:{append(){}}},localStorage:{getItem:k=>durable.get(k),setItem:(k,v)=>durable.set(k,v)},setInterval(){},setTimeout(fn,ms){timers.set(ms,fn);return ms},clearTimeout(ms){timers.delete(ms)},scrollTo(){}}
vm.runInNewContext(src+test,context).catch(err=>{console.error(err);process.exitCode=1})
