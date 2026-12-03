/* global AudioWorkletProcessor, registerProcessor, sampleRate */
class StudioSidechainCompressor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'threshold', defaultValue: -24, minValue: -60, maxValue: 0 },
      { name: 'ratio', defaultValue: 4, minValue: 1, maxValue: 30 },
      { name: 'knee', defaultValue: 6, minValue: 0, maxValue: 40 },
      { name: 'attack', defaultValue: 0.01, minValue: 0, maxValue: 1 },
      { name: 'release', defaultValue: 0.12, minValue: 0, maxValue: 1 },
      { name: 'filter', defaultValue: 20, minValue: 20, maxValue: 1000 },
      { name: 'detectorGain', defaultValue: 0, minValue: -24, maxValue: 24 },
    ].map(parameter => ({ ...parameter, automationRate: 'k-rate' }));
  }

  constructor() {
    super();
    this.reduction = 0;
    this.lowpass = [];
    this.frames = 0;
  }

  process(inputs, outputs, parameters) {
    const [signal = [], key = []] = inputs;
    const output = outputs[0];
    if (!output?.length) return true;
    const threshold = parameters.threshold[0];
    const knee = parameters.knee[0];
    const slope = 1 - 1 / parameters.ratio[0];
    const attack = Math.exp(-1 / Math.max(1, sampleRate * parameters.attack[0]));
    const release = Math.exp(-1 / Math.max(1, sampleRate * parameters.release[0]));
    const filter = parameters.filter[0];
    const coefficient = 1 - Math.exp(-2 * Math.PI * filter / sampleRate);
    const sensitivity = parameters.detectorGain[0];
    let peak = -100;
    for (let i = 0; i < output[0].length; i++) {
      let detector = 0;
      for (let channel = 0; channel < key.length; channel++) {
        const sample = key[channel][i];
        const previous = this.lowpass[channel] ?? 0;
        const low = previous + coefficient * (sample - previous);
        this.lowpass[channel] = low;
        detector = Math.max(detector, Math.abs(filter > 20 ? sample - low : sample));
      }
      const level = 20 * Math.log10(Math.max(1e-5, detector)) + sensitivity;
      peak = Math.max(peak, level);
      const above = level - threshold;
      let target = Math.max(0, above) * slope;
      if (knee > 0 && Math.abs(above) < knee / 2) target = slope * (above + knee / 2) ** 2 / (2 * knee);
      const smoothing = target > this.reduction ? attack : release;
      this.reduction = target + smoothing * (this.reduction - target);
      const gain = 10 ** (-this.reduction / 20);
      for (let channel = 0; channel < output.length; channel++) {
        output[channel][i] = (signal[channel]?.[i] ?? signal[0]?.[i] ?? 0) * gain;
      }
    }
    this.frames += output[0].length;
    if (this.frames >= sampleRate / 24) {
      this.port.postMessage({ reduction: -this.reduction, detector: peak });
      this.frames = 0;
    }
    return true;
  }
}
registerProcessor('studio-sidechain-compressor', StudioSidechainCompressor);
