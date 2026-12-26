"""Run from project root with python training/train.py input.csv. Requires scikit-learn and numpy."""
import sys, csv, json, re, random
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score

data=list(csv.DictReader(open(sys.argv[1],encoding="utf-8-sig")))
def clean(t):
    return ' '.join(re.findall('[a-z]+|[0-9]+',t.lower().replace("'",'').replace('%',' percent ').replace('°',' degrees ')))
def split(k):
    part=[r for r in data if r['split']==k]
    return [clean(r['text']) for r in part], [r['intent'] for r in part]
x,y=split('train')
vx,vy=split('validation')
tx,ty=split('test')
assert not set(x)&set(tx)
rng=random.Random(72)
extras={
'light.on':['light up ROOM','brighten up ROOM','bring up the lights in ROOM','get the lamps on in ROOM','illuminate ROOM','ROOM needs some light'],
'light.off':['kill the lights in ROOM','darken ROOM','cut the lights in ROOM','lights out in ROOM','make ROOM dark','shut down the ROOM lights'],
'light.brightness':['dim ROOM lights to NUM percent','raise the brightness in ROOM to NUM','set ROOM brightness to NUM percent'],
'light.color':['paint ROOM in COLOR light','give ROOM a COLOR glow','turn the ROOM lights COLOR'],
'ac.temperature':['cool ROOM down to NUM','bring ROOM to NUM degrees','set ROOM thermostat to NUM','ROOM AC to NUM degrees'],
'appliance.on':['power up ROOM DEVICE','get ROOM DEVICE going','start the DEVICE in ROOM','fire up ROOM DEVICE'],
'appliance.off':['shut down the ROOM DEVICE','stop the DEVICE in ROOM','power down ROOM DEVICE','kill the ROOM DEVICE'],
'appliance.status':['is the ROOM DEVICE on','is the DEVICE off in ROOM','check if ROOM DEVICE is still on','check the ROOM DEVICE status'],
'appliance.off_after':['stop ROOM DEVICE after NUM minutes','shut down the DEVICE in ROOM in NUM minutes'],
'fan.speed':['bump the ROOM fan to NUM','ROOM fan level NUM'],
'cover.open':['let some daylight into ROOM','pull back the ROOM curtains','raise the blinds in ROOM'],
'cover.close':['draw the curtains in ROOM','lower the ROOM blinds','shut ROOM curtains'],
'cover.position':['move ROOM blinds to NUM percent','raise ROOM curtains NUM percent'],
'lock.status':['is the front door secure','check the back door lock'],
'media.play':['let me hear jazz in ROOM','put some jazz on in ROOM','play music in ROOM'],
'media.volume':['lower ROOM volume to NUM','set ROOM sound to NUM percent'],
'vacuum.clean':['send the robot to ROOM','hoover ROOM','get the vacuum going in ROOM'],
'timer.start':['count down NUM minutes','start a NUM minute countdown','ping me in NUM minutes'],
'alarm.cancel':['scrap my NUM am alarm','remove my alarm at NUM pm'],
'alarm.set':['get me up at NUM am','wake me at NUM pm'],
'chores.add':['add TASK to my chores','put TASK on the chore list'],
'reminder.create':['at NUM pm nudge me to TASK','at NUM pm remind me about TASK'],
'inventory.check':['any ITEM in the pantry','got any ITEM left','are we low on ITEM'],
'shopping.add':['put ITEM on my shopping list','pick up ITEM','we need to buy ITEM','add ITEM to groceries'],
'shopping.remove':['take ITEM off the list','drop ITEM from my groceries'],
'shopping.check':['is ITEM on the list','did we add ITEM to groceries'],
'sensor.temperature':['how warm is ROOM','how hot is it in ROOM','how cold is ROOM'],
'sensor.air_quality':['how clean is the air in ROOM','check ROOM AQI'],
'sensor.humidity':['how humid is ROOM','is it muggy in ROOM'],
'energy.usage':['what did the fridge consume yesterday','power used by the fridge today'],
'routine.run':['activate the bedtime scene','begin reading mode','start workout mode']}
values={}
for r in data:
    if r['split']=='train':
        for k,v in json.loads(r['slots']).items():
            values.setdefault(k,set()).add(str(v))
