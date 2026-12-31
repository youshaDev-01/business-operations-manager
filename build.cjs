const {build,editions}=require('./tools/package-site.cjs')
const target=process.argv[2]||'buyer'
if(target==='vercel'){
 const edition=process.argv[3]||process.env.CLOVER_EDITION
 if(!editions.includes(edition))throw Error('Set CLOVER_EDITION to demo, buyer or online for this project.')
 build(edition,{production:true,output:'dist/site'})
}else if(target==='all'){
 for(const edition of editions)build(edition)
}else build(target)
