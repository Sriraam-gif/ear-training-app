import { useState } from 'react'
import { IntervalProductionPage } from './pages/IntervalProductionPage'
import { IntervalRecognitionPage } from './pages/IntervalRecognitionPage'
import { useProgressStore } from './store/progressStore'

type Tab = 'production' | 'recognition'

export default function App() {
  const [tab, setTab] = useState<Tab>('production')
  const { resetProgress } = useProgressStore()

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <header className="bg-slate-800 border-b border-slate-700 shadow-lg">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎵</span>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Ear Trainer</h1>
              <p className="text-xs text-slate-400">Adaptive interval training</p>
            </div>
          </div>
          <button
            onClick={() => {
              if (confirm('Reset all progress?')) resetProgress()
            }}
            className="text-xs text-slate-500 hover:text-slate-300 transition px-2 py-1 rounded"
          >
            Reset Progress
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-6">
        <div className="flex gap-2 bg-slate-800 rounded-xl p-1 border border-slate-700 mb-6">
          <button
            onClick={() => setTab('production')}
            className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition ${
              tab === 'production'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🎤 Sing the Note
          </button>
          <button
            onClick={() => setTab('recognition')}
            className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition ${
              tab === 'recognition'
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            👂 Identify the Interval
          </button>
        </div>

        <div className="pb-8">
          {tab === 'production' ? <IntervalProductionPage /> : <IntervalRecognitionPage />}
        </div>
      </div>
    </div>
  )
}
