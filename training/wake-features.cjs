const window={addEventListener(){}}
const fs=require('fs'),dir=process.argv[2],out={}
const S=eval(fs.readFileSync('dist/speaker.js','utf8')+';Speaker')
for(const f of fs.readdirSync(dir)){
 if(f.endsWith('.wav'))continue
 const b=fs.readFileSync(dir+'/'+f)
 const v=S.pattern(S.extract(new Float32Array(b.buffer,b.byteOffset,b.length/4)))
 if(v)out[f]=v
}
console.log(JSON.stringify(out))
