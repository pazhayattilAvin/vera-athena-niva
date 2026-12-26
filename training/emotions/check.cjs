// Compare exported JS inference with the saved held-out Python metrics.
const fs=require('fs'),assert=require('assert/strict')
const score=eval(fs.readFileSync('dist/feeling-model.js','utf8')+'\n'+fs.readFileSync('dist/feelings.js','utf8')+'\n;feelingScores')
const rows=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const metrics=JSON.parse(fs.readFileSync('training/emotions/results.json'))
for(const [name,cases] of [['mixed',rows],['dialogue_only',rows.filter(a=>a[2]==='dialogue')]]){
 const actual=metrics[name];let correct=0,n=0,hits=0
 for(const [t,y] of cases){
  const top=score(t)[0];if(top.kind===y)correct++
  if(top.kind!=='neutral'&&top.score>=metrics.threshold){n++;if(top.kind===y)hits++}
 }
 console.log(name,cases.length,correct,n,hits)
 assert.equal(correct,Math.round(actual.accuracy*actual.rows))
 assert.equal(n,actual.selected);assert.equal(hits,actual.selected_correct)
}
