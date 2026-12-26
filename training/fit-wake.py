# Usage: python training/fit-wake.py archive.zip (numpy, sklearn, libflite, node)
import zipfile,sys,io,hashlib,json,wave,subprocess,tempfile
from pathlib import Path
import numpy as np
from sklearn.cluster import KMeans
import ctypes as c
lib=c.CDLL('libflite.so.1',mode=c.RTLD_GLOBAL);lib.flite_init()
with tempfile.TemporaryDirectory() as d:
 root=Path(d)
 seen=set()
 def add(f,name):
  with wave.open(f) as w:
   assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(16000,1,2)
   b=w.readframes(w.getnframes())
   if name.startswith('neg'):
    h=hashlib.sha256(b).digest()
    if h in seen:return
    seen.add(h)
   (np.frombuffer(b,'<i2').astype('float32')/32768).tofile(root/name)
 with zipfile.ZipFile(sys.argv[1]) as z:
  for x in z.namelist():
   if x.endswith('.wav'):add(io.BytesIO(z.read(x)),'neg-'+x.split('/')[-2]+'-'+str(len(seen)))
 for name in ['rms','slt','kal16','awb']:
  m=c.CDLL('libflite_cmu_us_'+name+'.so.1')
  reg=getattr(m,'register_cmu_us_'+name);reg.restype=c.c_void_p
  v=c.c_void_p(reg(None))
  for i,t in enumerate(['Athena','Hey Athena','Hello Athena','Athena!','Athena?','Hi Athena','Alexa','the lights','open the door','good evening','how are you','turn off the fan','coffee','Tina','thank you']):
   f=str(root/'tmp.wav');lib.flite_text_to_speech(t.encode(),v,f.encode());add(f,name+'-'+str(i))
 data=json.loads(subprocess.check_output(['node','training/wake-features.cjs',d]))
 neg=[x for x in sorted(data) if x.startswith('neg')]
 ids=sorted({x.split('-')[1] for x in neg})
 test=[x for x in neg if x.split('-')[1] in ids[::5]]
 train=[data[x] for x in neg if x not in test]
 centers=KMeans(n_clusters=18,n_init=5,random_state=14).fit(np.array(train).reshape(len(train),-1)).cluster_centers_.reshape(18,12,12)
 model=dict(negative=centers.round(3).tolist(),positive=[data[n+'-'+str(i)] for n in ['rms','slt','kal16'] for i in range(3)])
 Path('dist/call-model.js').write_text('const CallModel='+json.dumps(model,separators=(',',':'))+'\n')
 print(len(seen),len(train),len(test),len(ids))
 subprocess.run(['node','training/check-call.cjs'],input=json.dumps(dict(neg=[data[x] for x in test],pos=[data['awb-'+str(i)] for i in range(6)],other=[data['awb-'+str(i)] for i in range(6,15)])).encode(),check=True)
