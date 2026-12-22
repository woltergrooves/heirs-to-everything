// node tools/portraits.mjs [model ...]: photographs the family faces for the family tree (needs `npm run dev`, Chrome, and python with Pillow)
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
const models = process.argv.length > 2 ? process.argv.slice(2) : ['boy', 'lass', 'youth', 'maiden', 'lady']
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 620, height: 720 } })
await p.goto(`http://localhost:5199/lab.html?p=chamber&gl&quality=medium&model=${models[0]}&n=2`); await p.waitForFunction('window.__ready', null, { timeout: 120000 })
for (const m of models) for (let v = 0; v < 6; v++) {
  await p.evaluate(async ([m, v]) => { const { plain } = await import('/src/content/faces.js'), a = { id: 'x', face: plain(m, v) }, c = window.stage.places.chamber; await c.prepare(a); await c.warmWith(a, () => window.stage.warm(c)); await window.stage.show('chamber', a); const s = window.stage; s.rest = 1e9; if (s.scale !== 1) { s.scale = 1; s.resize(true) } await window.stage.drawn(3) }, [m, v])
  await p.screenshot({ path: '/tmp/portrait.png' })
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('/tmp/portrait.png').convert('RGB').crop((186,68,434,360)).resize((256,302),Image.LANCZOS).save('public/assets/ui/${m}${v}.webp',quality=76,method=6)`]); console.log(m, v)
}
await b.close()
