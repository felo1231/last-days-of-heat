import { useState } from 'react'
import { createPortal } from 'react-dom'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import ReviveCard from './ReviveCard'

const NAME_KEY = 'scorchquest.name'

export default function DeathPanel({ final, onRestart, onBoard, revivesUsed = 0, onRevive, onPassChange }) {
  const [name, setName] = useState(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY)
      if (saved) return saved
      const u = auth.getCurrentUser()
      return (u?.displayName || (u?.email || '').split('@')[0] || '').slice(0, 18)
    } catch {
      return ''
    }
  })
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [cacheState, setCacheState] = useState('idle')
  const [cacheErr, setCacheErr] = useState('')

  if (!final) return null
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null

  const submit = async () => {
    if (busy || sent) return
    const nm = name.trim().slice(0, 18) || 'Nameless'
    setBusy(true)
    setErr('')
    try {
      try {
        localStorage.setItem(NAME_KEY, nm)
      } catch {
        /* per-device only */
      }
      await db.insertShared(
        'runs',
        {
          name: nm,
          score: final.score,
          hero: final.hero,
          day: final.day,
          seconds: final.seconds,
          zones: final.zones,
        },
        undefined,
        { visibleTo: 'public' },
      )
      setSent(true)
    } catch (e) {
      setErr(e?.say || 'Could not reach the ledger. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const leaveCache = async () => {
    if (cacheState !== 'idle') return
    setCacheState('busy')
    setCacheErr('')
    const loot = {}
    for (const [k, v] of Object.entries(final.leftover || {})) {
      const n = Math.min(3, Math.max(0, Math.round(Number(v) || 0)))
      if (n > 0) loot[k] = n
    }
    if (!Object.keys(loot).length) loot.water = 1
    try {
      await db.insertShared(
        'caches',
        {
          hero: final.hero,
          name: name.trim().slice(0, 18) || 'A survivor',
          x: final.x,
          y: final.y,
          day: final.day,
          loot,
        },
        undefined,
        { visibleTo: 'public' },
      )
      setCacheState('done')
    } catch (e) {
      setCacheState('idle')
      setCacheErr(e?.say || 'Could not drop the cache.')
    }
  }

  const stats = [
    ['Survived', `${Math.floor(final.seconds / 60)}m ${final.seconds % 60}s`],
    ['Days', final.day],
    ['Zones', `${final.zones}/6`],
    ['Scavenged', final.gathered],
    ['Crates', final.drops ?? 0],
  ]

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.2rem)] rise-in md:max-w-lg md:rounded-3xl md:pb-5"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-[0.3em] text-primary/70">Run ended</div>
          <div className="mt-0.5 font-display text-4xl tracking-wider text-secondary">{final.cause}</div>
          <div className="mt-1 text-[11px] text-secondary/50">
            {final.hero} · {final.heroRole} · {final.zone}
          </div>
        </div>

        <div className="my-4 flex items-center justify-center gap-2">
          <span className="font-display text-5xl leading-none text-primary">{final.score}</span>
          <span className="mt-3 text-[9px] uppercase tracking-[0.2em] text-secondary/40">pts</span>
        </div>

        <div className="mb-3 flex items-center justify-center gap-2 text-[9px] uppercase tracking-[0.16em]">
          <span className="rounded-full px-2.5 py-1" style={{ color: final.rank?.color, background: 'rgba(255,255,255,0.06)' }}>
            {final.rank?.name || 'Greenhorn'}
          </span>
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-secondary/55">
            Objectives {final.objectives ?? 0}/{final.objTotal ?? 10}
          </span>
          {final.newBest ? (
            <span className="rounded-full bg-primary/20 px-2.5 py-1 text-primary">New best</span>
          ) : (
            <span className="rounded-full bg-white/5 px-2.5 py-1 text-secondary/55">Best {final.best ?? 0}</span>
          )}
        </div>

        <ReviveCard revivesUsed={revivesUsed} onRevive={onRevive} onPassChange={onPassChange} />

        <div className="mb-4 grid grid-cols-5 gap-1.5">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-lg border border-white/10 bg-white/[0.03] px-1 py-1.5 text-center">
              <div className="font-display text-base leading-tight text-secondary">{v}</div>
              <div className="mt-0.5 text-[7.5px] uppercase tracking-[0.1em] text-secondary/40">{k}</div>
            </div>
          ))}
        </div>

        <div className="mb-3">
          <button
            onClick={leaveCache}
            disabled={cacheState !== 'idle'}
            className={`w-full rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.99] ${
              cacheState === 'done'
                ? 'border-emerald-400/35 bg-emerald-400/10'
                : 'border-primary/25 bg-white/[0.03] hover:bg-white/[0.07]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[13px] tracking-wide text-secondary">
                {cacheState === 'done' ? 'CACHE LEFT ✓' : cacheState === 'busy' ? 'DROPPING…' : 'LEAVE A CACHE HERE'}
              </span>
              <span className="text-base">📦</span>
            </div>
            <div className="mt-0.5 text-[10px] leading-snug text-secondary/45">
              {cacheState === 'done'
                ? 'Other survivors may find your supplies out there.'
                : 'Drop your leftover supplies where you fell — the next survivor can find them.'}
            </div>
            {cacheErr && <div className="mt-1 text-[10px] text-red-300/90">{cacheErr}</div>}
          </button>
        </div>

        {!sent ? (
          <div className="mb-3">
            <div className="mb-1.5 text-[9.5px] uppercase tracking-[0.18em] text-secondary/45">
              Record this run on the survivor ledger
            </div>
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                maxLength={18}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[13px] text-secondary placeholder:text-secondary/25 outline-none focus:border-primary/60"
              />
              <button
                onClick={submit}
                disabled={busy}
                className="rounded-xl px-4 font-display tracking-wider text-black disabled:opacity-60"
                style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
              >
                {busy ? '...' : 'SUBMIT'}
              </button>
            </div>
            {err && <div className="mt-1.5 text-[10.5px] text-red-300/90">{err}</div>}
          </div>
        ) : (
          <div className="mb-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-center text-[11px] text-emerald-200">
            Logged. Your run is on the ledger.
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={onBoard}
            className="flex-1 rounded-xl border border-white/15 py-3 font-display tracking-wider text-secondary/80 active:scale-[0.98]"
          >
            LEDGER
          </button>
          <button
            onClick={onRestart}
            className="flex-[1.4] rounded-xl py-3 font-display text-lg tracking-wider text-black active:scale-[0.98]"
            style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
          >
            SURVIVE AGAIN
          </button>
        </div>
      </div>
    </div>,
    host,
  )
}
