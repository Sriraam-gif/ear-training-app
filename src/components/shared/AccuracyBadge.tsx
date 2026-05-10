type Accuracy = 'perfect' | 'good' | 'close' | 'miss'

const CONFIG: Record<Accuracy, { label: string; classes: string; icon: string }> = {
  perfect: { label: 'Perfect!', classes: 'bg-emerald-500 text-white', icon: '✓' },
  good: { label: 'Good', classes: 'bg-teal-500 text-white', icon: '~' },
  close: { label: 'Close', classes: 'bg-amber-500 text-white', icon: '△' },
  miss: { label: 'Miss', classes: 'bg-rose-500 text-white', icon: '✗' },
}

interface Props {
  accuracy: Accuracy
  centsOff: number
}

export function AccuracyBadge({ accuracy, centsOff }: Props) {
  const { label, classes, icon } = CONFIG[accuracy]
  return (
    <div className="flex flex-col items-center gap-2 animate-fade-in">
      <div className={`px-6 py-3 rounded-full text-xl font-bold ${classes} shadow-lg`}>
        {icon} {label}
      </div>
      <span className="text-slate-400 text-sm">
        {Math.abs(Math.round(centsOff))} cents {centsOff > 0 ? 'sharp' : 'flat'}
      </span>
    </div>
  )
}
