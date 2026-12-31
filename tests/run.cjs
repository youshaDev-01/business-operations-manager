const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const fs=require('node:fs')
function run(file,args=[],env={},failure=false){
 const p=spawnSync(process.execPath,[file,...args],{stdio:failure?'pipe':'inherit',env:{...process.env,...env}})
 if(p.error)throw p.error
 if(failure){assert.notEqual(p.status,0);assert.match(String(p.stderr),/CLOVER_EDITION/)}
 else assert.equal(p.status,0,file+' '+args.join(' ')+' failed')
}
run('build.cjs',['vercel'],{CLOVER_EDITION:''},true)
for(const edition of ['demo','buyer','online']){
 run('build.cjs',[edition])
 const root='dist/'+edition+'/'
 const html=fs.readFileSync(root+'index.html','utf8')
 const manifest=JSON.parse(fs.readFileSync(root+'manifest.webmanifest'))
 const integrity='sha256-'+require('node:crypto').createHash('sha256').update(html).digest('base64')
 assert.ok(fs.readFileSync(root+'sw.js','utf8').includes(integrity))
 assert.equal(manifest.id,'./?app='+edition)
 assert.ok(html.includes("const EDITION="+JSON.stringify(edition)))
 if(edition==='buyer')assert.doesNotMatch(html,/Studio retainers|Olive & Co\.|Packaging illustration/)
 assert.ok(html.includes("connect-src 'none'"))
 assert.doesNotMatch(html,/\bfetch\(|WebSocket|XMLHttpRequest|sendBeacon|\/rest\/v1\//)
 assert.ok(!fs.existsSync(root+'auth.js'))
 for(const name of ['icon-32.png','icon-180.png','icon-192.png','icon-512.png','icon-512-maskable.png']){
  const png=fs.readFileSync(root+name)
  assert.equal(png.readUInt32BE(16),parseInt(name.slice(5)))
  assert.equal(png.readUInt32BE(20),parseInt(name.slice(5)))
 }
 const deployment=JSON.parse(fs.readFileSync(root+'vercel.json'))
 assert.equal(deployment.outputDirectory,'.')
}
for(const test of ['buyer','workflows','edge','responsive','sites'])run('tests/'+test+'.cjs')
console.log('All automated checks passed')
