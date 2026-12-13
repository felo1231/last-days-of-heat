// Small one-shot sound effects for the run. Fixed clips, hardcoded URLs.
const SRCS = {
  pickup: 'https://api.whacka.app/storage/v1/object/public/app-audio/f8ea102e-ac15-4084-bc28-d59c82dcf471/2a36f042-ae65-4242-af29-8e9ae272a76a.mp3',
  craft: 'https://api.whacka.app/storage/v1/object/public/app-audio/f8ea102e-ac15-4084-bc28-d59c82dcf471/1309de19-2700-4be0-bade-3b45cd3df17a.mp3',
  alert: 'https://api.whacka.app/storage/v1/object/public/app-audio/f8ea102e-ac15-4084-bc28-d59c82dcf471/efb5d9bf-67ac-441a-a0ed-eb61782805ed.mp3',
}

let muted = false
const cache = {}

export function setSfxMuted(v) {
  muted = !!v
}

export function sfx(name, volume = 0.5) {
  if (muted) return
  const src = SRCS[name]
  if (!src || typeof Audio === 'undefined') return
  try {
    let a = cache[name]
    if (!a) {
      a = new Audio(src)
      a.preload = 'auto'
      cache[name] = a
    }
    a.volume = volume
    a.currentTime = 0
    const p = a.play()
    if (p && p.catch) p.catch(() => {})
  } catch {
    /* audio is never allowed to break the run */
  }
}
