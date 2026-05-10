import { useEffect, useRef } from 'react'

interface Props {
  active: boolean
}

export function MicWaveform({ active }: Props) {
  const bars = 12
  return (
    <div className="flex items-center justify-center gap-1 h-10">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={`w-1.5 rounded-full transition-all ${
            active ? 'bg-indigo-400' : 'bg-slate-600'
          }`}
          style={{
            height: active
              ? `${Math.random() * 28 + 8}px`
              : '6px',
            animation: active ? `pulse ${0.4 + (i % 3) * 0.2}s ease-in-out infinite alternate` : 'none',
          }}
        />
      ))}
      <style>{`
        @keyframes pulse {
          from { transform: scaleY(0.4); }
          to { transform: scaleY(1); }
        }
      `}</style>
    </div>
  )
}
