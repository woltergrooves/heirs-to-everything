// Small helpers every screen uses.
import { PEOPLE } from '../content/index.js'
import { icon } from './icons.js'
export const el = document.querySelector('#ui'), labels = document.querySelector('#labels')
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
// data-a is the name of a method on the game, with its arguments after colons: btn('visit:bruges', 'Bruges')
export const btn = (id, html, cls = 'big', x = '') => `<button class="${cls}" data-a="${id}" ${x}>${html}</button>`
export const X = `<button class="x" data-a="close" aria-label="Close">${icon('close')}</button>`
export const mood = u => u > 80 ? 'close to revolt' : u > 60 ? 'angry' : u > 40 ? 'restless' : u > 20 ? 'grumbling' : 'calm'
export const likes = n => n > 60 ? 'devoted' : n > 30 ? 'warm' : n > 10 ? 'friendly' : n > -10 ? 'wary' : n > -40 ? 'cold' : 'hostile'
export const might = n => n > 60 ? 'He could challenge you openly.' : n > 40 ? 'Captains take his money.' : n > 22 ? 'He is making friends.' : 'He is weak, for now.'
export const role = (s, k) => { if (k === s.ruler) return 'You'; const r = PEOPLE[k].role; return typeof r === 'function' ? r(s) : typeof r === 'string' ? r : r?.[s.ruler] || '' }
