const run=require('./browser.cjs')
run(async(page,url)=>{
 await page.goto(url)
 await page.evaluate(()=>document.fonts.ready)
 for(const width of [1440,1280,1024,768,390,320]){
  await page.setViewportSize({width,height:width===1440?980:width===1280?800:width>1000?768:900})
  await page.screenshot({path:'tests/'+width+'.png',fullPage:true})
  console.log(width,await page.evaluate(()=>[document.body.scrollWidth,Array.from(document.querySelectorAll('.metric,.itemname,.rowhead,.donut,.dashgrid,.pagehead')).filter(x=>x.scrollWidth>x.clientWidth).map(x=>x.className)]))
 }
})
