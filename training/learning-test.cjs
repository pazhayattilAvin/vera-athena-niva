const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
let src=['commands','engine','model','understand','learn'].map(x=>fs.readFileSync('dist/'+x+'.js','utf8')).join('\n;')
vm.runInNewContext(src+`
let s={name:'Avin',devices:[],list:[],food:[]},live=null,output='',say=t=>output=t,save=()=>{},change=(i,v)=>s.devices[i]=+v,render=()=>{},log=()=>{}
for(let q of ['make coffee','brew a coffee','could you prepare my coffee','make me some hot coffee','switch on the coffee maker','brew a pot of coffee','make me an espresso'])assert.equal(coffeeIntent(q),'coffee.on',q)
for(let q of ['cancel the coffee','how to make coffee','is my coffee machine on','no coffee','turn off the coffee maker','buy coffee','do we have any coffee','remind me to make coffee','schedule coffee tomorrow','I want a coffee table','add coffee to the list','never make me coffee','make tea and coffee','make a coffee cake'])assert.notEqual(coffeeIntent(q),'coffee.on',q)
coffeeRequest('make coffee');assert(s.devices[12])
coffeeRequest('turn my coffee maker off');assert(!s.devices[12])
coffeeRequest('buy coffee');assert.deepEqual([...s.list],['coffee']);assert(!s.devices[12])
assert(saveLesson('morning fuel',coffeeExamples[0]))
assert(teachRequest('could you morning fuel please'));assert(s.devices[12])
assert(similarLesson('my morning fuel time'))
s.name='Other';assert(!teachRequest('morning fuel'))
s.name='Avin'
let target
teachForm=(q,row)=>target=[q,row]
teachRequest('when i say morning fuel, make coffee');assert.equal(target[1][1],'coffee.on')
let hub='https://home.test',posted=0,approved=false,confirm=()=>approved,entityName=a=>a.entity_id,api=async (path,data)=>{if(data){assert.equal(path,'services/switch/turn_on');posted++}return {state:'on',entity_id:'switch.brewer'}}
live=[{entity_id:'switch.brewer',state:'off'}];s.coffeeLink={host:hub,id:'switch.brewer'}
;(async()=>{await coffeeAction('coffee.on');assert.equal(posted,0);approved=true;await coffeeAction('coffee.on');assert.equal(posted,1);console.log('Coffee, personal learning, profile isolation and simulated hub passed')})()
`,{console,assert})
