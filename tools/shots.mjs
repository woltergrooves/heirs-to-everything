// node tools/shots.mjs W H "query" out.png ["query" out.png ...]  : several views in one browser, stops on the first page error
import { chromium } from 'playwright-core'
const [,,W,H,...rest]=process.argv
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const ctx=await b.newContext({viewport:{width:+W,height:+H},hasTouch:true})
for(let i=0;i<rest.length;i+=2){const p=await ctx.newPage(); let bad; const fail=new Promise((_,r)=>bad=r); fail.catch(()=>{})
 p.on('console',m=>{const t=m.text(); if(/GPU stall|Failed to load resource/.test(t))return; if(['error','warning'].includes(m.type())||t.startsWith('>>'))console.log(rest[i],m.type(),t.slice(0,500)); if(m.type()=='error')bad(Error('console error'))})
 p.on('pageerror',e=>{console.log('PAGEERR',e.message.slice(0,400),(e.stack||'').split('\n')[1]);bad(e)}); p.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url())){console.log(r.status(),r.url())}})
 const t=Date.now()
 try{await p.goto('http://localhost:5199/'+rest[i]); await Promise.race([p.waitForFunction('window.__ready',null,{timeout:70000}),fail])}catch(e){console.log('!',rest[i],e.message.split('\n')[0])}
 await p.screenshot({path:rest[i+1],timeout:60000}).catch(e=>console.log('noshot')); console.log(rest[i],Date.now()-t,'ms'); await p.close()}
await b.close()
