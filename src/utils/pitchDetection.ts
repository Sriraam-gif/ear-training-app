import { PitchDetector } from 'pitchy'

export interface PitchResult {
  frequency: number
  clarity: number
  isValid: boolean
}

const CLARITY_THRESHOLD = 0.9
const MIN_FREQUENCY = 60
const MAX_FREQUENCY = 1500

export class PitchAnalyzer {
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private stream: MediaStream | null = null
  private detector: PitchDetector<Float32Array> | null = null
  private buffer: Float32Array | null = null
  private animationId: number | null = null

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
    this.audioContext = new AudioContext()
    this.analyser = this.audioContext.createAnalyser()
    this.analyser.fftSize = 2048
    this.source = this.audioContext.createMediaStreamSource(this.stream)
    this.source.connect(this.analyser)
    this.detector = PitchDetector.forFloat32Array(this.analyser.fftSize)
    this.buffer = new Float32Array(this.analyser.fftSize)
  }

  detect(): PitchResult {
    if (!this.analyser || !this.detector || !this.buffer || !this.audioContext) {
      return { frequency: 0, clarity: 0, isValid: false }
    }
    this.analyser.getFloatTimeDomainData(this.buffer)
    const [frequency, clarity] = this.detector.findPitch(this.buffer, this.audioContext.sampleRate)
    const isValid =
      clarity >= CLARITY_THRESHOLD &&
      frequency >= MIN_FREQUENCY &&
      frequency <= MAX_FREQUENCY
    return { frequency, clarity, isValid }
  }

  stop(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    this.source?.disconnect()
    this.stream?.getTracks().forEach(t => t.stop())
    this.audioContext?.close()
    this.audioContext = null
    this.analyser = null
    this.source = null
    this.stream = null
    this.detector = null
    this.buffer = null
  }

  isRunning(): boolean {
    return this.audioContext !== null
  }
}
