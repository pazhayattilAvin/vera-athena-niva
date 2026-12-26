// Match the fitted sklearn word + bigram TF-IDF transformation.
function feelingScores(text){
 const model=feelingModel
 const tokens=text.toLowerCase().replace(/['’]/g,'').match(/[a-z]+/g)||[]
 const counts=new Map()
 for(const [i,t] of tokens.entries()){
  for(const term of i?[t,tokens[i-1]+' '+t]:[t]){
   if(Object.hasOwn(model.features,term))counts.set(term,(counts.get(term)||0)+1)
  }
 }
 const v=model.bias.slice(),parts=[]
 let norm=0
 for(const [t,count] of counts){
  const row=model.features[t],weight=(1+Math.log(count))*row[0]
  norm+=weight*weight;parts.push([row,weight])
 }
 for(const [row,w] of parts)for(let j=0;j<v.length;j++)v[j]+=row[j+1]*w/Math.sqrt(norm)
 const high=Math.max(...v),prob=v.map(x=>Math.exp(x-high)),sum=prob.reduce((a,b)=>a+b)
 return model.labels.map((kind,i)=>({kind,score:prob[i]/sum})).sort((a,b)=>b.score-a.score)
}

// Keep a brief conversational thread in memory. No emotion profile or mood history.
let feelingThread=null
const feelingLines={
 joy:['That sounds like a win! What was the best part?','I’m glad to hear that, NAME. What made it special for you?'],
 worry:['That sounds like a lot to carry. What’s worrying you most?','Would it help to talk it through, NAME, or make a small plan?'],
 sadness:['I’m sorry, NAME. Want to tell me what happened?','That sounds hard. I’m here to listen if you’d like to say more.'],
 frustration:['That sounds frustrating. Do you want to vent or work out a next step?','What part of it got to you the most, NAME?'],
 regret:['That sounds uncomfortable. What do you wish had gone differently?','It can be hard to sit with that. Would you like to talk it through?'],
 warmth:['That sounds meaningful to you. What stood out?','I’m glad you shared that with me, NAME. Tell me more?'],
 surprise:['I didn’t see that coming. How did it feel?','What surprised you most, NAME?'],
 unclear:['How are you feeling about it?','What’s on your mind, NAME?']
}
function feelingPlan(q){
 if(/\b(interview|placement)\b/.test(q))return 'Let’s start with one interview question. What project are you most proud of, and why?'
 if(/\b(exam|test|semester|paper)\b/.test(q))return 'Pick one topic that feels difficult. What could you practise for the next ten minutes?'
 if(/\b(project|code|coding|build)\b/.test(q))return 'Let’s narrow it down. What’s the first part of the project that isn’t working as expected?'
 if(/\b(friend|family|partner)\b/.test(q))return 'What’s one thing you’d like them to understand? We can work on how to say it.'
 return 'Let’s start small. What’s one thing you can change today, even a little?'
}
function feelingReply(q){
 const text=q.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()
 const recent=feelingThread?.owner===s.name&&Date.now()<feelingThread.until?feelingThread:null
 const respond=(kind,line,subject=text)=>{
  feelingThread={owner:s.name,until:Date.now()+120000,kind,subject}
  return line||variation(feelingLines[kind]).replace('NAME',()=>s.name)
 }
 if(recent){
  if(/^(?:a quiet moment|quiet|silence|some quiet|just a quiet moment)$/.test(text)){feelingThread=null;return 'Of course. I’ll give you some space.'}
  if(/^(no|no thanks|not now|leave it|lets stop|change the subject)$/.test(text)){feelingThread=null;return 'Of course. We can leave it there.'}
  if(/^(yes|yeah|sure|talk|just listen|listen|i want to vent|let me vent|i want to talk|i just need to vent)$/.test(text))return respond(recent.kind,'I’m listening, '+s.name+'. What happened?',recent.subject)
  if(/^(a plan|plan|help me plan|make a (small )?plan|help me|what should i do|give me advice|what can i do|next step)$/.test(text))return respond(recent.kind,feelingPlan(recent.subject),recent.subject)
 }
 // Requests for actions, quoted instructions and questions about others stay in the command router.
 if(/^(?:remember|remind|teach|when i say|add|log|schedule|play|start|stop|set|turn|switch|show|tell|what|why|how|could|can|please|help|do|does|is|are|will|did|open|close|make|delete|cancel|create|find|explain|call|send|put|wake)\b/.test(text))return
 if(/\b(?:remind me|set (?:a|an|the|my)|turn (?:off|on)|switch (?:on|off)|make (?:me )?coffee|play (?:some |my )?(?:music|jazz)|shopping list|grocery list|schedule (?:a|my)|timer|alarm|minutes? from now)\b/.test(text))return
 if(/\b(?:kill myself|end my life|want to die|hurt myself|suicid\w*|take my own life)\b/.test(text))
  return 'I’m sorry you’re hurting. Are you safe right now? If you might act on this soon, contact local emergency services and ask someone you trust to stay with you.'
 const personal=/\b(?:i|im|ive|my|me|we|our|feeling|felt)\b/.test(text)
 const direct=/^(?:so |very |really |just )?(?:sad|happy|angry|upset|stressed|anxious|lonely|excited|nervous|exhausted|frustrated|worried|scared|tired|overwhelmed)(?: today| right now)?$/.test(text)
 if(!personal&&!direct&&!recent)return
 if(/^(?:i need you to|i want you to|i would like you to|i want to (?:watch|listen|play)|i need (?:a timer|an alarm|coffee)|my usual)\b/.test(text))return
 if(/^(?:my|our) (?:friend|brother|sister|mum|mom|dad|partner|student) (?:is|feels|was|seems|looks)\b/.test(text)&&!/\b(i|im|me)\b/.test(text))return 'How are you feeling about what they’re going through?'
 const explicit=/\b(?:i feel|im feeling|i am feeling|i felt|my mood|im having a|i had a|im so|i am so|i just|i finally)\b/.test(text)
 const [top]=feelingScores(q)
 const confident=top.score>=feelingModel.cut&&top.kind!=='neutral'
 const signals=[
  ['sadness',/\b(?:sad|lonely|heartbroken|unhappy|miserable|disappointed|devastated|feeling down|feel down|depressed|terrible day|bad day|rough day|awful day|giving up)\b/],
  ['worry',/\b(?:anxious|anxiety|worried|stressed|stressful|nervous|overwhelmed|afraid|terrified|panicking|scared)\b/],
  ['frustration',/\b(?:angry|annoyed|furious|frustrated|irritated|fed up|pissed off)\b/],
  ['regret',/\b(?:embarrassed|ashamed|guilty|regret)\b/],
  ['joy',/\b(?:happy|thrilled|excited|proud|overjoyed|delighted|amazing day)\b/],
  ['warmth',/\b(?:grateful|thankful|loved)\b/],
  ['surprise',/\b(?:surprised|shocked|astonished)\b/]
 ]
 const hits=signals.filter(([,re])=>re.test(text)).map(([kind])=>kind)
 const firstPerson=direct||/\b(?:im|ive|i|we|me|my day|feeling|it makes me)\b/.test(text)
 if(firstPerson&&/\b(?:not|never|no longer|dont feel|dont feel so|isnt|wasnt|arent) (?:really |very |that |so |too )?(?:happy|sad|excited|angry|nervous|scared|worried|anxious|lonely|okay|ok|fine|feeling well|feeling good)\b/.test(text))
  return respond('unclear','Thanks for telling me. How would you describe what you’re feeling?')
 if(firstPerson&&hits.length>1)return respond('unclear','It sounds like there’s more than one feeling there. Which one matters most right now?')
 if(firstPerson&&/\b(?:exhausted|tired|burnt out|burned out|drained)\b/.test(text))return respond('worry','It sounds like you could use a break. What’s been taking the most energy?')
 if(/\b(?:i failed|i didnt pass|i got rejected|i lost my job)\b/.test(text))return respond('sadness','I’m sorry, '+s.name+'. That’s a tough setback. Do you want to talk or make a plan?')
 if(firstPerson&&/\b(?:terrible|rough|bad|awful) day\b/.test(text))return respond('sadness','I’m sorry today was so hard, '+s.name+'. Want to talk about it or just have a quiet moment?')
 if(firstPerson&&/\b(?:stressed|anxious|worried|nervous)\b/.test(text)&&/\b(?:interview|exam|test|placement)\b/.test(text))
  return respond('worry','It’s understandable to feel nervous about the '+text.match(/\b(?:interview|exam|test|placement)\b/)[0]+'. Would you like to talk or make a plan?')
 const disclosure=firstPerson&&hits.length&&(/^(?:im|i am|i feel|i felt|ive been|i was|feeling|today im|today i|we are|it makes me)\b/.test(text)||direct)
 if(disclosure)return respond(hits[0])
 if(confident&&personal&&(!/\b(?:not|never|dont|isnt|didnt|wasnt|cant)\b/.test(text)||top.kind==='sadness')){
   if(top.kind==='joy'&&/project|exam|job|promotion|interview|won/.test(text))return respond('joy','Congratulations, '+s.name+'! What part are you proudest of?')
   return respond(top.kind)
 }
 if(recent&&/^(?:because|its (?:about|my)|my (?:job|work|family|exam|interview)|i couldnt|i didnt|i had|i was|they |he |she |work |school )/.test(text))
  return respond(recent.kind,'I hear you. What would make this a little easier right now?',text)
 if(explicit&&(/^(?:i feel|im feeling|i felt|i am feeling|my mood)\b/.test(text)||top.score>.43&&top.kind!=='neutral'))return respond('unclear')
}
function handleFeeling(q){
 if(s.plainReplies||!q||findRow(q))return false
 const answer=feelingReply(q)
 if(!answer){feelingThread=null;return false}
 topic=null;pendingRoom=null;offer=null
 reply=answer
 if($('#reply'))$('#reply').textContent=answer
 else toast(answer)
 speak(answer,feelingThread?.kind)
 return true
}
function feelingSettings(){
 return '<h3>Emotion-aware replies</h3>'+line('Adapt to my words',btn(sw(!s.plainReplies),'s.plainReplies=!s.plainReplies;feelingThread=null;save();aiPanel()'))+
 empty('English text and speech transcripts are analyzed in this browser. The model can misread tone. It keeps a short follow-up in memory for two minutes. Try “I’m nervous about my interview” and then “Make a plan”.')+
 '<details><summary>Training sources</summary><p>Adapted from <a href="https://github.com/facebookresearch/EmpatheticDialogues" target="_blank" rel="noopener">EmpatheticDialogues</a> by Rashkin et al. (CC BY-NC 4.0, noncommercial) and <a href="https://github.com/google-research/google-research/tree/master/goemotions" target="_blank" rel="noopener">GoEmotions</a> by Demszky et al. Labels were grouped for this classifier.</p></details>'
}
