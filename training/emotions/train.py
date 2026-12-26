"""python training/emotions/train.py /path/to/data from repository root."""
import re,sys,json,pathlib,collections
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score,f1_score,classification_report
base=pathlib.Path(sys.argv[1])
labels={
 'joy':'joyful proud excited confident content impressed',
 'worry':'afraid anxious apprehensive terrified',
 'sadness':'sad lonely devastated disappointed',
 'frustration':'angry annoyed furious disgusted jealous',
 'regret':'ashamed guilty embarrassed',
 'warmth':'grateful caring',
 'surprise':'surprised'}
ed={v:k for k,a in labels.items() for v in a.split()}
go={'joy':[1,13,17,21,23],'worry':[14,19],'sadness':[9,16,25],'frustration':[2,3,11],'regret':[12,24],'warmth':[5,15,18],'surprise':[26],'neutral':[27]}
g={str(n):k for k,a in go.items() for n in a}
def clean(x):
 return ' '.join(re.findall('[a-z]+',x.lower().replace('’','').replace("'","").replace('_comma_',' ').replace('[name]',' ')))
seen=set()
def data(split):
 rows=[]
 def add(t,y,source):
  a=clean(t)
  if a and a not in seen:
   seen.add(a);rows.append((a,y,source))
 for line in (base/'empatheticdialogues'/(split+'.csv')).read_text().splitlines()[1:]:
  a=line.split(',')
  if a[1]=='1' and a[2] in ed:
   add(a[5],ed[a[2]],'dialogue')
   if split=='train':add(a[3],ed[a[2]],'prompt')
 for line in (base/(('dev' if split=='valid' else split)+'.tsv')).read_text().splitlines():
  t,k,_=line.split('\t')
  if k in g:add(t,g[k],'comment')
 return rows
train,valid,test=map(data,['train','valid','test'])
import subprocess,tempfile
stats={'training':dict(collections.Counter(r[2] for r in train)),'train_rows':len(train),'validation_rows':len(valid),'test_rows':len(test)}
print(stats,flush=True)
v=TfidfVectorizer(ngram_range=(1,2),token_pattern=r'[a-z]+',min_df=4,max_features=22000,sublinear_tf=True)
X=v.fit_transform([r[0] for r in train])
clf=LogisticRegression(C=5,max_iter=450,class_weight='balanced',tol=1e-5)
clf.fit(X,[r[1] for r in train])
def predict(rows):
 p=clf.predict_proba(v.transform([a[0] for a in rows]))
 return np.array([r[1] for r in rows]),clf.classes_[p.argmax(1)],p.max(1)
y,p,c=predict(valid)
for cut in np.arange(.4,.96,.01):
 mask=(c>=cut)&(p!='neutral')
 if mask.sum() and (p[mask]==y[mask]).mean()>=.85: break
cut=round(float(cut),2)
stats['threshold']=cut
for name,split in [('mixed',test),('dialogue_only',[a for a in test if a[2]=='dialogue'])]:
 y,p,c=predict(split)
 mask=(c>=cut)&(p!='neutral')
 stats[name]={'rows':len(y),'accuracy':accuracy_score(y,p),'macro_f1':f1_score(y,p,labels=clf.classes_,average='macro'),'selected':int(mask.sum()),'selected_correct':int((p[mask]==y[mask]).sum()),'precision_selected':float((p[mask]==y[mask]).mean()),'report':classification_report(y,p,output_dict=True,zero_division=0)}
 print(name,cut,{k:v for k,v in stats[name].items() if k!='report'})
pathlib.Path('training/emotions/results.json').write_text(json.dumps(stats,indent=2))
out=dict(labels=list(clf.classes_),bias=clf.intercept_.tolist(),cut=cut,features={str(t):[round(float(v.idf_[i]),6),*clf.coef_[:,i].round(6).tolist()] for i,t in enumerate(v.get_feature_names_out())})
pathlib.Path('dist/feeling-model.js').write_text('const feelingModel='+json.dumps(out,separators=(',',':'))+';\n')

with tempfile.NamedTemporaryFile('w',suffix='.json') as fp:
 json.dump(test,fp);fp.flush()
 subprocess.run(['node','training/emotions/check.cjs',fp.name],check=True)
