import { useState, useCallback } from 'react'
import {
  randomNote,
  addSemitones,
  noteToString,
  INTERVAL_NAMES,
} from '../utils/musicTheory'
import type { Note } from '../utils/musicTheory'
import { playFrequency } from '../utils/audioSynth'
import { usePitchDetection } from '../hooks/usePitchDetection'
import { useProgressStore } from '../store/progressStore'
import { NoteDisplay } from '../components/shared/NoteDisplay'
import { AccuracyBadge } from '../components/shared/AccuracyBadge'
import { MicWaveform } from '../components/shared/MicWaveform'
import { ProgressStats } from '../components/shared/ProgressStats'

interface Exercise {
  reference: Note
  target: Note
  semitones: number
}

function buildExercise(semitones: number): Exercise {
  const reference = randomNote(52, 64)
  const target = addSemitones(reference, semitones)
  return { reference, target, semitones }
}

export function IntervalProductionPage() {
  const { getWeightedInterval, recordAttempt, productionStats } = useProgressStore()
  const [exercise, setExercise] = useState<Exercise | null>(null)
  const [played, setPlayed] = useState(false)
  const { state, detectedFrequency, centsOff, accuracy, startRecording, reset, error } =
    usePitchDetection()

  const newExercise = useCallback(() => {
    const semitones = getWeightedInterval('production')
    const ex = buildExercise(semitones)
    setExercise(ex)
    setPlayed(false)
    reset()
  }, [getWeightedInterval, reset])

  const playReference = useCallback(async () => {
    if (!exercise) return
    await playFrequency(exercise.reference.frequency)
    setPlayed(true)
  }, [exercise])

  const handleRecord = useCallback(() => {
    if (!exercise) return
    startRecording(exercise.target.frequency, 3000)
  }, [exercise, startRecording])

  const handleSubmit = useCallback(() => {
    if (!exercise || accuracy === null) return
    const correct = accuracy === 'perfect' || accuracy === 'good'
    recordAttempt('production', exercise.semitones, correct)
  }, [exercise, accuracy, recordAttempt])

  const isDone = state === 'done'
  const isRecording = state === 'recording'

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-1">Interval Production</h2>
        <p className="text-slate-400 text-sm">
          Listen to the reference note, then sing the target note into your mic.
        </p>
      </div>

      {!exercise ? (
        <div className="flex justify-center">
          <button
            onClick={newExercise}
            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-lg shadow-lg transition"
          >
            Start Exercise
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Notes */}
          <div className="flex items-center justify-center gap-8">
            <NoteDisplay
              label="Reference"
              note={noteToString(exercise.reference)}
              sublabel="hear this"
              highlight={!played}
            />
            <div className="flex flex-col items-center gap-1">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
                {exercise.semitones} semitone{exercise.semitones !== 1 ? 's' : ''} up
              </span>
              <span className="text-indigo-400 font-bold text-sm">
                {INTERVAL_NAMES[exercise.semitones]}
              </span>
              <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
            <NoteDisplay
              label="Target"
              note={isDone || played ? noteToString(exercise.target) : '?'}
              sublabel="sing this"
              highlight={played && !isDone}
            />
          </div>

          {/* Play reference button */}
          <div className="flex justify-center gap-4">
            <button
              onClick={playReference}
              disabled={isRecording}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white rounded-xl font-medium transition"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
              {played ? 'Play Again' : 'Play Reference'}
            </button>
          </div>

          {/* Recording */}
          <div className="flex flex-col items-center gap-4">
            <MicWaveform active={isRecording} />

            {state === 'idle' && played && (
              <button
                onClick={handleRecord}
                className="px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-base shadow-lg transition animate-pulse"
              >
                🎤 Sing &amp; Record (3s)
              </button>
            )}

            {isRecording && (
              <p className="text-rose-400 font-semibold animate-pulse">
                Recording... sing your note now!
              </p>
            )}

            {error && (
              <p className="text-rose-400 text-sm text-center max-w-xs">{error}</p>
            )}

            {isDone && accuracy && centsOff !== null && (
              <div className="flex flex-col items-center gap-4">
                <AccuracyBadge accuracy={accuracy} centsOff={centsOff} />
                {detectedFrequency && (
                  <p className="text-slate-500 text-xs">
                    Detected: {detectedFrequency.toFixed(1)} Hz &nbsp;|&nbsp;
                    Target: {exercise.target.frequency.toFixed(1)} Hz
                  </p>
                )}
                <div className="flex gap-3">
                  <button
                    onClick={handleSubmit}
                    className="px-5 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition"
                  >
                    Save &amp; Next
                  </button>
                  <button
                    onClick={() => { reset(); setPlayed(false) }}
                    className="px-5 py-2 bg-indigo-700 hover:bg-indigo-600 text-white rounded-xl font-medium transition"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Progress */}
      <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
        <ProgressStats stats={productionStats} title="Your Interval Accuracy" />
      </div>
    </div>
  )
}
