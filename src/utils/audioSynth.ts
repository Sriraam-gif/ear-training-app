import * as Tone from 'tone'

let synth: Tone.Synth | null = null
let reverb: Tone.Reverb | null = null

function getSynth(): Tone.Synth {
  if (!synth) {
    reverb = new Tone.Reverb({ decay: 1.8, wet: 0.25 }).toDestination()

    synth = new Tone.Synth({
      oscillator: {
        // Triangle wave gives piano-like brightness without the harshness of sawtooth
        type: 'triangle',
      },
      envelope: {
        attack: 0.002,  // near-instant like a hammer strike
        decay: 1.4,     // quick fade like a piano string losing energy
        sustain: 0.0,   // no sustain — piano notes always decay to silence
        release: 0.8,
      },
    })

    synth.connect(reverb)
  }
  return synth
}

export async function playFrequency(frequency: number, duration = '2n'): Promise<void> {
  await Tone.start()
  getSynth().triggerAttackRelease(frequency, duration)
}

export async function playNote(noteName: string, duration = '2n'): Promise<void> {
  await Tone.start()
  getSynth().triggerAttackRelease(noteName, duration)
}

export async function playTwoNotes(
  freq1: number,
  freq2: number,
  gapSeconds = 1.2,
): Promise<void> {
  await Tone.start()
  const s = getSynth()
  const now = Tone.now()
  s.triggerAttackRelease(freq1, '2n', now)
  s.triggerAttackRelease(freq2, '2n', now + gapSeconds)
}
