import { useCallback, useEffect, useRef, useState } from 'react'
import { PitchAnalyzer } from '../utils/pitchDetection'
import type { PitchResult } from '../utils/pitchDetection'
import { centsError, scoreAccuracy } from '../utils/musicTheory'

export type RecordingState = 'idle' | 'recording' | 'done' | 'error'

export interface UsePitchDetectionReturn {
  state: RecordingState
  detectedFrequency: number | null
  centsOff: number | null
  accuracy: 'perfect' | 'good' | 'close' | 'miss' | null
  startRecording: (targetFreq: number, durationMs?: number) => void
  stopRecording: () => void
  reset: () => void
  error: string | null
}

export function usePitchDetection(): UsePitchDetectionReturn {
  const analyzerRef = useRef<PitchAnalyzer | null>(null)
  const rafRef = useRef<number | null>(null)
  const samplesRef = useRef<number[]>([])
  const [state, setState] = useState<RecordingState>('idle')
  const [detectedFrequency, setDetectedFrequency] = useState<number | null>(null)
  const [centsOff, setCentsOff] = useState<number | null>(null)
  const [accuracy, setAccuracy] = useState<'perfect' | 'good' | 'close' | 'miss' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const stopRecording = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    analyzerRef.current?.stop()
    analyzerRef.current = null
  }, [])

  const startRecording = useCallback(async (targetFreq: number, durationMs = 3000) => {
    samplesRef.current = []
    setState('recording')
    setDetectedFrequency(null)
    setCentsOff(null)
    setAccuracy(null)
    setError(null)

    try {
      const analyzer = new PitchAnalyzer()
      analyzerRef.current = analyzer
      await analyzer.start()

      const tick = () => {
        const result: PitchResult = analyzer.detect()
        if (result.isValid) {
          samplesRef.current.push(result.frequency)
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)

      setTimeout(() => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
        analyzerRef.current?.stop()
        analyzerRef.current = null

        const samples = samplesRef.current
        if (samples.length === 0) {
          setState('error')
          setError('No pitch detected — try singing louder or closer to the mic.')
          return
        }

        // Median frequency of valid samples
        const sorted = [...samples].sort((a, b) => a - b)
        const median = sorted[Math.floor(sorted.length / 2)]

        const cents = centsError(median, targetFreq)
        setDetectedFrequency(median)
        setCentsOff(cents)
        setAccuracy(scoreAccuracy(cents))
        setState('done')
      }, durationMs)
    } catch (err) {
      setState('error')
      setError('Microphone access denied. Please allow mic permissions and try again.')
    }
  }, [])

  const reset = useCallback(() => {
    stopRecording()
    setState('idle')
    setDetectedFrequency(null)
    setCentsOff(null)
    setAccuracy(null)
    setError(null)
    samplesRef.current = []
  }, [stopRecording])

  useEffect(() => () => stopRecording(), [stopRecording])

  return { state, detectedFrequency, centsOff, accuracy, startRecording, stopRecording, reset, error }
}
