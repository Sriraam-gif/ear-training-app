import { describe, it, expect, vi } from 'vitest'
import { playFrequency, playNote, playTwoNotes } from '../utils/audioSynth'

describe('audioSynth', () => {
  it('playFrequency resolves without error', async () => {
    await expect(playFrequency(440)).resolves.not.toThrow()
  })

  it('playNote resolves without error', async () => {
    await expect(playNote('A4')).resolves.not.toThrow()
  })

  it('playTwoNotes resolves without error', async () => {
    await expect(playTwoNotes(261.63, 392)).resolves.not.toThrow()
  })
})
