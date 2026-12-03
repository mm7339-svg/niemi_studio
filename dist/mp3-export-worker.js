'use strict';
importScripts('./vendor/lame.min.js');

let encoder,parts=[];
const blockSize=1152;
const left=new Int16Array(blockSize),right=new Int16Array(blockSize);

function pcm16(value){
 return Math.round(value<0?Math.max(value,-1)*32768:Math.min(value,1)*32767);
}
function append(bytes){
 if(bytes.length)parts.push(bytes);
}
self.onmessage=({data})=>{
 try{
  if(data.type==='start'){
   encoder=new lamejs.Mp3Encoder(2,data.sampleRate,192);
   parts=[];
  }else if(data.type==='samples'){
   for(let offset=0;offset<data.left.length;offset+=blockSize){
    const count=Math.min(blockSize,data.left.length-offset);
    for(let i=0;i<count;i++){
     left[i]=pcm16(data.left[offset+i]);
     right[i]=pcm16(data.right[offset+i]);
    }
    append(encoder.encodeBuffer(left.subarray(0,count),right.subarray(0,count)));
   }
  }else if(data.type==='finish'){
   append(encoder.flush());
   self.postMessage({blob:new Blob(parts,{type:'audio/mpeg'})});
   encoder=null;parts=[];
   return;
  }
  self.postMessage({});
 }catch(error){
  self.postMessage({error:error.message});
 }
};
