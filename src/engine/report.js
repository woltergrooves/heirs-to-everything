// Keeps the last problems on this device, so a player can copy them from Settings. Nothing is sent anywhere.
import { keep, quality } from './device.js'
const KEY = 'heirs.problems', read = () => { try { return JSON.parse(keep.get(KEY)) || [] } catch { return [] } }
export const facts = { version: typeof __VERSION__ === 'string' ? __VERSION__ : 'dev', backend: '?' }
export function note(what, e) { const x = `${new Date().toISOString().slice(0, 19)} ${what}: ${e?.message || e || ''} ${(e?.stack || '').split('\n').slice(1, 3).map(l => l.trim()).join(' ')}`.slice(0, 420); console.warn(x); keep.set(KEY, JSON.stringify([...read(), x].slice(-25))) }
export const text = () => [`Heirs to Everything ${facts.version}, ${facts.backend}, ${quality}, ${innerWidth}x${innerHeight}@${devicePixelRatio}`, navigator.userAgent, ...read()].join('\n')
addEventListener('error', e => note('error', e.error || e.message)); addEventListener('unhandledrejection', e => note('promise', e.reason))
