const run=require('./browser.cjs')
const assert=require('node:assert/strict')
run(async (p,url)=>{
 await p.goto(url)
 await run.populate(p)
 for(const width of [320,390,768,980,1280]){
 await p.setViewportSize({width,height:820})
 const result=await p.evaluate(async()=>{
 const errors=[]
 const check=(id,el)=>{if(el.scrollWidth>el.clientWidth+2)errors.push([id,el.scrollWidth,el.clientWidth])}
 for(const k of Object.keys(modules)){
  go(k)
  check(k,document.documentElement)
  if(tables.includes(k)){
   edit(k)
   check(k+' form',modal)
   modal.close()
   edit(k,w[k][0].id)
   check(k+' edit',modal)
   modal.close()
  }
 }
 go('dashboard')
 return errors
 })
 console.log(width,'overflow',JSON.stringify(result))
 if(width===390){
 await p.click('[data-job=quick]')
 await p.screenshot({path:'tests/quick.png'})
 await p.click('#popup [data-k=bills]')
 await p.screenshot({path:'tests/mobileform.png'})
 await p.click('dialog .iconbtn')
 await p.click('header .mobile')
 await p.click('nav [data-k=transactions]')
 await p.screenshot({path:'tests/mobiletx.png'})
 assert.ok(await p.locator('h1').textContent()==='Transactions')
 }
 }
})
