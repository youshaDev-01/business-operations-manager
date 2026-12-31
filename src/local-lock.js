// Optional local passphrase for the hosted edition. No account or recovery service.
const deviceLock=(()=>{
 const ordinaryStart=edition.start
 const write=edition.persist
 const encoder=new TextEncoder()
 const decoder=new TextDecoder()
 let key=null,salt=null,busy=false
 const isLocked=value=>value?.format==='clover-local-lock-v1'
 const random=n=>crypto.getRandomValues(new Uint8Array(n))
 function encode(bytes){
  let out=''
  for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(out)
 }
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 async function derive(password,salt){
  const base=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function encrypted(raw,secret,seed){
  const iv=random(12)
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,encoder.encode(raw))
  return JSON.stringify({format:'clover-local-lock-v1',salt:encode(seed),iv:encode(iv),data:encode(new Uint8Array(bytes))})
 }
 async function read(record,password){
  const seed=decode(record.salt),iv=decode(record.iv)
  if(seed.length!==16||iv.length!==12)throw Error()
  const secret=await derive(password,seed)
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv},secret,decode(record.data))
  const data=JSON.parse(decoder.decode(raw))
  validate(data)
  return {seed,secret,data}
 }
 async function exclusive(fn){
  if(busy)throw Error('Save in progress')
  busy=true
  const target=modal.open?modal:document.body
  target.inert=true
  try{return await fn()}finally{target.inert=false;busy=false}
 }
 function persist(raw){
  if(!key)return write(raw)
  return exclusive(async()=>write(await encrypted(raw,key,salt)))
 }
 function passwordField(label='Passphrase',name='pass',create=false){
  return input(name,label,'','password','required minlength="12" maxlength="256" autocomplete="'+(create?'new-password':'current-password')+'"',true)
 }
 function enable(){
  if(!crypto.subtle)return show('Secure browser required','<p>Use the HTTPS version of Clover in a browser that supports Web Crypto.</p>')
  form('Set a local passphrase',`<p class="full">Choose at least 12 characters. This protects both workspaces in this browser. Keep the passphrase safe. Clover cannot recover it.</p>`+passwordField('Passphrase','pass',true)+passwordField('Repeat passphrase','verify',true),'Enable lock',async d=>{
   if(d.pass!==d.verify)return 'The passphrases don’t match.'
   if(!d.pass.trim())return 'Choose a passphrase containing more than spaces.'
   try{
    await exclusive(async()=>{
     const seed=random(16),secret=await derive(d.pass,seed)
     write(await encrypted(JSON.stringify(db),secret,seed))
     salt=seed;key=secret
    })
   }catch{return 'Could not save the lock. Check available storage or refresh if another tab changed this planner.'}
   modal.close();modal.replaceChildren();render();toast('Passphrase enabled')
  })
 }
 function disable(){
  form('Remove local passphrase',`<p class="full">This saves readable records in this browser. Previously protected backups still require the original passphrase.</p>`+passwordField(),'Remove lock',async d=>{
   try{
    await exclusive(async()=>{
     await read(JSON.parse(previousRaw),d.pass)
     write(JSON.stringify(db));key=null;salt=null
    })
   }catch{return 'Check your passphrase and browser storage.'}
   modal.close();modal.replaceChildren();render();toast('Passphrase removed')
  })
 }
 function start(){
  let raw,record
  try{
   raw=localStorage.getItem(dbKey)
   record=JSON.parse(raw)
  }catch{return ordinaryStart()}
  if(!isLocked(record))return ordinaryStart()
  const screen=document.createElement('section')
  screen.className='authscreen'
  document.body.classList.add('locked')
  document.body.append(screen)
  screen.innerHTML=`<div class="card login"><div class="brand">${logo}Clover</div>
   <h2>Unlock this planner</h2><p>Your records are saved in this browser.</p>
   <form id="unlock">${passwordField()}<p role="alert" class="negative"></p><button class="btn primary" type="submit">Unlock</button></form>
   <div class="line">${btn('install','Install app','download','','link')}<small>Online edition</small></div></div>`
  $('#unlock').onsubmit=async event=>{
   event.preventDefault()
   event.stopPropagation()
   if(busy)return
   const fields=event.currentTarget
   try{
    const result=await exclusive(()=>read(record,fields.elements.pass.value))
    if(localStorage.getItem(dbKey)!==raw){location.reload();return}
    salt=result.seed;key=result.secret
    db=result.data;w=db[db.active];previousRaw=raw
    screen.remove()
    document.body.classList.remove('locked')
    render()
   }catch{
    fields.querySelector('[role=alert]').textContent='Could not unlock this copy. Check your passphrase.'
    fields.elements.pass.focus()
   }
  }
 }
 function allow(job){
  if(busy)return false
  if(job==='protect')enable()
  else if(job==='unprotect')disable()
  else if(job==='lockNow'){
   if(saveError)return show('Save changes first','<p>Export any unsaved edits before closing this planner.</p>'+btn('backup','Export backup','download'))
   document.body.classList.add('locked')
   location.reload()
  }else if(job==='backup'&&key){
   show('Export backup',`<p>A protected backup uses your current passphrase. Choose readable JSON to restore in Buyer. Anyone with a readable file can see the records inside.</p><div class="actions">${btn('protectedCopy','Protected backup','lock','','btn primary')}${btn('plainCopy','Readable JSON','download')}</div>`)
  }else if(job==='protectedCopy'&&key){
   exclusive(()=>encrypted(JSON.stringify(db),key,salt)).then(raw=>{
    download(raw,'Clover-protected-'+today+'.json','application/json');modal.close()
   }).catch(()=>show('Export failed','<p>Could not protect this backup. Try again.</p>'))
  }else if(job==='plainCopy'&&key){
   download(JSON.stringify(db,null,2),'Clover-backup-'+today+'.json','application/json')
   modal.close()
  }else return true
  return false
 }
 function restore(record,confirm){
  if(!isLocked(record))return false
  form('Unlock backup',passwordField('Backup passphrase'),'Continue',async d=>{
   try{
    const result=await exclusive(()=>read(record,d.pass))
    confirm(result.data)
   }catch{return 'This backup could not be opened. Check your passphrase and backup file.'}
  })
  return true
 }
 addEventListener('beforeunload',event=>{if(busy){event.preventDefault();event.returnValue=true}})
 addEventListener('pageshow',event=>{if(key&&event.persisted)location.reload()})
 addEventListener('storage',event=>{
  if(event.key!==dbKey&&event.key!==null)return
  if(key||!db||event.newValue?.includes('"format":"clover-local-lock-v1"')){
   if(!busy&&!saveError)location.reload()
  }
 })
 return {start,persist,allow,restore,protected:()=>!!key,
  profile:()=>key?[['lockNow','Lock planner','lock']]:[],
  extra:()=>`<section class="card plan">${head('Local passphrase',key?btn('lockNow','Lock now','lock','','btn mini'):btn('protect','Set passphrase','lock','','btn mini'))}<p>${key?'Lock this tab or reload to require your passphrase. Close other open copies separately. CSV exports are readable.':'Optional protection for this browser. There is no online account or password recovery.'}</p>${key?btn('unprotect','Remove passphrase','','','link'):''}</section>`}
})()
Object.assign(edition,deviceLock)
