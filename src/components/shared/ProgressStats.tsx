import { INTERVAL_ABBREVIATIONS } from '../../utils/musicTheory'
import type { IntervalStats } from '../../store/progressStore'

interface Props {
  stats: Record<number, IntervalStats>
  title: string
}

export function ProgressStats({ stats, title }: Props) {
  const intervals = Object.values(stats).filter(s => s.attempts > 0)

  if (intervals.length === 0) {
    return (
      <div className="text-center text-slate-500 text-sm py-4">
        No attempts yet — start practicing!
      </div>
    )
  }

  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-400 mb-3">{title}</h3>
      <div className="grid grid-cols-4 gap-2">
        {intervals.map(s => {
          const pct = s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0
          const color =
            pct >= 80 ? 'bg-emerald-600' : pct >= 50 ? 'bg-amber-600' : 'bg-rose-600'
          return (
            <div
              key={s.semitones}
              className="flex flex-col items-center bg-slate-700 rounded-lg p-2 gap-1"
            >
              <span className="text-xs font-bold text-white">
                {INTERVAL_ABBREVIATIONS[s.semitones]}
              </span>
              <div className="w-full h-1.5 bg-slate-600 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${color}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400">
                {pct}% ({s.attempts})
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
