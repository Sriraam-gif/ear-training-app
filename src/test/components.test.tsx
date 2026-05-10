import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { NoteDisplay } from '../components/shared/NoteDisplay'
import { AccuracyBadge } from '../components/shared/AccuracyBadge'
import { ProgressStats } from '../components/shared/ProgressStats'
import { IntervalStats } from '../store/progressStore'

describe('NoteDisplay', () => {
  it('renders the note and label', () => {
    render(<NoteDisplay label="Reference" note="C4" />)
    expect(screen.getByText('C4')).toBeInTheDocument()
    expect(screen.getByText('Reference')).toBeInTheDocument()
  })

  it('renders sublabel when provided', () => {
    render(<NoteDisplay label="Target" note="G4" sublabel="sing this" />)
    expect(screen.getByText('sing this')).toBeInTheDocument()
  })

  it('applies highlight styles when highlight is true', () => {
    const { container } = render(<NoteDisplay label="X" note="E4" highlight />)
    expect(container.querySelector('.bg-indigo-500')).not.toBeNull()
  })
})

describe('AccuracyBadge', () => {
  it('renders Perfect for perfect accuracy', () => {
    render(<AccuracyBadge accuracy="perfect" centsOff={10} />)
    expect(screen.getByText(/Perfect/)).toBeInTheDocument()
    expect(screen.getByText(/sharp/)).toBeInTheDocument()
  })

  it('renders Miss for miss accuracy', () => {
    render(<AccuracyBadge accuracy="miss" centsOff={-120} />)
    expect(screen.getByText(/Miss/)).toBeInTheDocument()
    expect(screen.getByText(/flat/)).toBeInTheDocument()
  })

  it('shows absolute cents value', () => {
    render(<AccuracyBadge accuracy="good" centsOff={-40} />)
    expect(screen.getByText(/40 cents flat/)).toBeInTheDocument()
  })
})

describe('ProgressStats', () => {
  const emptyStats: Record<number, IntervalStats> = Object.fromEntries(
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(s => [
      s,
      { semitones: s, correct: 0, attempts: 0 },
    ])
  )

  it('shows empty message when no attempts', () => {
    render(<ProgressStats stats={emptyStats} title="Test Stats" />)
    expect(screen.getByText(/No attempts yet/)).toBeInTheDocument()
  })

  it('shows interval stats when attempts exist', () => {
    const stats = { ...emptyStats, 7: { semitones: 7, correct: 8, attempts: 10 } }
    render(<ProgressStats stats={stats} title="Test Stats" />)
    expect(screen.getByText('P5')).toBeInTheDocument()
    expect(screen.getByText('80% (10)')).toBeInTheDocument()
  })
})