values={k:sorted(v) for k,v in values.items()}
for label,templates in extras.items():
    for template in templates:
        for _ in range(12):
            raw=template.replace('NUM',str(rng.randint(1,50))).replace('DEVICE',rng.choice(['fan','TV','humidifier','air cooler','AC','air purifier']))
            for name in ['room','color','item','task']:
                raw=raw.replace(name.upper(),rng.choice(values[name]))
            x.append(clean(raw));y.append(label)
# Additional appliance examples based on the user's coffee request.
coffee={
'coffee.on':['make coffee','brew coffee','make me some coffee','make a cup of coffee','get my coffee ready','prepare my coffee','start brewing coffee','brew me a cup of coffee','put the coffee on','turn on the coffee maker','switch the coffee machine on','power up my coffee maker','start the coffee maker','start the coffee machine','turn on my espresso machine','make an espresso','brew my morning coffee','prepare a pot of coffee','start a pot of coffee'],
'coffee.off':['turn off the coffee maker','power down my coffee machine','stop my coffee maker','switch the coffee maker off','stop brewing coffee','shut off the espresso machine','switch off the coffee machine','turn the coffee machine off','stop the coffee machine'],
'coffee.status':['is the coffee maker on','is the coffee machine off','check my coffee maker','is coffee brewing','is my coffee ready','is the coffee machine running','coffee maker status','did i leave the coffee maker on','is the coffee maker off'],
'inventory.check':['is there any coffee left','do we still have coffee beans','check the pantry for coffee','have we got enough coffee'],
'shopping.add':['buy more coffee','put coffee beans on my list','pick up coffee beans'],
}
for label,examples in coffee.items():
    for phrase in examples:
        for prefix in ['', 'please ', 'could you ', 'vera ']:
            t=clean(prefix+phrase)
            if t not in x and t not in vx and t not in tx:x.append(t);y.append(label)
# Replace variable vocabulary with typed symbols to reduce dependence on particular names.
lex={clean(v):'slot'+k for k in ['task','audio','color','item','room'] for v in values[k]}
lex.pop('coffee',None)
rx=re.compile(r'\b(?:'+'|'.join(sorted(lex,key=len,reverse=True))+r')\b')
def mask(t):
    t=rx.sub(lambda m:lex[m[0]],t)
    return re.sub(r'\d+', 'number',t)
x=list(map(mask,x));vx=list(map(mask,vx));tx=list(map(mask,tx))
vec=TfidfVectorizer(token_pattern=r'\b\w+\b',ngram_range=(1,2),min_df=2,sublinear_tf=True)
X=vec.fit_transform(x)
best=None
for c in [6,24]:
    clf=LogisticRegression(C=c,max_iter=300,tol=1e-6).fit(X,y)
    pred=clf.predict_proba(vec.transform(vx))
    score=(accuracy_score(vy,clf.classes_[pred.argmax(1)]),-np.mean(-np.log(pred[np.arange(len(vy)),np.searchsorted(clf.classes_,vy)])))
    if best is None or score>best[0]:best=score,clf
score,clf=best
for a,b,c in sorted(set(zip(vx,vy,clf.predict(vec.transform(vx))))):
    if b!=c:print(a,b,c)
pred=clf.predict(vec.transform(tx))
report=dict(algorithm='TF-IDF unigrams and bigrams + multinomial logistic regression',train=8000,augmentation=len(x)-8000,validation=1000,test=1000,labels=len(clf.classes_),C=clf.C,validation_accuracy=score[0],test_accuracy=accuracy_score(ty,pred),test_macro_f1=f1_score(ty,pred,average='macro'),features=X.shape[1])
print(report)
model=dict(lex=lex,classes=clf.classes_.tolist(),bias=clf.intercept_.round(6).tolist(),features={k:[round(vec.idf_[j],5),*clf.coef_[:,j].round(5).tolist()] for k,j in vec.vocabulary_.items()},values=values)
Path('dist/model.js').write_text('const intentModel='+json.dumps(model,separators=(',',':'))+';\n')
Path('training/metrics.json').write_text(json.dumps(report,indent=2))
