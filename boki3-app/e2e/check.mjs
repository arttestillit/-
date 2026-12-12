// iPhone 13 で全画面を開き、スクショ・横はみ出し・コンソールエラー・axe を確認する
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
// 環境に入っているPlaywrightを使う（無ければ npm i -D playwright）
const { chromium, devices }=require('playwright')
const axeSrc=readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')
mkdirSync('e2e/shots',{recursive:true})
const srv=spawn('npx',['vite','preview','--port','4173','--strictPort'],{stdio:'pipe'})
await new Promise(r=>srv.stdout.on('data',d=>/4173/.test(d)&&r()))
const URL='http://localhost:4173/'
const browser=await chromium.launch()
let fail=0
for(const scheme of ['light','dark']){
  const ctx=await browser.newContext({...devices['iPhone 13'],colorScheme:scheme})
  const page=await ctx.newPage(),errs=[]
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>m.type()==='error'&&errs.push(m.text()))
  await page.goto(URL);await page.waitForSelector('.tabbar')
  // サンプル記録
  await page.evaluate(()=>{const j=JSON.parse(localStorage.getItem('boki3-v1')||'{}');j.mocks=[{id:'a',d:'2027-01-05',s:48},{id:'b',d:'2027-01-12',s:66}];j.log={'2026-12-12':45};localStorage.setItem('boki3-v1',JSON.stringify(j))})
  for(const v of ['home','plan','review','record','learn','learn-c06','text','settings']){
    await page.goto(URL+'#'+v);await page.reload();await page.waitForSelector('.tabbar');await page.waitForTimeout(150)
    const w=await page.evaluate(()=>document.documentElement.scrollWidth)
    await page.screenshot({path:`e2e/shots/${scheme}-${v}.png`,fullPage:v!=='plan'})
    if(scheme==='light'){
      await page.addScriptTag({content:axeSrc})
      const r=await page.evaluate(async()=>(await window.axe.run(document,{runOnly:['wcag2a','wcag2aa']})).violations.map(x=>`${x.id}(${x.nodes.length}) ${x.nodes[0].target}`))
      if(r.length){fail++;console.log('axe',v,r)}
    }
    if(w>390){fail++;console.log('overflow',scheme,v,w)}
  }
  // FAB縮小
  await page.goto(URL+'#home');await page.reload();await page.waitForSelector('.fab')
  const big=await page.$eval('.fab',e=>e.offsetWidth);await page.mouse.wheel(0,600);await page.waitForTimeout(400)
  const sm=await page.$eval('.fab',e=>e.offsetWidth);console.log(scheme,'FAB',big,'→',sm);if(!(big>sm))fail++
  await page.click('.fab');await page.waitForSelector('[role=dialog]');await page.screenshot({path:`e2e/shots/${scheme}-sheet.png`})
  // 復習セッション
  await page.goto(URL+'#review');await page.reload();await page.locator('main button').first().click();await page.waitForTimeout(200)
  await page.screenshot({path:`e2e/shots/${scheme}-review-run.png`})
  if(errs.length){fail++;console.log('errors',scheme,errs)}
  await ctx.close()
}
await browser.close();srv.kill()
console.log(fail?`NG ${fail}`:'OK');process.exit(fail?1:0)
