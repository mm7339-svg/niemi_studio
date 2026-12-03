class StudioRecorder extends AudioWorkletProcessor {
 constructor(options){
  super();
  this.channels=options?.processorOptions?.channels===1?1:2;
  this.recording=false;
  this.reportStartFrame=options?.processorOptions?.reportStartFrame===true;
  this.startPending=false;
  this.SampleArray=options?.processorOptions?.float?Float32Array:Int16Array;
  this.chunkSize=(options?.processorOptions?.chunkFrames??8192)*this.channels;
  this.chunk=new this.SampleArray(this.chunkSize);
  this.used=0;
  this.port.onmessage=({data})=>{
   this.recording=data==='start';
   this.startPending=this.recording&&this.reportStartFrame;
   if(!this.recording){this.flush();this.port.postMessage('done')}
  };
 }
 flush(){
  if(!this.used)return;
  const pcm=this.used===this.chunk.length?this.chunk:this.chunk.slice(0,this.used);
  this.port.postMessage(pcm.buffer,[pcm.buffer]);
  this.chunk=new this.SampleArray(this.chunkSize);
  this.used=0;
 }
 process(inputs,outputs){
  if(!this.recording)return true;
  if(this.startPending){this.startPending=false;this.port.postMessage({startFrame:currentFrame})}
  const [left,right=left]=inputs[0]??[];
  const pcm=this.SampleArray===Float32Array?value=>value:
   value=>Math.round(Math.max(-1,Math.min(1,value))*(value<0?32768:32767));
  for(let i=0;i<outputs[0][0].length;i++){
   this.chunk[this.used++]=pcm(left?.[i]??0);
   if(this.channels===2)this.chunk[this.used++]=pcm(right?.[i]??0);
   if(this.used===this.chunk.length)this.flush();
  }
  return true;
 }
}
registerProcessor('studio-live-recorder',StudioRecorder);
