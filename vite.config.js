import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { execSync } from 'node:child_process'

// Every picture and model gets a fingerprint. Browsers keep files for a year, and only fetch the ones that changed.
const marks = () => { const root = 'public/assets', out = {}; const walk = d => { for (const f of readdirSync(join(root, d))) { const p = d ? d + '/' + f : f; statSync(join(root, p)).isDirectory() ? walk(p) : out[p] = createHash('md5').update(readFileSync(join(root, p))).digest('hex').slice(0, 8) } }; walk(''); return out }
const commit = () => { try { return (process.env.VERCEL_GIT_COMMIT_SHA || execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString()).trim().slice(0, 7) } catch { return 'local' } }
const version = commit() + '-' + Date.now().toString(36)

export default defineConfig(({ command }) => ({
  base: './',
  // `code` holds what the build makes, `assets` the pictures and models: each has its own caching rule in vercel.json
  build: { target: 'esnext', assetsDir: 'code', assetsInlineLimit: 0, chunkSizeWarningLimit: 3000, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } } },
  define: { __ASSETS__: JSON.stringify(marks()), __VERSION__: JSON.stringify(command === 'build' ? version : 'dev') },
  plugins: [{ name: 'version', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, built: new Date().toISOString() }) }) } }],
  server: { host: true }, test: { include: ['test/**/*.test.js'], testTimeout: 60000 } // the build server is slower than a laptop
}))
