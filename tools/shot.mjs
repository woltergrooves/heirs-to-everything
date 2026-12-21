// node tools/shot.mjs url out.png [w h wait js]  : screenshot through software WebGL
import { chromium } from 'playwright-core'
const [,,url,out,w=900,h=600,wait='window.__ready',js='',backend='gl']=process.argv
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium/chrome-linux/chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...(backend=='gpu'?['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan']:[])]}).catch(async()=>chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...(backend=='gpu'?['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader']:[])]}))
const p=await b.newPage({viewport:{width:+w,height:+h}}); p.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().startsWith('>'))console.log(m.type(),m.text().slice(0,600))}); p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,500)))
p.on("response",r=>{if(r.status()>=400)console.log(r.status(),r.url())}); await p.goto(url); await p.waitForFunction(wait,null,{timeout:100000}); if(js){const r=await p.evaluate(js); if(r!==undefined)console.log(typeof r=='string'?r:JSON.stringify(r)); await p.waitForTimeout(300)}
await p.screenshot({path:out,timeout:120000}); await b.close()
