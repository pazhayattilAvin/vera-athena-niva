let lastLine=''
function variation(lines){
 let choices=lines.filter(x=>x!==lastLine)
 return lastLine=choices[Math.floor(Math.random()*choices.length)]||lines[0]
}
function personality(){return s.style||'warm'}
function greeting(){
 if(personality()==='formal')return 'Yes, '+s.name+'? How may I help?'
 return variation([instantLines[2],instantLines[3],instantLines[4].replace('Avin',()=>s.name),instantLines[5].replace('Avin',()=>s.name)])
}
function playful(text){
 if(personality()==='formal')return text
 if(text.startsWith('In the demo home, ')){
 let phrase=text.slice(18)
 if(/lights are off/.test(phrase))return variation(['Lights out. ','All tucked in. '])+'In the demo home, '+phrase
 if(/lights are on/.test(phrase))return variation(['A little sunshine, coming up. ','Let there be light. '])+'In the demo home, '+phrase
 if(/is playing in/.test(phrase))return 'Good choice! In the demo home, '+phrase
 if(/cleaning cycle/.test(phrase))return 'The dust bunnies are on notice. In the demo home, '+phrase
 if(/AC is set/.test(phrase))return 'Comfort, coming right up. In the demo home, '+phrase
 }
 if(text.startsWith('Certainly. Your ')&&text.includes('timer has started'))return text.replace('Certainly.',variation(['On the clock!','And we’re off!','Timing it now.']))
 if(text.startsWith('Certainly. I have added'))return text.replace('Certainly. I have added',variation(['Consider it done. I’ve added','Got it! I’ve added','Of course. I’ve added']))
 if(text.startsWith('It is my pleasure'))return variation(['Anytime, '+s.name+'.','My pleasure, '+s.name+'.','You’re welcome, '+s.name+'.'])
 return text
}
function voiceControls(){
 return '<label>Personality<select onchange="s.style=this.value;save()"><option value="warm">Warm & playful</option><option value="formal" '+(personality()==='formal'?'selected':'')+'>Classic butler</option></select></label>'
}
function demoSpeech(){s.muted=false;save();topbar();hint('');speak(instantLines[0])}
function speak(text,tone='',preview){
 stopVoice()
 if(s.muted)return
 const id=speechID
 const warn=()=>{let msg='Speech unavailable. Check your device voices in Settings.';hint(msg);if($('#voiceNotice'))$('#voiceNotice').textContent=msg;else toast(msg)}
 let cleaned=text.replace(/₹\s*([\d.]+)/g,'$1 rupees').replace(/°C/g,' degrees Celsius').replace(/(\d)%/g,'$1 percent').replace(/\bAC\b/g,'A C').replace(/\bkWh\b/g,'kilowatt hours').replace(/ · /g,', ').replace(/\s+/g,' ').trim()
 talking=true;pauseMic();modeUI()
 function done(failed){
  if(id!==speechID||!talking)return
  talking=false;micUI();if(failed)warn();resume()
 }
 function fallback(line=cleaned){
 if(id!==speechID||!talking)return
 if(!synth||typeof SpeechSynthesisUtterance==='undefined')return done(true)
 loadVoices()
 const voice=voices.find(x=>x.voiceURI===s.voice)||voices[0]||null
 let lines=line.length<=180?[line]:line.match(/.+?(?:[.!?]+(?=\s|$)|$)/g)||[line]
 if(synth.paused)synth.resume()
 let i=0
 function next(){
 if(id!==speechID||!talking)return
 if(i>=lines.length)return done(false)
 let part=lines[i++].trim(),u=new SpeechSynthesisUtterance(part)
 u.voice=voice;u.lang=voice?.lang||s.lang;u.rate=s.rate*(['sadness','worry','regret','frustration'].includes(tone)?.94:tone==='joy'?1.04:1)
 let warm=personality()==='warm'
 u.pitch=voice&&/neural|natural|online/i.test(voice.name)?1:tone==='joy'?1.04:warm?1.015:1
 u.onend=()=>{if(i===lines.length)done(false);else setTimeout(next,warm?135:210)}
 u.onerror=()=>done(true)
 try{synth.speak(u)}catch{done(true)}
 }
 next()
 setTimeout(()=>{if(id===speechID&&talking){stopVoice();warn();micUI();resume()}},Math.max(6000,cleaned.length*140))
 }
 try{if(naturalSpeech(text,cleaned,tone,preview,id,done,fallback))return}catch{stopNatural()}
 fallback()
}
