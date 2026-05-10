import { describe, it, expect } from 'vitest'
import {
  midiToFrequency,
  frequencyToMidi,
  midiToNote,
  buildNote,
  addSemitones,
  intervalBetween,
  centsError,
  isWithinCents,
  scoreAccuracy,
  noteToString,
} from '../utils/musicTheory'

describe('midiToFrequency', () => {
  it('returns 440 Hz for A4 (midi 69)', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 2)
  })
  it('returns 261.63 Hz for middle C (midi 60)', () => {
    expect(midiToFrequency(60)).toBeCloseTo(261.63, 1)
  })
  it('doubles frequency per octave', () => {
    expect(midiToFrequency(69)).toBeCloseTo(midiToFrequency(57) * 2, 2)
  })
})

describe('frequencyToMidi', () => {
  it('returns 69 for 440 Hz', () => {
    expect(frequencyToMidi(440)).toBeCloseTo(69, 2)
  })
  it('is inverse of midiToFrequency', () => {
    expect(frequencyToMidi(midiToFrequency(60))).toBeCloseTo(60, 5)
  })
})

describe('midiToNote', () => {
  it('names C4 correctly', () => {
    const note = midiToNote(60)
    expect(note.name).toBe('C')
    expect(note.octave).toBe(4)
    expect(note.midi).toBe(60)
  })
  it('names A4 correctly', () => {
    const note = midiToNote(69)
    expect(note.name).toBe('A')
    expect(note.octave).toBe(4)
  })
})

describe('buildNote', () => {
  it('builds C4 with correct midi and frequency', () => {
    const note = buildNote('C', 4)
    expect(note.midi).toBe(60)
    expect(note.frequency).toBeCloseTo(261.63, 1)
  })
})

describe('noteToString', () => {
  it('formats C4 as C4', () => {
    expect(noteToString(buildNote('C', 4))).toBe('C4')
  })
  it('formats A#3 correctly', () => {
    expect(noteToString(buildNote('A#', 3))).toBe('A#3')
  })
})

describe('addSemitones', () => {
  it('adds a perfect fifth (7 semitones) to C4 to get G4', () => {
    const c4 = buildNote('C', 4)
    const g4 = addSemitones(c4, 7)
    expect(g4.name).toBe('G')
    expect(g4.octave).toBe(4)
  })
  it('wraps octave correctly', () => {
    const b4 = buildNote('B', 4)
    const c5 = addSemitones(b4, 1)
    expect(c5.name).toBe('C')
    expect(c5.octave).toBe(5)
  })
})

describe('intervalBetween', () => {
  it('computes perfect fifth between C4 and G4', () => {
    const c4 = buildNote('C', 4)
    const g4 = buildNote('G', 4)
    expect(intervalBetween(c4, g4)).toBe(7)
  })
  it('computes minor third between A4 and C5', () => {
    const a4 = buildNote('A', 4)
    const c5 = buildNote('C', 5)
    expect(intervalBetween(a4, c5)).toBe(3)
  })
})

describe('centsError', () => {
  it('returns 0 when frequencies match', () => {
    expect(centsError(440, 440)).toBeCloseTo(0, 5)
  })
  it('returns 100 cents for one semitone sharp', () => {
    const oneUp = 440 * Math.pow(2, 1 / 12)
    expect(centsError(oneUp, 440)).toBeCloseTo(100, 1)
  })
  it('returns negative when flat', () => {
    const oneDown = 440 * Math.pow(2, -1 / 12)
    expect(centsError(oneDown, 440)).toBeCloseTo(-100, 1)
  })
  it('returns Infinity for zero frequency', () => {
    expect(centsError(0, 440)).toBe(Infinity)
  })
})

describe('isWithinCents', () => {
  it('returns true when within tolerance', () => {
    const slightlySharp = 440 * Math.pow(2, 30 / 1200)
    expect(isWithinCents(slightlySharp, 440, 50)).toBe(true)
  })
  it('returns false when outside tolerance', () => {
    const verySharp = 440 * Math.pow(2, 80 / 1200)
    expect(isWithinCents(verySharp, 440, 50)).toBe(false)
  })
})

describe('scoreAccuracy', () => {
  it('returns perfect for ≤25 cents', () => {
    expect(scoreAccuracy(20)).toBe('perfect')
    expect(scoreAccuracy(-25)).toBe('perfect')
  })
  it('returns good for 26-50 cents', () => {
    expect(scoreAccuracy(40)).toBe('good')
  })
  it('returns close for 51-100 cents', () => {
    expect(scoreAccuracy(75)).toBe('close')
  })
  it('returns miss for >100 cents', () => {
    expect(scoreAccuracy(150)).toBe('miss')
  })
})
