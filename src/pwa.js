// Edition hooks keep the planner's screens and validation shared.
const edition={
 storage:()=>localStorage,
 status:()=>'Saved locally',
 check:()=>'',allow:()=>true,
 extra:()=>'',profile:()=>[],
 persist(raw){
  const store=edition.storage()
  if(previousRaw!==store.getItem(dbKey))throw Error('Another tab changed this planner.')
  store.setItem(dbKey,raw)
  previousRaw=raw
 },
 start(){
  initialize()
  if(!saveError&&(!previousRaw||edition.upgrade?.()))commit(()=>{})
  else render()
 }
}
let installEvent
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 installEvent=event
})
addEventListener('appinstalled',()=>{
 installEvent=null
 toast('Clover installed')
})
function installCard(){
 return `<section class="card plan">${head('Install Clover',btn('install',installed()?'Installed':'Install app','download','','btn mini'))}<p>${esc('Clover '+({demo:'Free Demo',buyer:'Buyer',online:'Online'})[EDITION])} · Open from your home screen, desktop or Dock.</p></section>`
}
async function installApp(){
 if(installed())return show('Clover is installed','<p>You’re already using the installed app.</p>')
 if(installEvent){
  const prompt=installEvent
  installEvent=null
  try{
   await prompt.prompt()
   const result=await prompt.userChoice
   if(result.outcome==='accepted')toast('Installation requested')
   return
  }catch{}
 }
 const local=location.protocol==='file:'
 show('Install Clover',`${local?'<p>Open the hosted HTTPS version in a browser to install. A downloaded HTML file runs directly. Export a backup before moving to a new location.</p>':''}
 <p><b>Android and Windows</b><br>Open in Chrome or Edge. Select Install app or Add to Home screen in the browser menu.</p>
 <p><b>iPhone and iPad</b><br>In Safari, tap Share, then Add to Home Screen. Enable Open as Web App when available and tap Add.</p>
 <p><b>Mac</b><br>In Safari choose File → Add to Dock. In Chrome or Edge use the install option in the browser menu.</p>
 <p>Open the installed app once while connected. ${EDITION==='demo'?'Each tab starts with its own trial.':'If the installed app has separate storage, use your backup to transfer records.'}</p>`)
}
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>toast('Offline cache unavailable. Check the connection and reload.'))
}
