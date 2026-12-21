// Starts the game. The title is on screen before the 3D world exists; the world arrives behind it.
import { Game } from './ui/game.js'
import { audio } from './ui/audio.js'
import { PLACES, buildPlace } from './content/index.js'
import { crashed, cameBack } from './engine/device.js'
import { note } from './engine/report.js'
import { watchForUpdates } from './engine/update.js'
import { Director } from './engine/director.js'
const card = document.querySelector('#card'), canvas = () => director.stage.canvas

// pictures shown while the real thing is on its way: public/assets/still/<place>.webp
const still = n => PLACES[n] && PLACES[n].still === false ? null : `assets/still/${n}.webp`
const director = new Director({ card, still, builders: {
  map: async () => (await import('./world/map.js')).createMap(),
  chamber: async () => (await import('./world/chamber.js')).createChamber(director.stage.r),
  ...Object.fromEntries(Object.keys(PLACES).map(id => [id, () => buildPlace(id, { canvas, renderer: director.stage.r })]))
} })
const game = new Game(director); window.__game = game
card.className = 'backdrop'; card.innerHTML = '<div><h2></h2><p></p><b><i></i></b><div class="help"></div></div>'; director.picture('map')
game.start({ straight: crashed || cameBack, message: crashed ? 'The browser stopped the game, so it now uses a lighter picture. Your run is safe.' : '' })

async function world() {
  const { Stage } = await import('./engine/stage.js'), stage = await Stage.create(document.querySelector('#c'))
  stage.onLost = () => { director.busy = true; card.className = ''; director.say('', 'The picture stopped. Picking up where you were.', true) }
  stage.onDead = () => dead('The 3D view keeps stopping on this device. Set the picture to Low in Settings, or close other tabs, and reload.')
  director.start(stage); director.get('map').then(m => { m.bind(canvas()); game.mapReady(m) }, () => {})
  if (!director.busy) { await director.prepare('map'); if (!director.busy && !stage.now) { await stage.show('map'); await stage.drawn(3); if (!director.busy) director.reveal() } }
  document.addEventListener('visibilitychange', () => { stage.paused = document.hidden; audio.hush(document.hidden) })
}
function dead(text) { director.busy = false; const d = document.createElement('p'); d.className = 'dead'; d.setAttribute('role', 'alert'); d.innerHTML = `${text} <button class="big go">Reload</button>`; d.querySelector('button').onclick = () => location.reload(); document.body.append(d) }
let tries = 0; const go = () => world().then(() => { window.__ready = true }).catch(e => { note('world', e); if (!director.stage && tries++ < 2) return setTimeout(go, 1500); if (!director.stage) dead('This device could not start the 3D view. Try a newer browser (Safari 26 or a recent Chrome).'); else if (!director.busy) director.go('map', null, { line: 'Unrolling the map' }) }); go()
watchForUpdates(() => game.isNewer())
addEventListener('load', () => setTimeout(() => ['chamber', ...Object.keys(PLACES)].forEach(n => { const u = still(n); if (u) new Image().src = u }), 1200))
