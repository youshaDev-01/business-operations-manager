const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const installUrls=new Set()
const servers=[]
const errors=[]
async function serve(dir){
 const server=http.createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
  if(req.method!=='GET'||!(/^(index\.html|manifest\.webmanifest|sw\.js|icon-[0-9]+(-maskable)?\.png|favicon\.ico)$/.test(file))||req.url.includes('?'))errors.push('Unexpected request '+req.method+' '+req.url)
  const name=path.join(dir,file)
  if(!/^[a-z0-9.-]+$/i.test(file)||!fs.existsSync(name)||!fs.statSync(name).isFile()){
   res.writeHead(404);res.end();return
  }
  const mime={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.js':'application/javascript'}[path.extname(file)]
  res.writeHead(200,{'Content-Type':mime||'text/plain','Cache-Control':'no-store'})
  res.end(fs.readFileSync(name))
 })
 await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
 servers.push(server)
 return 'http://127.0.0.1:'+server.address().port+'/'
}
function monitor(p){
 p.setDefaultTimeout(12000)
 p.on('request',r=>{if((r.url().startsWith('http')&&!r.url().startsWith('http://127.0.0.1:'))||r.method()!=='GET'||['fetch','xhr','eventsource'].includes(r.resourceType()))errors.push('Unexpected app request '+r.url())})
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 p.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|Uncaught/.test(m.text()))errors.push(m.text())})
}
async function ready(p,url){
 monitor(p)
 await p.goto(url)
 await p.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 const resources=await p.evaluate(async()=>({
  cache:(await (await caches.open((await caches.keys())[0])).keys()).map(r=>new URL(r.url).pathname),
  manifest:await (await caches.match(document.querySelector('link[rel=manifest]').href)).json(),
  apple:document.querySelector('link[rel=apple-touch-icon]').href
 }))
 const {cache,manifest}=resources
 assert.equal(manifest.display,'standalone')
 assert.ok(cache.includes('/manifest.webmanifest')&&cache.includes('/index.html'))
 assert.ok(resources.apple.endsWith('/icon-180.png'))
 for(const size of [192,512]){
  assert.ok(manifest.icons.some(i=>i.sizes===size+'x'+size&&i.purpose==='any'))
 }
 assert.ok(manifest.icons.some(i=>i.purpose==='maskable'))
 assert.ok(cache.every(c=>/^\/(index\.html|manifest\.webmanifest|icon-[\w-]+\.png)$/.test(c)))
 const devtools=await p.context().newCDPSession(p)
 const result=await devtools.send('Page.getInstallabilityErrors')
 assert.deepEqual(result.installabilityErrors.filter(e=>e.errorId!=='in-incognito'),[])
 installUrls.add(url)
 await devtools.detach()
}
async function offlineReload(p){
 await p.context().setOffline(true)
 await p.reload()
 await p.waitForSelector('.metrics')
 assert.ok(await p.evaluate(()=>performance.getEntriesByType('navigation')[0].workerStart>0))
}
async function simple(browser,edition){
 const url=await serve('dist/'+edition)
 const p=await browser.newPage({viewport:{width:390,height:820}})
 await ready(p,url)
 assert.equal(await p.locator('.metric').count(),4)
 await p.click('.profile')
 await p.click('#popup [data-job=install]')
 assert.match(await p.locator('dialog').innerText(),/Home Screen/)
 await p.keyboard.press('Escape')
 if(edition==='demo'){
  for(let n=0;n<5;n++){
   await p.click('[data-job=quick]');await p.click('[data-type=Expense]')
   await p.fill('input[name=name]','Trial '+n)
   await p.fill('input[name=amount]','1.25')
   await p.fill('input[name=category]','Meals')
   await p.click('#entry [type=submit]')
  }
  await p.click('[data-job=quick]');await p.click('[data-type=Expense]')
  assert.match(await p.locator('dialog').innerText(),/5 of 5/)
  await p.keyboard.press('Escape')
  await p.click('.activity:has-text("Olive & Co.")')
  assert.match(await p.locator('dialog').innerText(),/Free demo/)
  assert.equal(await p.evaluate(()=>localStorage.getItem('clover-budget-ops-v1')),null)
 }else{
  assert.ok(await p.evaluate(()=>localStorage.getItem('clover-budget-ops-v1')))
  assert.equal(await p.locator('#signin').count(),0)
 }
 await offlineReload(p)
 if(edition==='demo')assert.equal(await p.evaluate(()=>w.transactions.filter(r=>!r.sample).length),5)
 await p.close()
 console.log(edition+' manifest, installability, storage, edition gates and offline reload passed')
}
async function online(browser){
 const url=await serve('dist/online')
 const page=await browser.newPage()
 const key='clover-online-local-v1'
 const password='local test passphrase 23'
 const add=async name=>{
  await page.click('[data-job=quick]')
  await page.click('[data-type=Income]')
  await page.fill('input[name=name]',name)
  await page.fill('input[name=amount]','12.34')
  await page.fill('input[name=category]','Test')
  await page.click('#entry [type=submit]')
  await page.waitForSelector('dialog[open]',{state:'hidden'})
 }
 const enter=async(p,pass)=>{
  await p.fill('input[name=pass]',pass)
  await p.click('form [type=submit]')
 }
 await ready(page,url)
 await add('Device record')
 await page.reload()
 assert.ok(await page.evaluate(k=>localStorage.getItem(k).includes('Device record')&&!localStorage.getItem('clover-budget-ops-v1'),key))
 await page.click('.navfoot [data-k=settings]')
 await page.click('[data-job=protect]')
 await page.fill('input[name=verify]',password)
 await enter(page,password)
 await page.waitForSelector('[data-job=lockNow]')
 assert.ok(await page.evaluate(k=>!localStorage.getItem(k).includes('Device record'),key))
 await page.click('nav [data-k=dashboard]')
 await page.context().setOffline(true)
 await add('Offline record')
 await page.reload()
 await page.waitForSelector('#unlock')
 assert.equal(await page.locator('.metric').count(),0)
 await enter(page,'wrong test passphrase')
 await page.waitForSelector('#unlock [role=alert]:not(:empty)')
 assert.equal(await page.locator('.metric').count(),0)
 await enter(page,password)
 await page.waitForSelector('.metrics')
 assert.ok(await page.evaluate(()=>w.transactions.some(r=>r.name==='Offline record')))
 await page.click('.navfoot [data-k=settings]')
 await page.click('[data-job=backup]')
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('[data-job=protectedCopy]')])
 const backup=fs.readFileSync(await download.path())
 assert.ok(!backup.toString().includes('Offline record'))
 const other=await browser.newPage()
 monitor(other)
 await other.goto(url)
 assert.ok(await other.evaluate(()=>!w.transactions.some(r=>r.name==='Device record')))
 await other.locator('#file').setInputFiles({name:'private.json',mimeType:'application/json',buffer:backup})
 await enter(other,password)
 await other.waitForSelector('#dialog-title:text("Restore backup?")')
 await other.click('dialog [type=submit]')
 await other.waitForSelector('dialog[open]',{state:'hidden'})
 assert.ok(await other.evaluate(()=>w.transactions.some(r=>r.name==='Offline record')))
 await page.click('section [data-job=lockNow]')
 await page.waitForSelector('#unlock')
 await enter(page,password)
 await page.click('.navfoot [data-k=settings]')
 await page.click('[data-job=unprotect]')
 await enter(page,password)
 await page.waitForSelector('[data-job=protect]')
 await offlineReload(page)
 assert.ok(await page.evaluate(k=>localStorage.getItem(k).includes('Offline record'),key))
 await other.close()
 await page.close()
 console.log('Hosted local persistence, optional lock, wrong passphrase, offline edits, backup portability and profile isolation passed')
}
async function run(){
 const browser=await chromium.launch({channel:process.env.CLOVER_BROWSER||'chrome',headless:true})
 try{
  await simple(browser,'demo')
  await simple(browser,'buyer')
  await online(browser)
  assert.deepEqual(errors,[])
  const normal=await chromium.launchPersistentContext('',{channel:process.env.CLOVER_BROWSER||'chrome',headless:true})
  try{
   const p=await normal.newPage()
   const cdp=await normal.newCDPSession(p)
   for(const url of installUrls){
    await p.goto(url)
    await p.waitForFunction(()=>navigator.serviceWorker.controller!==null)
    const errors=await cdp.send('Page.getInstallabilityErrors')
    assert.deepEqual(errors.installabilityErrors,[])
   }
   assert.equal(installUrls.size,3)
   console.log('Non-private Chrome installation checks passed for all three sites')
  }finally{await normal.close()}
 }catch(error){
  for(const context of browser.contexts())for(const page of context.pages())console.error((await page.locator('body').innerText()).slice(0,300))
  throw error
 }finally{
  await browser.close()
  for(const server of servers)server.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
