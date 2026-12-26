# Run from project root with Python, numpy, libflite and node installed.
from tempfile import TemporaryDirectory
import subprocess,os
temp=TemporaryDirectory()
base=temp.name+'/'
import ctypes as c,wave,numpy as np
lib=c.CDLL('libflite.so.1',mode=c.RTLD_GLOBAL);lib.flite_init()
for name in ['rms','slt','kal16','awb']:
 m=c.CDLL('libflite_cmu_us_'+name+'.so.1')
 reg=getattr(m,'register_cmu_us_'+name);reg.restype=c.c_void_p
 v=c.c_void_p(reg(None))
 for i,t in enumerate(['Athena','Hey Athena','Hello Athena','Hi Athena','Okay Athena','Athena what time is it','Hey Athena turn on my lights','Hello Athena when is my next meeting','Good morning Athena','Athena make coffee','Athena','Hey Athena please','Open the curtains','Turn on the bedroom lights','Set the fan to three','Hello Athena can you hear me','Make coffee','Dim them to thirty percent','Stop listening','What is my next appointment']):
  lib.flite_text_to_speech(t.encode(),v,(base+'voice.wav').encode())
  with wave.open(base+'voice.wav') as w:
   assert w.getframerate()==16000
   a=np.frombuffer(w.readframes(w.getnframes()),dtype='int16')
   (a.astype('float32')/32768).tofile(base+'v12'+name+str(i))

for test in ['flow.cjs','benchmark.cjs']:
 subprocess.run(['node','training/speaker/'+test],env={**os.environ,'SAMPLE_DIR':base},check=True)
