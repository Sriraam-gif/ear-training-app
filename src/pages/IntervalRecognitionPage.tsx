import { useState, useCallback } from 'react'
import {
  randomNote,
  addSemitones,
  noteToString,
  INTERVAL_NAMES,
  INTERVAL_ABBREVIATIONS,
} from '../utils/musicTheory'
import type { Note } from '../utils/musicTheory'
import { playTwoNotes } from '../utils/audioSynth'
import { useProgressStore } from '../store/progressStore'
import { NoteDisplay } from '../components/shared/NoteDisplay'
import { ProgressStats } from '../components/shared/ProgressStats'

type QuestionMode = 'name-second-note' | 'name-interval'

interface Exercise {
  noteA: Note
  noteB: Note
  semitones: number
  mode: QuestionMode
}

const ALL_INTERVALS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

function buildExercise(semitones: number): Exercise {
  const noteA = randomNote(52, 64)
  const noteB = addSemitones(noteA, semitones)
  const mode: QuestionMode = Math.random() > 0.5 ? 'name-interval' : 'name-second-note'
  return { noteA, noteB, semitones, mode }
}

function getDistractors(correct: number, count = 3): number[] {
  const pool = ALL_INTERVALS.filter(i => i !== correct)
  const shuffled = pool.sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

export function IntervalRecognitionPage() {
  const { getWeightedInterval, recordAttempt, recognitionStats } = useProgressStore()
  const [exercise, setExercise] = useState<Exercise | null>(null)
  const [played, setPlayed] = useState(false)
  const [choices, setChoices] = useState<number[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)

  const newExercise = useCallback(() => {
    const semitones = getWeightedInterval('recognition')
    const ex = buildExercise(semitones)
    const distractors = getDistractors(semitones)
    const allChoices = [...distractors, semitones].sort(() => Math.random() - 0.5)
    setExercise(ex)
    setChoices(allChoices)
    setPlayed(false)
    setSelected(null)
    setRevealed(false)
  }, [getWeightedInterval])

  const handlePlay = useCallback(async () => {
    if (!exercise) return
    await playTwoNotes(exercise.noteA.frequency, exercise.noteB.frequency, 1.2)
    setPlayed(true)
  }, [exercise])

  const handleSelect = useCallback((semitones: number) => {
    if (revealed || !played) return
    setSelected(semitones)
    setRevealed(true)
    const correct = semitones === exercise?.semitones
    if (exercise) recordAttempt('recognition', exercise.semitones, correct)
  }, [revealed, played, exercise, recordAttempt])

  const isCorrect = selected === exercise?.semitones

  const getChoiceLabel = (semitones: number) => {
    if (exercise?.mode === 'name-second-note') {
      const target = exercise ? addSemitones(exercise.noteA, semitones) : null
      return target ? noteToString(target) : `+${semitones}`
    }
    return `${INTERVAL_ABBREVIATIONS[semitones]} — ${INTERVAL_NAMES[semitones]}`
  }

  const getChoiceColor = (semitones: number) => {
    if (!revealed) return 'bg-slate-700 hover:bg-slate-600 text-white border-slate-600'
    if (semitones === exercise?.semitones) return 'bg-emerald-600 text-white border-emerald-400'
    if (semitones === selected) return 'bg-rose-600 text-white border-rose-400'
    return 'bg-slate-800 text-slate-500 border-slate-700'
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-1">Interval Recognition</h2>
        <p className="text-slate-400 text-sm">
          Listen to two notes and identify the relationship between them.
        </p>
      </div>

      {!exercise ? (
        <div className="flex justify-center">
          <button
            onClick={newExercise}
            className="px-8 py-4 bg-violet-600 hover:bg-violet-500 text-white rounded-2xl font-bold text-lg shadow-lg transition"
          >
            Start Exercise
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Notes */}
          <div className="flex items-center justify-center gap-10">
            <NoteDisplay label="Note 1" note={noteToString(exercise.noteA)} sublabel="hear first" />
            <div className="text-slate-500 text-2xl font-light">→</div>
            <NoteDisplay
              label="Note 2"
              note={revealed ? noteToString(exercise.noteB) : '?'}
              sublabel="what is this?"
              highlight={revealed}
            />
          </div>

          {/* Question */}
          <div className="text-center bg-slate-800 border border-slate-700 rounded-xl py-3 px-4">
            <p className="text-indigo-300 font-semibold">
              {exercise.mode === 'name-interval'
                ? `Given the first note is ${noteToString(exercise.noteA)}, what interval is played?`
                : `Given the first note is ${noteToString(exercise.noteA)}, what is the second note?`}
            </p>
          </div>

          {/* Play button */}
          <div className="flex justify-center">
            <button
              onClick={handlePlay}
              className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold transition"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
              {played ? 'Play Again' : 'Play Two Notes'}
            </button>
          </div>

          {/* Choices */}
          {played && (
            <div className="grid grid-cols-2 gap-3">
              {choices.map(semitones => (
                <button
                  key={semitones}
                  onClick={() => handleSelect(semitones)}
                  disabled={revealed}
                  className={`py-3 px-4 rounded-xl border-2 font-semibold text-sm transition-all ${getChoiceColor(semitones)}`}
                >
                  {getChoiceLabel(semitones)}
                </button>
              ))}
            </div>
          )}

          {/* Result */}
          {revealed && (
            <div className="text-center space-y-3">
              <div
                className={`inline-block px-6 py-2 rounded-full font-bold text-lg ${
                  isCorrect ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}
              >
                {isCorrect ? '✓ Correct!' : `✗ It was ${INTERVAL_NAMES[exercise.semitones]}`}
              </div>
              <div className="flex justify-center gap-3">
                <button
                  onClick={newExercise}
                  className="px-6 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-medium transition"
                >
                  Next Exercise
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Progress */}
      <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
        <ProgressStats stats={recognitionStats} title="Your Recognition Accuracy" />
      </div>
    </div>
  )
}
