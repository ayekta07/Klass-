// Batch a mono microphone stream. There is no audio output to the speakers.
class DreamMic extends AudioWorkletProcessor {
  constructor() {
    super()
    this.data = new Float32Array(Math.round(sampleRate / 10))
    this.used = 0
  }
  process(inputs) {
    const channel = inputs[0][0]
    if (!channel) return true
    for (const sample of channel) {
      this.data[this.used++] = sample
      if (this.used === this.data.length) {
        this.port.postMessage(this.data)
        this.used = 0
      }
    }
    return true
  }
}
registerProcessor('dream-mic', DreamMic)
