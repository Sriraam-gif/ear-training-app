import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface IntervalStats {
  semitones: number
  correct: number
  attempts: number
}

export interface ProgressState {
  productionStats: Record<number, IntervalStats>
  recognitionStats: Record<number, IntervalStats>
  recordAttempt: (mode: 'production' | 'recognition', semitones: number, correct: boolean) => void
  getWeightedInterval: (mode: 'production' | 'recognition') => number
  resetProgress: () => void
}

const ALL_INTERVALS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

function initialStats(): Record<number, IntervalStats> {
  return Object.fromEntries(
    ALL_INTERVALS.map(s => [s, { semitones: s, correct: 0, attempts: 0 }])
  )
}

function weightedRandom(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0)
  let rand = Math.random() * total
  for (let i = 0; i < weights.length; i++) {
    rand -= weights[i]
    if (rand <= 0) return i
  }
  return weights.length - 1
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      productionStats: initialStats(),
      recognitionStats: initialStats(),

      recordAttempt(mode, semitones, correct) {
        const key = mode === 'production' ? 'productionStats' : 'recognitionStats'
        set(state => ({
          [key]: {
            ...state[key],
            [semitones]: {
              semitones,
              correct: state[key][semitones].correct + (correct ? 1 : 0),
              attempts: state[key][semitones].attempts + 1,
            },
          },
        }))
      },

      getWeightedInterval(mode) {
        const stats = mode === 'production'
          ? get().productionStats
          : get().recognitionStats

        // Weight inversely proportional to accuracy; untried intervals get high weight
        const weights = ALL_INTERVALS.map(s => {
          const st = stats[s]
          if (st.attempts === 0) return 3
          const accuracy = st.correct / st.attempts
          return Math.max(0.2, 1 - accuracy) * 2 + 0.5
        })

        const idx = weightedRandom(weights)
        return ALL_INTERVALS[idx]
      },

      resetProgress() {
        set({ productionStats: initialStats(), recognitionStats: initialStats() })
      },
    }),
    { name: 'ear-training-progress' }
  )
)
