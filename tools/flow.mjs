import { chromium } from 'playwright-core'
const [,,W=390,H=844,tag='ph',steps='all',port='5200']=process.argv
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await (await b.newContext({viewport:{width:+W,height:+H},hasTouch:true,deviceScaleFactor:1})).newPage()
p.on('console',m=>{const t=m.text(); if(/GPU stall|favicon/.test(t))return; if(['error','warning'].includes(m.type()))console.log(m.type(),t.slice(0,400))}); p.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').split('\n').slice(1,3).join(' ')))
const shot=n=>p.screenshot({path:`/tmp/${tag}_${n}.png`}).then(()=>console.log('shot',n)), idle=()=>p.waitForFunction('!window.__game.busy',null,{timeout:90000}), tap=async s=>{await idle();await p.locator(s).first().click({timeout:20000});await p.waitForTimeout(350);await idle()}
const t=Date.now(); await p.goto(`http://localhost:${port}/?gl&quality=low`); await p.waitForFunction('window.__ready',null,{timeout:120000}); console.log('ready',Date.now()-t); await p.waitForTimeout(1500); await shot('1title')
await tap('[data-a=fresh]'); await shot('2new'); await tap('[data-a="begin:plain"]'); await p.waitForTimeout(900); await shot('3map')
await tap('[data-a=council]'); await p.waitForTimeout(1200); await shot('4talk'); await tap('[data-a="answer:1"]'); await shot('5answer'); await tap('[data-a=next]'); await p.waitForTimeout(600); await shot('6talk2'); await tap('[data-a="answer:2"]'); await tap('[data-a=next]'); await p.waitForTimeout(1200); await shot('7act')
await p.evaluate(()=>__game.pickTown('ghent')); await p.waitForTimeout(2500); await shot('8ghent'); await tap('[data-a^="do_:parley"]'); await shot('9done'); await tap('[data-a=close]')
if(steps=='short'){await b.close();process.exit()} await tap('[data-a=people]'); await shot('10people'); await tap('[data-a=close]'); await tap('[data-a=book]'); await shot('11book'); await tap('[data-a=close]')
await p.evaluate(()=>__game.visit('bruges')); await p.waitForTimeout(2500); await shot('12market'); await p.evaluate(()=>{const m=__game.here.me;m.x=1.6;m.z=-19.2;m.yaw=-2.3+0;}); await p.waitForTimeout(1500); await shot('13near'); if(await p.locator('.near:not(.hid)').count()){await tap('.near'); await p.waitForTimeout(1200); await shot('14say'); await tap('[data-a=walkOn]')} await tap('[data-a=leavePlace]'); await p.waitForTimeout(500)
await tap('[data-a=end]'); await p.waitForTimeout(1200); await shot('15next')
console.log(await p.evaluate(()=>JSON.stringify({turn:__game.s.turn,res:__game.s.res,phase:__game.s.phase,saved:!!localStorage.getItem('heirs.run.v1'),overflow:document.documentElement.scrollWidth>innerWidth})))
await b.close()
