import {KokoroTTS,env} from './kokoro.mjs'
env.wasmPaths=new URL('./',import.meta.url).href
let engine
self.onmessage=async({data})=>{
 try{
  if(data.type==='load'){
   engine=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
    device:'wasm',dtype:'q8',progress_callback:p=>{
     if(p.status==='progress'&&p.file?.endsWith('.onnx'))postMessage({type:'progress',percent:Math.round(p.progress||0)})
    }})
   postMessage({type:'ready'})
   return
  }
  const out=await engine.generate(data.text,{voice:data.voice,speed:data.speed})
  postMessage({type:'audio',id:data.id,audio:out.audio,rate:out.sampling_rate},[out.audio.buffer])
 }catch{postMessage({type:'failed',id:data.id})}
}
