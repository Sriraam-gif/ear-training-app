export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type NoteName = typeof NOTE_NAMES[number]

export const INTERVAL_NAMES: Record<number, string> = {
  0: 'Unison',
  1: 'Minor 2nd',
  2: 'Major 2nd',
  3: 'Minor 3rd',
  4: 'Major 3rd',
  5: 'Perfect 4th',
  6: 'Tritone',
  7: 'Perfect 5th',
  8: 'Minor 6th',
  9: 'Major 6th',
  10: 'Minor 7th',
  11: 'Major 7th',
  12: 'Octave',
}

export const INTERVAL_ABBREVIATIONS: Record<number, string> = {
  0: 'P1',
  1: 'm2',
  2: 'M2',
  3: 'm3',
  4: 'M3',
  5: 'P4',
  6: 'TT',
  7: 'P5',
  8: 'm6',
  9: 'M6',
  10: 'm7',
  11: 'M7',
  12: 'P8',
}

export interface Note {
  name: NoteName
  octave: number
  midi: number
  frequency: number
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export function frequencyToMidi(frequency: number): number {
  return 69 + 12 * Math.log2(frequency / 440)
}

export function midiToNote(midi: number): Note {
  const octave = Math.floor(midi / 12) - 1
  const noteIndex = midi % 12
  return {
    name: NOTE_NAMES[noteIndex],
    octave,
    midi,
    frequency: midiToFrequency(midi),
  }
}

export function noteToString(note: Note): string {
  return `${note.name}${note.octave}`
}

export function buildNote(name: NoteName, octave: number): Note {
  const noteIndex = NOTE_NAMES.indexOf(name)
  const midi = (octave + 1) * 12 + noteIndex
  return { name, octave, midi, frequency: midiToFrequency(midi) }
}

export function addSemitones(note: Note, semitones: number): Note {
  return midiToNote(note.midi + semitones)
}

export function intervalBetween(from: Note, to: Note): number {
  return ((to.midi - from.midi) % 12 + 12) % 12
}

export function centsError(detectedFreq: number, targetFreq: number): number {
  if (detectedFreq <= 0 || targetFreq <= 0) return Infinity
  return 1200 * Math.log2(detectedFreq / targetFreq)
}

export function isWithinCents(detectedFreq: number, targetFreq: number, toleranceCents = 50): boolean {
  return Math.abs(centsError(detectedFreq, targetFreq)) <= toleranceCents
}

export function randomNote(minMidi = 48, maxMidi = 72): Note {
  const midi = Math.floor(Math.random() * (maxMidi - minMidi + 1)) + minMidi
  return midiToNote(midi)
}

export function randomInterval(excludeUnison = true): number {
  const min = excludeUnison ? 1 : 0
  return Math.floor(Math.random() * (12 - min + 1)) + min
}

export function scoreAccuracy(centsOff: number): 'perfect' | 'good' | 'close' | 'miss' {
  const abs = Math.abs(centsOff)
  if (abs <= 25) return 'perfect'
  if (abs <= 50) return 'good'
  if (abs <= 100) return 'close'
  return 'miss'
}
