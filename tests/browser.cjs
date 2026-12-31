const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const {pathToFileURL} = require('url')
const path = require('path')
const url = pathToFileURL(path.resolve('All-in-One Business Operations Manager/index.html')).href
async function run(callback) {
 const browser = await chromium.launch({channel:process.env.CLOVER_BROWSER||'chrome',headless:true})
 try {
 const page = await browser.newPage({viewport:{width:1440,height:970},offline:true})
 const errors = []
 page.on('pageerror',error=>{errors.push(error);console.log('Page error',error)})
 page.on('console',msg=>{if(msg.type()==='error') console.log('console',msg.text())})
 page.setDefaultTimeout(4000)
 await callback(page,url,browser)
 if (errors.length) throw errors[0]
 } finally {await browser.close()}
}
module.exports = run
// Use an explicit fixture for workflows that require pre-existing records.
// The buyer bundle no longer contains the example studio.
run.examples = async page=>{
 const source=require('node:fs').readFileSync('src/samples.js','utf8')
 return page.evaluate('('+source+')()')
}
run.populate = async page=>{
 const data=await run.examples(page)
 await page.evaluate(value=>commit(()=>{
  db={...initial(),...value};w=db.business
 }),data)
}
if(require.main===module) run(async page=>console.log('Test browser', await page.title(),page.viewportSize()))
