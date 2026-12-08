/** Local audio spectrum and onset detection. */
export class AudioEngine {
  constructor(audio) {
    this.audio = audio;
    this.previousBass = 0;
    this.lastBeat = -1;
  }
  async init() {
    if (!this.context) {
      this.context = new AudioContext();
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = .55;
      this.bins = new Uint8Array(this.analyser.frequencyBinCount);
      const source = this.context.createMediaElementSource(this.audio);
      source.connect(this.analyser);
      this.analyser.connect(this.context.destination);
    }
    await this.context.resume();
  }
  update(sensitivity) {
    if (!this.analyser || this.audio.paused) return {bass:0,mid:0,treble:0,energy:0,beat:false};
    this.analyser.getByteFrequencyData(this.bins);
    const band = (low, high) => {
      const hz = this.context.sampleRate / this.analyser.fftSize;
      const a = Math.max(1, Math.floor(low/hz));
      const b = Math.min(this.bins.length, Math.ceil(high/hz));
      let sum = 0;
      for(let i=a;i<b;i++) sum += this.bins[i];
      return Math.min(1, sensitivity*sum/(255*Math.max(1,b-a)));
    };
    const bass=band(30,250), mid=band(250,2500), treble=band(2500,10000);
    const time=this.audio.currentTime;
    const beat=bass-this.previousBass>.055 && bass>.15 && time-this.lastBeat>.19;
    if(beat) this.lastBeat=time;
    this.previousBass=.72*this.previousBass+.28*bass;
    return {bass,mid,treble,energy:(bass+mid+treble)/3,beat};
  }
}