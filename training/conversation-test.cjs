const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let nodes={},durable=new Map()
let src=['commands','engine','console','model','understand','voices/samples','natural','voice','schedule','learn','habits','call-model','speaker','feeling-model','feelings','vera','wake'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;')
let test=`
;(async()=>{
 let now=+new Date(2026,10,2,7,55);Date.now=()=>now;s.muted=true

 assert.equal('Hey Athena, dim it'.match(wakePattern)[1],'dim it')
 assert(!wakePattern.test('Vera, dim it'))
 assert(!wakePattern.test('Athenaeum'))
 async function send(q){await askVera(q);console.log(q,reply)}
 await send('Athena, turn on the bedroom light')
 await send('dim it to 30%')
 assert.equal(s.lab['bedroom · lights'].brightness,'30%')
 await send('same in the kitchen')
 assert.equal(s.lab['kitchen · lights'].brightness,'30%')
 await send('turn them off')
 assert.equal(s.devices[2],0)
 await send('are they on')
 assert.match(reply,/off/)
 now+=121000;await send('turn them on');assert.equal(s.devices[2],0)
 await send('Set the living room AC to 24 degrees')
 await send('two degrees cooler')
 assert.equal(s.temp,22)
 await send('how do I turn off the living room AC?');assert(s.devices[3])
 await send('turn on the kitchen lights')
 await send('do not turn them off');assert(s.devices[2])
 await send('turn them off');assert(s.devices[2])
 s.events=[{name:'Project review',start:now+60000,end:now+3600000}];await send('brief me');assert.match(reply,/Project review/);s.events=[]
 let calls=[]
 model={prompt:async q=>{calls.push(q);return 'Answer'}}
 await send('Athena, brief me');assert.match(reply,/upcoming/);modal.open=true;await toggleAI();await send('turn off the kitchen lights');assert(s.devices[2])
 await send('why?');assert.equal(calls.length,2)
 await send('exit chat');assert(!model&&!chatMode)
})()
`
let context={console,assert,window:{addEventListener(){}},document:{querySelectorAll:()=>[],querySelector:k=>nodes[k]??={form:{q:{value:''}},setAttribute(){},close(){},showModal(){},addEventListener(){}},addEventListener(){},body:{append(){}}},localStorage:{getItem:k=>durable.get(k),setItem:(k,v)=>durable.set(k,v)},setInterval(){},setTimeout(){},clearTimeout(){},scrollTo(){}}
vm.runInNewContext(src+test,context).catch(err=>{console.error(err);process.exitCode=1})
