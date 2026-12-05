/* global AudioWorkletProcessor, registerProcessor */

class NativeInsert extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' }];
  }

  constructor(options) {
    super();
    const { blockFrames, lookaheadBlocks: lookahead } = options?.processorOptions ?? {};
    this.blockFrames = [64, 128, 256, 512].includes(blockFrames) ? blockFrames : 512;
    this.lookahead = [2, 4, 8].includes(lookahead) ? lookahead : 4;
    this.sequence = 0;
    this.position = 0;
    this.input = new Float32Array(2 * this.blockFrames);
    this.dry = new Map();
    this.wet = new Map();
    this.currentWet = null;
    this.midi = [];
    this.blockStart = 0;
    this.port.onmessage = ({ data }) => {
      if (data.resetMidi) {
        this.midi = [{ frame: 0, bytes: [176, 123, 0] }];
        return;
      }
      if (data.event) {
        const event = data.event;
        if (event.cancel) this.midi = this.midi.filter(item => item.id !== event.id);
        this.midi.push(event);
        return;
      }
      if (data.sequence >= this.sequence - this.lookahead && data.audio?.length === 2 * this.blockFrames) {
        this.wet.set(data.sequence, data.audio);
      }
    };
  }

  process(inputs, outputs, parameters) {
    const blockFrames = this.blockFrames;
    const input = inputs[0] ?? [];
    const output = outputs[0];
    if (!output?.length) return true;
    for (let frame = 0; frame < output[0].length; frame++) {
      const key = this.sequence - this.lookahead;
      const dry = this.dry.get(key);
      if (this.position === 0) {
        this.currentWet = this.wet.get(key) ?? null;
        this.blockStart = currentFrame + frame;
      }
      const wet = this.currentWet;
      const mix = wet ? parameters.mix[0] : 0;
      for (let ch = 0; ch < 2; ch++) {
        const index = ch * blockFrames + this.position;
        this.input[index] = input[ch]?.[frame] ?? input[0]?.[frame] ?? 0;
        if (output[ch]) output[ch][frame] = (dry?.[index] ?? 0) * (1 - mix) + (wet?.[index] ?? 0) * mix;
      }
      if (++this.position === blockFrames) {
        this.dry.delete(key);
        this.wet.delete(key);
        this.dry.set(this.sequence, this.input);
        const packed = this.input.slice();
        const end = this.blockStart + blockFrames;
        const due = this.midi.filter(event => event.frame < end);
        this.midi = this.midi.filter(event => event.frame >= end);
        const midi = due.sort((a, b) => a.frame - b.frame)
          .map(event => [Math.max(0, event.frame - this.blockStart), ...event.bytes]);
        this.port.postMessage({ sequence: this.sequence++, audio: packed, midi }, [packed.buffer]);
        this.input = new Float32Array(2 * blockFrames);
        this.position = 0;
      }
    }
    return true;
  }
}

registerProcessor('niemi-native-insert', NativeInsert);
