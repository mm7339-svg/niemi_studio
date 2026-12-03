/* global AudioWorkletProcessor, registerProcessor */
const blockFrames = 512;
const lookaheadBlocks = 4;

class NativeInsert extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' }];
  }

  constructor() {
    super();
    this.sequence = 0;
    this.position = 0;
    this.input = new Float32Array(2 * blockFrames);
    this.dry = new Map();
    this.wet = new Map();
    this.currentWet = null;
    this.port.onmessage = ({ data }) => {
      if (data.sequence >= this.sequence - lookaheadBlocks && data.audio?.length === 2 * blockFrames) {
        this.wet.set(data.sequence, data.audio);
      }
    };
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0] ?? [];
    const output = outputs[0];
    if (!output?.length) return true;
    for (let frame = 0; frame < output[0].length; frame++) {
      const key = this.sequence - lookaheadBlocks;
      const dry = this.dry.get(key);
      if (this.position === 0) this.currentWet = this.wet.get(key) ?? null;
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
        this.port.postMessage({ sequence: this.sequence++, audio: packed }, [packed.buffer]);
        this.input = new Float32Array(2 * blockFrames);
        this.position = 0;
      }
    }
    return true;
  }
}

registerProcessor('niemi-native-insert', NativeInsert);
