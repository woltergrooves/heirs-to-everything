// npm run still bruges: photographs a place for its loading picture (needs `npm run dev` on port 5199, Chrome, and python with Pillow)
import { execFileSync } from 'node:child_process'
const id = process.argv[2], q = { map: 'lab.html?p=map&at=ghent&d=24&season=summer', chamber: 'lab.html?p=chamber&empty' }[id] || `lab.html?p=${id}&n=2`
execFileSync('node', ['tools/shots.mjs', 1600, 1100, q + '&gl&quality=high', '/tmp/still.png'], { stdio: 'inherit' })
execFileSync('python3', ['-c', `from PIL import Image; Image.open('/tmp/still.png').convert('RGB').save('public/assets/still/${id.replace(/[^a-z0-9-]/g, '')}.webp', quality=72, method=6)`], { stdio: 'inherit' })
