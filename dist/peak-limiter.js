// Linked stereo sample-peak limiter with a five-millisecond look-ahead window.
class PeakLimiter extends AudioWorkletProcessor {
 static get parameterDescriptors(){
  return [
   ['threshold',-3,-60,0],['ceiling',-1,-12,0],['release',100,25,500],['adaptive',1,0,1]
  ].map(([name,defaultValue,minValue,maxValue])=>({name,defaultValue,minValue,maxValue,automationRate:'k-rate'}));
 }
 constructor(){
  super();
  this.delay=Math.ceil(.005*sampleRate);
  this.size=this.delay+2;
  this.left=new Float32Array(this.size);this.right=new Float32Array(this.size);
  this.peaks=new Float32Array(this.size);this.times=new Float64Array(this.size);
  this.head=0;this.tail=0;this.time=0;this.gain=1;this.blocks=0;
 }
 process(inputs,outputs,p){
  const input=inputs[0],out=outputs[0];
  const ceiling=10**(p.ceiling[0]/20),drive=ceiling*10**(-p.threshold[0]/20);
  const attack=1-Math.exp(-5/this.delay);
  const decay=1-Math.exp(-1/(sampleRate*p.release[0]*.001)),fast=1-Math.exp(-2/(sampleRate*p.release[0]*.001));
  let min=1;
  for(let i=0;i<out[0].length;i++,this.time++){
   const pos=this.time%this.size,read=(pos+this.size-this.delay)%this.size;
   const l=(input[0]?.[i]??0)*drive,r=(input[1]?.[i]??input[0]?.[i]??0)*drive;
   this.left[pos]=l;this.right[pos]=r;
   const peak=Math.max(Math.abs(l),Math.abs(r));
   while(this.head<this.tail&&this.times[this.head%this.size]<this.time-this.delay)this.head++;
   while(this.tail>this.head&&this.peaks[(this.tail-1)%this.size]<=peak)this.tail--;
   const slot=this.tail++%this.size;this.peaks[slot]=peak;this.times[slot]=this.time;
   const target=Math.min(1,ceiling/Math.max(1e-12,this.peaks[this.head%this.size]));
   const recovery=p.adaptive[0]>=.5?decay+(fast-decay)*this.gain:decay;
   this.gain+=(target-this.gain)*(target<this.gain?attack:recovery);
   const gl=Math.min(this.gain,ceiling/Math.max(1e-12,Math.abs(this.left[read]),Math.abs(this.right[read])));
   out[0][i]=this.left[read]*gl;if(out[1])out[1][i]=this.right[read]*gl;
   min=Math.min(min,gl);
  }
  if(++this.blocks%8===0)this.port.postMessage(20*Math.log10(Math.max(min,1e-10)));
  return true;
 }
}
registerProcessor('studio-peak-limiter',PeakLimiter);
