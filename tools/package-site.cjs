// Resolve one edition into an independently deployable static site.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const vm = require('node:vm')
const { Resvg } = require('@resvg/resvg-js')
const read = file => fs.readFileSync(path.join('src',file),'utf8').replace(/\r\n/g,'\n')
const digest = data => crypto.createHash('sha256').update(data)
const titles = {demo:'Free Demo',buyer:'Buyer',online:'Online'}
function assets(edition){
 const files={}
 const icons=[]
 const brand=vm.runInNewContext(read('icons.js')+'\nlogo').replace(/^<svg[^>]*>|<\/svg>$/g,'').replaceAll('currentColor','#F8F5EF')
 for(const [size,mask] of [[180,false],[192,false],[512,false],[512,true],[32,false]]){
  const name='icon-'+size+(mask?'-maskable':'')+'.png'
  const scale=mask?0.68:0.8
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 40 40"><rect width="40" height="40" fill="#34483B"/><g transform="translate(${20*(1-scale)} ${20*(1-scale)}) scale(${scale})">${brand}</g></svg>`
  files[name]=new Resvg(svg).render().asPng()
  if(size>=192)icons.push({src:'./'+name,sizes:size+'x'+size,type:'image/png',purpose:mask?'maskable':'any'})
 }
 const name='Clover '+titles[edition]
 files['manifest.webmanifest']=JSON.stringify({
  name:name+' – Budget Planner',short_name:name,id:'./?app='+edition,lang:'en',
  description:'Budget and business planning with Clover',start_url:'./',scope:'./',
  display:'standalone',theme_color:'#34483B',background_color:'#F8F5EF',
  categories:['finance','productivity','business'],icons
 },null,2)
 return files
}
function build(edition,options={}){
 if(!Object.hasOwn(titles,edition))throw Error('Choose demo, buyer or online.')
 const online=edition==='online',demo=edition==='demo'
 const files=assets(edition)
 const parts=['icons','model','dashboard','views','forms','pwa',edition==='buyer'?'buyer':'samples',...(demo?['demo']:online?['local-lock']:[]),'app']
 const script="\n'use strict';\nconst EDITION="+JSON.stringify(edition)+";\n"+parts.map(p=>read(p+'.js')).join('\n')+'\n'
 new Function(script)
 const policy=[
  "default-src 'none'", "script-src 'self' 'sha256-"+digest(script).digest('base64')+"'",
  "style-src 'self' 'unsafe-inline'", "font-src 'self' data:", "img-src 'self' data:",
  "connect-src 'none'", "base-uri 'none'", "object-src 'none'",
  "worker-src 'self'", "manifest-src 'self'", "form-action 'none'"
 ].join('; ')
 files['index.html']=read('shell.html')
  .replace('CLOVER_CSP',()=>policy).replace('APP_NAME','Clover '+titles[edition])
  .replace('/* app-style */',()=>read('style.css').replace('EMBED_FONT',fs.readFileSync('src/dmsans.woff2').toString('base64')))
  .replace('/* app-code */',()=>script).replace('FONT_LICENSE',()=>read('dmsans-license.txt'))
 const hash=crypto.createHash('sha256')
 for(const [name,data] of Object.entries(files))hash.update(name).update(data)
 const worker=read('sw.js')
 files['sw.js']=worker.replace('CACHE_TAG',edition+'-'+hash.update(worker).digest('hex').slice(0,16))
  .replace('HTML_INTEGRITY','sha256-'+digest(files['index.html']).digest('base64'))
  .replace('STATIC_FILES',JSON.stringify(Object.keys(files).filter(n=>!n.endsWith('.txt'))))
 if(edition==='buyer')files['Start here.txt']=read('Start here.txt')
 const folder=options.output||path.join('dist',edition)
 const output=(dir,includeConfig)=>{
  fs.mkdirSync(dir,{recursive:true})
  for(const [name,data] of Object.entries(files))fs.writeFileSync(path.join(dir,name),data)
  if(includeConfig){
   const settings=JSON.parse(fs.readFileSync('vercel.json','utf8'))
   Object.assign(settings,{installCommand:'',buildCommand:null,outputDirectory:'.'})
   fs.writeFileSync(path.join(dir,'vercel.json'),JSON.stringify(settings,null,2)+'\n')
  }
 }
 output(folder,!options.production)
 if(edition==='buyer'&&!options.output)output('All-in-One Business Operations Manager',false)
 console.log(titles[edition]+' → '+folder)
}
module.exports={build,editions:Object.keys(titles)}
