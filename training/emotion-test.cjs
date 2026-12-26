const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let nodes={},durable=new Map()
let src=['commands','engine','console','model','understand','voices/samples','natural','voice','schedule','learn','habits','call-model','speaker','feeling-model','feelings','vera','wake'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;')
let test=`
;(async()=>{
 let now=+new Date(2026,10,2,7,55);Date.now=()=>now;s.muted=true


 const before=s.log.length,devices=JSON.stringify(s.devices)
 for(const [q,kind] of [
 ['I got the job','joy'],['I feel lonely','sadness'],['I miss my family','sadness'],['I feel stressed','worry'],['I am angry','frustration'],['I am so proud of myself','joy'],['I am not happy','unclear'],['I am happy but nervous','unclear'],['I feel embarrassed','regret'],['I feel grateful','warmth'],['I am shocked','surprise'],['I am having a terrible day','sadness'],['I finally completed my project','joy']]){
  await askVera('Hey Athena, '+q)
  console.log(q,reply)
  assert.equal(feelingThread?.kind,kind,q)
 }
 await askVera('I am nervous about my interview',false,true)
 await askVera('Make a plan',false,true);assert.match(reply,/interview question/)
 assert.equal(s.log.length,before);assert.equal(JSON.stringify(s.devices),devices)
 assert.equal(dataRows.filter(row=>handleFeeling(row[0])).length,0)
 for(const text of ['make coffee','set the AC to 24 degrees','when is my next meeting','what have you learned about me','set my usual temperature','turn on the bedroom lights','I want to watch TV','play happy music','remind me to be happy in 10 minutes','I am feeling cold turn on the fan','how are you','do the usual','what is my budget','add milk to my shopping list'])assert(!handleFeeling(text),text)
 now+=125000;assert(!handleFeeling('make a plan'))
 s.plainReplies=true;assert(!handleFeeling('I am sad'))
 console.log('Feelings, context, privacy, opt-out and command isolation passed')
})()
`
let context={console,assert,window:{addEventListener(){}},document:{querySelectorAll:()=>[],querySelector:k=>nodes[k]??={form:{q:{value:''}},setAttribute(){},close(){},showModal(){},addEventListener(){}},addEventListener(){},body:{append(){}}},localStorage:{getItem:k=>durable.get(k),setItem:(k,v)=>durable.set(k,v)},setInterval(){},setTimeout(){},clearTimeout(){},scrollTo(){}}
vm.runInNewContext(src+test,context).catch(err=>{console.error(err);process.exitCode=1})
