import { describe, it, expect, beforeEach } from 'vitest'
import { act } from '@testing-library/react'
import { useProgressStore } from '../store/progressStore'

beforeEach(() => {
  useProgressStore.getState().resetProgress()
})

describe('recordAttempt', () => {
  it('increments attempts and correct count', () => {
    act(() => {
      useProgressStore.getState().recordAttempt('production', 7, true)
    })
    const stats = useProgressStore.getState().productionStats[7]
    expect(stats.attempts).toBe(1)
    expect(stats.correct).toBe(1)
  })

  it('increments attempts but not correct on wrong answer', () => {
    act(() => {
      useProgressStore.getState().recordAttempt('production', 5, false)
    })
    const stats = useProgressStore.getState().productionStats[5]
    expect(stats.attempts).toBe(1)
    expect(stats.correct).toBe(0)
  })

  it('tracks production and recognition separately', () => {
    act(() => {
      useProgressStore.getState().recordAttempt('production', 4, true)
      useProgressStore.getState().recordAttempt('recognition', 4, false)
    })
    expect(useProgressStore.getState().productionStats[4].correct).toBe(1)
    expect(useProgressStore.getState().recognitionStats[4].correct).toBe(0)
  })
})

describe('getWeightedInterval', () => {
  it('returns a valid interval (1-12)', () => {
    const interval = useProgressStore.getState().getWeightedInterval('production')
    expect(interval).toBeGreaterThanOrEqual(1)
    expect(interval).toBeLessThanOrEqual(12)
  })

  it('returns valid interval even after many attempts', () => {
    act(() => {
      for (let i = 1; i <= 12; i++) {
        useProgressStore.getState().recordAttempt('production', i, true)
      }
    })
    const interval = useProgressStore.getState().getWeightedInterval('production')
    expect(interval).toBeGreaterThanOrEqual(1)
    expect(interval).toBeLessThanOrEqual(12)
  })
})

describe('resetProgress', () => {
  it('clears all stats', () => {
    act(() => {
      useProgressStore.getState().recordAttempt('production', 7, true)
      useProgressStore.getState().resetProgress()
    })
    expect(useProgressStore.getState().productionStats[7].attempts).toBe(0)
  })
})
