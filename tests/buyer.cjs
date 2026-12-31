const assert=require('node:assert/strict')
const run=require('./browser.cjs')

run(async(p,url)=>{
 const empty=async()=>{
  assert.equal(await p.evaluate(()=>EDITION==='buyer'&&
   [db.business,db.personal].every(space=>tables.every(k=>space[k].length===0))&&
   !hasDemo()&&db.name==='Planner'&&db.business.name==='My business'),true)
  assert.deepEqual(await p.locator('.metric strong').allTextContents(),Array(4).fill('$0.00'))
  assert.equal(await p.locator('[data-job=removeDemo]').count(),0)
 }
 const loadLegacy=async value=>{
  await p.evaluate(raw=>localStorage.setItem(dbKey,raw),JSON.stringify(value))
  await p.reload()
 }
 await p.goto(url)
 await empty()
 await p.click('[data-job=quick]')
 await p.click('#popup [data-type=Income]')
 await p.fill('input[name=name]','First sale')
 await p.fill('input[name=amount]','23.45')
 await p.fill('input[name=category]','Sales')
 await p.click('#entry [type=submit]')
 await p.reload()
 assert.equal(await p.evaluate(()=>w.transactions.length===1&&overview(month).received===2345),true)
 const first=await p.evaluate(()=>w.transactions[0])
 const examples=await run.examples(p)
 await loadLegacy(examples)
 await empty()
 await p.reload()
 await empty()

 const mixed=structuredClone(examples)
 mixed.name='Jamie'
 mixed.business.name='My shop'
 mixed.business.transactions.unshift(first)
 mixed.personal.transactions.push(first)
 await loadLegacy(mixed)
 await p.reload()
 assert.equal(await p.evaluate(()=>!hasDemo()&&db.name==='Jamie'&&w.name==='My shop'),true)
 assert.deepEqual(await p.evaluate(()=>[w.transactions,db.personal.transactions]),[[first],[first]])

 for(const change of [
  s=>{s.clients[0].notes='Keep this'},
  s=>{s.inventory[0].qty++},
  s=>{s.tasks.unshift({...s.tasks[0],id:'my-task',sample:false})}
 ]){
  const modified=structuredClone(examples)
  change(modified.business)
  await loadLegacy(modified)
  assert.deepEqual(await p.evaluate(()=>db),modified)
 }
 await p.locator('#file').setInputFiles({name:'old-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(examples))})
 await p.click('dialog [type=submit]')
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>db.business),examples.business)
 console.log('Empty buyer, first entry, returning buyers, linked records and intentional restore passed')
})
