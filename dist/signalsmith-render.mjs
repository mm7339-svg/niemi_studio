import createStretchNode from './vendor/signalsmith-stretch-1.3.2.mjs';

export async function renderSignalsmith(source, seconds, maxSeconds = 45) {
 const {sampleRate, numberOfChannels, length} = source;
 const frames = Math.round(seconds * sampleRate);
 if (!Number.isFinite(frames) || frames < 1 || frames > maxSeconds * sampleRate) {
  throw Error('처리 후 샘플 길이는 '+maxSeconds+'초 이하여야 합니다.');
 }
 if (length === frames) return source;
 const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
 if (!Offline) throw Error('이 브라우저에서 오프라인 오디오 처리를 사용할 수 없습니다.');
 // Allow the processor to build its analysis window before the audible output.
 const preroll = Math.ceil(sampleRate * .35);
 const context = new Offline(numberOfChannels, frames + preroll, sampleRate);
 if (!context.audioWorklet) throw Error('이 브라우저에서 Signalsmith를 사용할 수 없습니다.');
 let timer;
 try {
  const render = async () => {
   const node = await createStretchNode(context, {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [numberOfChannels],
    channelCount: numberOfChannels, channelCountMode: 'explicit', channelInterpretation: 'discrete'
   });
   const channels = Array.from({length: numberOfChannels}, (_, index) => source.getChannelData(index).slice());
   await node.addBuffers(channels, channels.map(channel => channel.buffer));
   await node.start({output: preroll / sampleRate, input: 0, rate: length / frames, semitones: 0});
   node.connect(context.destination);
   const stretched = await context.startRendering();
   const result = context.createBuffer(numberOfChannels, frames, sampleRate);
   for (let channel = 0; channel < numberOfChannels; channel++) {
    result.copyToChannel(stretched.getChannelData(channel).subarray(preroll), channel);
   }
   return result;
  };
  return await Promise.race([render(), new Promise((_, reject) => {
   timer = setTimeout(() => reject(Error('Signalsmith 렌더링 시간이 초과됐습니다.')), 30000);
  })]);
 } finally {
  clearTimeout(timer);
 }
}
