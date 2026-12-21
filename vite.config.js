import { defineConfig } from 'vite'
export default defineConfig({ base:'./', build:{ target:'esnext', assetsInlineLimit:0, chunkSizeWarningLimit:3000 }, server:{ host:true }, test:{ include:['test/**/*.test.js'] } })
