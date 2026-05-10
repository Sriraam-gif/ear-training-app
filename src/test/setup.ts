/// <reference types="vitest/globals" />
import '@testing-library/jest-dom'

// Mock Web Audio API
const mockAudioContext = {
  createAnalyser: () => ({
    fftSize: 2048,
    getFloatTimeDomainData: (arr: Float32Array) => arr.fill(0),
    connect: () => {},
  }),
  createMediaStreamSource: () => ({ connect: () => {}, disconnect: () => {} }),
  close: () => Promise.resolve(),
  sampleRate: 44100,
  now: () => 0,
}

Object.defineProperty(globalThis, 'AudioContext', {
  writable: true,
  value: vi.fn(() => mockAudioContext),
})

// Only mock mediaDevices so navigator.userAgent stays intact (React 19 needs it)
Object.defineProperty(navigator, 'mediaDevices', {
  writable: true,
  value: {
    getUserMedia: vi.fn(() =>
      Promise.resolve({
        getTracks: () => [{ stop: vi.fn() }],
      })
    ),
  },
})

// Mock Tone.js — Synth must be a real constructor function
vi.mock('tone', () => {
  function Synth() {
    return {
      toDestination: vi.fn().mockReturnThis(),
      triggerAttackRelease: vi.fn(),
    }
  }
  return {
    start: vi.fn(() => Promise.resolve()),
    now: vi.fn(() => 0),
    Synth: vi.fn().mockImplementation(Synth),
  }
})
