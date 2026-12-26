const window={addEventListener(){}}
const fs=require('fs'),S=eval(fs.readFileSync('dist/call-model.js','utf8')+';'+fs.readFileSync('dist/speaker.js','utf8')+';Speaker')
for(let [name,items] of Object.entries(JSON.parse(fs.readFileSync(0,'utf8')))){
 const scores=items.map(x=>S.match(x))
 console.log(name,items.length,scores.filter(x=>x.ok).length,scores.map(x=>[x.yes.toFixed(3),x.no.toFixed(3)]).sort().slice(0,10))
}
