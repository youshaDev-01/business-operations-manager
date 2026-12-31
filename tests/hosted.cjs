const run=require('./browser.cjs')
const assert=require('node:assert/strict')
const http=require('http'),fs=require('fs')
const server=http.createServer((req,res)=>{
 const script=req.url.endsWith('sw.js')
 res.writeHead(200,{'Content-Type':script?'application/javascript':'text/html; charset=utf-8'})
 res.end(fs.readFileSync('All-in-One Business Operations Manager/'+(script?'sw.js':'index.html')))
})
run(async(p,url)=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 try{
 await p.context().setOffline(false)
 await p.goto('http://127.0.0.1:'+server.address().port+'/')
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await p.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 server.close()
 await p.context().setOffline(true)
 await p.reload()
 assert.ok(await p.locator('.metric').count()===4)
 assert.equal(await p.evaluate(()=>performance.getEntriesByType('navigation')[0].workerStart>0),true)
 console.log('Offline cached reload passed')
 } finally{server.close()}
})
