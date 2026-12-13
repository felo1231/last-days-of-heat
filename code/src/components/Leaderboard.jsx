import { createPortal } from 'react-dom'
import { useLiveShared } from '../lib/useLive'
import { rankFor } from '../game/data/config'

export default function Leaderboard({ onClose }) {
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  const { data, loading } = useLiveShared('runs', { order: '-score', limit: 20 })
  if (!host) return null
  const runs = data || []

  let myName = ''
  try {
    myName = localStorage.getItem('scorchquest.name') || ''
  } catch {
    myName = ''
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] rise-in md:max-w-lg md:rounded-3xl md:pb-4"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 3rem)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-display text-2xl tracking-wider text-secondary">SURVIVOR LEDGER</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-secondary/40">Longest runs across the wastes</div>
          </div>
          <button onClick={onClose} className="h-10 w-10 rounded-full border border-white/15 text-secondary/70 active:scale-95">
            ✕
          </button>
        </div>

        {loading && runs.length === 0 && (
          <div className="py-8 text-center text-[11px] uppercase tracking-[0.2em] text-secondary/40">Reading the ledger…</div>
        )}

        {!loading && runs.length === 0 && (
          <div className="py-10 text-center">
            <div className="mb-2 text-3xl">🏜️</div>
            <div className="text-[12px] text-secondary/55">No survivor has been recorded yet. Be the first to last a day.</div>
          </div>
        )}

        <div className="space-y-1.5">
          {runs.map((r, i) => {
            const rank = rankFor(Number(r.score) || 0)
            const mine = myName && r.name === myName
            return (
              <div
                key={r.id}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${
                  i === 0
                    ? 'border-primary/50 bg-primary/10'
                    : mine
                      ? 'border-secondary/25 bg-white/[0.06]'
                      : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <span className="w-6 font-display text-lg text-primary/80">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-[15px] tracking-wide text-secondary">
                    {r.name || 'Nameless'}
                    {mine && <span className="ml-1.5 text-[8px] uppercase tracking-[0.15em] text-primary/70">you</span>}
                  </div>
                  <div className="text-[9.5px] uppercase tracking-[0.12em] text-secondary/40">
                    {r.hero || 'Survivor'} · Day {r.day ?? 1} · {Math.floor((r.seconds || 0) / 60)}m · {r.zones ?? 0}/6 zones
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg leading-none text-primary">{r.score}</div>
                  <div className="text-[7.5px] uppercase tracking-[0.12em]" style={{ color: rank.color }}>
                    {rank.name}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>,
    host,
  )
}
