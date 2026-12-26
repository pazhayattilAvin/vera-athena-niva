// Forward mono input to the local verifier. Leave the output silent.
class AthenaInput extends AudioWorkletProcessor {
 process(inputs){
  const mono=inputs[0]?.[0]
  if(mono?.length)this.port.postMessage(mono)
  return true
 }
}
registerProcessor('athena-input',AthenaInput)
