const fs=require('fs'),vm=require('vm')
const source=['commands','engine','model','understand'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;')
const probes=[
['Can you kill the lamps in the master bedroom for me','light.off'],
['Brighten up my sitting room please','light.on'],
['Make the study glow blue','light.color'],
['Could you dim those kitchen bulbs to forty percent','light.brightness'],
['I want the lounge room aircon down to twenty three degrees','ac.temperature'],
['Turn the fan in my living room down to three','fan.speed'],
['Power up my bedroom telly','appliance.on'],
['Cut power to the kitchen fan','appliance.off'],
['Have the bedroom aircon shut down after half an hour','appliance.off_after'],
['Did I leave my living room telly running','appliance.status'],
['Pull back those study drapes','cover.open'],
['Lower my bedroom shades','cover.close'],
['Put the bedroom blinds halfway up','cover.position'],
['How hot is it in my kitchen today','sensor.temperature'],
['How damp is the guest room right now','sensor.humidity'],
['How clean is the air in my study','sensor.air_quality'],
['Would you send the robot to my dining room','vacuum.clean'],
['Put on some jazz for me in the bedroom','media.play'],
['Bring the living room speaker down to thirty percent','media.volume'],
['What was the power usage of my fridge yesterday','energy.usage'],
['Is our garage door secure','lock.status'],
['Do we have any butter in the pantry','inventory.check'],
['Toss milk onto my grocery list','shopping.add'],
['Can you take the coffee off my list','shopping.remove'],
['Did we put bread on the list','shopping.check'],
['Ping me in twelve minutes please','timer.start'],
['Could you get me up at six thirty AM tomorrow','alarm.set'],
['Scrap that alarm for 7 PM','alarm.cancel'],
['Nudge me to call the plumber at five PM','reminder.create'],
['Put wash the car on our chore list','chores.add'],
['Can you get the workout mode going','routine.run']]
vm.runInNewContext(source+`
let ok=0,base=0
for(let [q,k] of probes){let a=understand(q),pred=predictIntent(rephrase(q))[0];if(a?.row?.[1]===k)ok++;else console.log(q,rephrase(q),pred,a);if(pred.label===k)base++}
console.log({matched:ok,probes:probes.length,modelOnly:base});if(ok!==probes.length)throw Error('Paraphrase test failed')`,{console,probes})
vm.runInNewContext(source+`
let seen=0
for(let r of dataRows){
 let hit=findRow("Vera, "+r[0])
 if(JSON.stringify(hit)!==JSON.stringify(r))throw Error(r[0])
 seen++
}
console.log('Library matches',seen)
`,{console})
