interface Props {
  label: string
  note: string
  sublabel?: string
  highlight?: boolean
}

export function NoteDisplay({ label, note, sublabel, highlight }: Props) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-sm font-medium text-indigo-300 uppercase tracking-widest">{label}</span>
      <div
        className={`w-28 h-28 rounded-full flex items-center justify-center text-3xl font-bold shadow-lg border-4 transition-all duration-300 ${
          highlight
            ? 'bg-indigo-500 border-indigo-300 text-white scale-105'
            : 'bg-slate-700 border-slate-500 text-white'
        }`}
      >
        {note}
      </div>
      {sublabel && <span className="text-xs text-slate-400">{sublabel}</span>}
    </div>
  )
}
