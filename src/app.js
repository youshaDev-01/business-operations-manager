let view='dashboard',range=6,shownCategories=[],year=+month.slice(0,4),board=true
let query='',filter='',subset=null,toastTimer
const popup=$('#popup'),hint=$('#hint')
function toast(message){
 const el=$('#toast')
 clearTimeout(toastTimer)
 el.textContent=message;el.hidden=false
 toastTimer=setTimeout(()=>el.hidden=true,3800)
}
function hidePop(){popup.hidden=true;hint.hidden=true}
function render(){
 hidePop()
 document.documentElement.dataset.theme=db.theme
 $('#side').innerHTML=sidebar()
 $('#top').innerHTML=header()
 let content
 if(view==='dashboard')content=dashboard()
 else if(view==='calendar') content=calendar()
 else if(view==='settings')content=settings()
 else if(view==='help')content=help()
 else if(['budgets','savings','debts'].includes(view))content=plans(view)
 else content=records(view)
 $('#page').innerHTML=(saveError?`<div class="warning">${esc(saveError)} ${btn('backup','Export backup','download','','link')}</div>`:'')+pageHead(view)+content+(hasDemo()?`<footer>${icon('info',15)} Includes sample data ${btn('removeDemo','Start fresh','','','link')}</footer>`:'')
 fitAmounts()
}
function fitAmounts(){
 const numbers=$$('.metric strong,.miniCard strong,.donut b')
 for(const e of numbers){e.style.fontSize='';e.classList.remove('wrap-money')}
 for(const e of numbers){
  if(!e.clientWidth)continue
  if(e.scrollWidth>e.clientWidth+1){
   const size=parseFloat(getComputedStyle(e).fontSize)*e.clientWidth/e.scrollWidth-1
   e.style.fontSize=Math.max(13,size)+'px'
   if(e.scrollWidth>e.clientWidth+1)e.classList.add('wrap-money')
  }
 }
 const safe=$('.safe strong')
 if(safe)safe.parentNode.classList.toggle('crowded',safe.offsetWidth>safe.parentNode.clientWidth*.69)
}
async function commit(change,message){
 const before=JSON.stringify(db),oldMonth=month
 change()
 const error=edition.check(before)||financialIssue()
 if(error){
  db=JSON.parse(before);w=db[db.active];month=oldMonth
  if(!modal.open)toast(error)
  return error
 }
 try{
  const raw=JSON.stringify(db)
  if(readFailed)throw Error()
  const pending=edition.persist(raw)
  if(pending)await pending
  saveError=''
 }catch(err){
  saveError=err.message==='Another tab changed this planner.'?'This planner changed in another tab. Export your edits, then reload.':'Could not save to this browser. Export a backup before closing.'
 }
 modal.close()
 render()
 if(message||saveError)toast(saveError||message)
}
function go(k){
 modal.close();document.body.classList.remove('open')
 view=k;query='';filter='';subset=null
 render()
 window.scrollTo(0,0)
 $('#page').focus({preventScroll:true})
}
function menu(anchor,items){
 if(!anchor?.isConnected)return
 popup.className=anchor.dataset.job==='quick'?'quick-menu':''
 const a=anchor.getBoundingClientRect()
 popup.innerHTML=items.map(([job,label,i,k,extra])=>btn(job,label,i,k||'','choice',extra||'')).join('')
 popup.hidden=false
 popup.style.left=Math.max(10,Math.min(innerWidth-popup.offsetWidth-10,a.left<260?a.left:a.right-popup.offsetWidth))+'px'
 popup.style.top=(a.bottom+popup.offsetHeight+14<innerHeight?a.bottom+7:Math.max(10,a.top-popup.offsetHeight-7))+'px'
 popup.querySelector('button')?.focus({preventScroll:true})
}
function spaces(){
 const select=id=>`<button class="spaceoption" data-job="switch" data-k="${id}">${tag(id==='business'?'store':'user')}<span class="itemname">${esc(db[id].name)}<small>${id==='business'?'Business':'Personal'} workspace</small></span>${db.active===id?icon('check'):''}</button>`
 show('Switch workspace',select('business')+select('personal')+`<p>Each workspace has its own records and budget. Profile and currency are shared.</p><div class="actions">${btn('preferences','Edit profile','edit')}${hasDemo()?btn('removeDemo','Remove sample data','trash','','btn danger'):''}</div>`)
}
function samplesInUse(space){
 const sampleIds=new Set(tables.flatMap(k=>space[k].filter(r=>r.sample).map(r=>r.id)))
 return tables.some(k=>space[k].some(r=>!r.sample&&[r.client,r.account,r.project].some(x=>sampleIds.has(x))))
}
function removeDemo(){
 if(samplesInUse(w))return show('Sample records in use','<p>Some of your own records use a sample client, project, savings goal or debt. Reassign those links before removing sample data.</p>'+btn('close','Got it'))
 form('Set up your workspace',`<p class="full">Remove sample data from ${esc(w.name)}, including edits to the examples. Records you created will stay.</p>`+
 input('owner','Your name',db.name==='Olivia Morgan'?'':db.name,'text','placeholder="Your name"',true)+
 input('studio','Business name',w.name==='Willow Studio'?'':w.name,'text','placeholder="My business"')+
 selectField('currency','Currency',currencies,db.currency)+
 `<small class="full">Name and currency apply to both workspaces. Existing amounts are not converted. You can change these in Settings.</small>`,
 'Remove samples',d=>commit(()=>{
  db.name=d.owner||'Planner'
  db.currency=d.currency
  w.name=d.studio||'My business'
  for(const k of tables)w[k]=w[k].filter(r=>!r.sample)
  month=now
 },'Your workspace is ready'))
}
function picker(){
 show('Choose a month',`<div class="line">${small('yearPrev','left','Previous year')}<h2>${year}</h2>${small('yearNext','right','Next year')}</div><div class="months">${Array.from({length:12},(_,i)=>{
 const m=year+'-'+pad(i+1)
 return btn('chooseMonth',fmt(m,{month:'long'}),'',m,'btn '+(m===month?'primary':''))
 }).join('')}</div>${btn('today','This month','calendar','','link')}`)
}
function calculation(){
 const a=overview(month)
 const parts=[['Income',a.received],['Expenses',-a.spent],['Net savings transfers',-a.saved],['Remaining balance',a.balance],['Unpaid bills & payroll',-a.reserved],['Safe to spend',a.safe]]
 show('Safe to spend',`<p>${prettyMonth(month)} · ${esc(w.name)}</p>${parts.map(([l,n])=>`<div class="line calc"><span>${l}</span><b>${money(n)}</b></div>`).join('')}<p>Unpaid items include overdue amounts and payments due through month-end. This estimate starts fresh each month and excludes unrecorded spending.</p>${a.balance<a.reserved?`<p class="negative">You’re ${money(a.reserved-a.balance)} short of covering all recorded payments.</p>`:''}${btn('go','Review transactions','swap','transactions')}`)
}
function openSpending(){
 const a=overview(month)
 show('Spending breakdown',a.breakdown.map(p=>`<button class="line calc" data-job="exact" data-k="${esc(p.name)}"><span>${esc(p.name)}</span><b>${money(p.amount)} ${icon('right',14)}</b></button>`).join('')||empty('No spending recorded.'))
}
function searchResults(value){
 const q=value.toLowerCase().trim()
 const pages=Object.keys(modules).filter(k=>enabled(k)&&modules[k][0].toLowerCase().includes(q)).map(k=>btn('go',modules[k][0],modules[k][1],k,'choice'))
 const results=q?tables.flatMap(k=>w[k].filter(t=>matches(k,t,q)).map(t=>`<button class="choice" data-job="edit" ${itemAttrs(k,t.id)}>${icon(modules[k][1])}<span class="itemname">${esc(t.name)}${muted(modules[k][0]+' · '+(t.date||t.month||t.email||w.name))}</span></button>`)):[]
 $('#results').innerHTML=pages.concat(results).join('')||empty('No matches','Try a shorter name or another category.')
}
function agenda(date){
 const list=reminders().filter(r=>date?r.date===date:r.date<=shift(today,14))
 show(date?fmt(date,{month:'long',day:'numeric',year:'numeric'}):'Reminders',(!date?'<p>Overdue and coming up in the next 14 days</p>':'')+(list.map(t=>`<button class="choice" data-job="edit" ${itemAttrs(t.source,t.id)}>${tag(modules[t.source][1],t.date<today?'rose':'sage')}<span class="itemname">${esc(t.name)}${muted(modules[t.source][0]+' · '+relative(t.date))}</span>${icon('right',16)}</button>`).join('')||empty('You’re all caught up.'))+(date?btn('new','Add task','plus','tasks','btn',`data-date="${date}"`):btn('go','See calendar','calendar','calendar','btn')))
}
function download(data,filename,type){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type}))
 a.download=filename;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function csv(){
 const records=filtered()
 if(!records.length)return toast('There are no matching records to export.')
 const omit=['id','sample','started','previous','day']
 const cols=Array.from(new Set(records.flatMap(r=>Object.keys(r).filter(k=>!omit.includes(k)))))
 function cell(v){
  let text=String(v??'')
  if(/^[\s]*[=+@-]/.test(text))text="'"+text
  return '"'+text.replaceAll('"','""')+'"'
 }
 const rows=records.map(r=>cols.map(c=>{
  const v=r[c]
  if(v==null)return ''
  if(c==='amount'||c==='cost')return (v/100).toFixed(2)
  if(c==='client')return nameOf('clients',v)
  if(c==='project')return nameOf('projects',v)
  if(c==='account')return nameOf('debts',v)||nameOf('savings',v)
  return c==='seconds'?seconds(r):v
 }))
 download('\uFEFF'+[cols,...rows].map(arr=>arr.map(cell).join(',')).join('\r\n'),'Clover-'+view+'-'+today+'.csv','text/csv;charset=utf-8')
}
function validate(data){
 const check=ok=>{if(!ok)throw Error('Invalid backup')}
 const str=v=>typeof v==='string'&&v.trim().length&&v.length<500
 const date=v=>/^\d{4}-\d\d-\d\d$/.test(v)&&iso(at(v))===v
 const num=v=>Number.isSafeInteger(v)&&v>=0
 check(data.version===1&&['business','personal'].includes(data.active)&&str(data.name)&&/^[A-Z]{3}$/.test(data.currency)&&['dark','light'].includes(data.theme)&&[0,1].includes(data.week))
 for(const space of [data.personal,data.business]){
  check(str(space.name)&&typeof space.address==='string'&&Array.isArray(space.hidden)&&space.hidden.every(k=>Object.hasOwn(modules,k)))
  const ids=new Set()
  for(const k of tables){
   check(Array.isArray(space[k]))
   for(const r of space[k]){
    check(Object.getPrototypeOf(r)===Object.prototype&&Object.values(r).every(x=>['string','number','boolean'].includes(typeof x))&&!Object.hasOwn(r,'__proto__'))
    check(str(r.name)&&str(r.id)&&!ids.has(r.id));ids.add(r.id)
    if(!['inventory','tasks','clients'].includes(k))check(num(r.amount))
    if(['bills','transactions','tasks','projects','invoices','payroll'].includes(k)||r.date)check(date(r.date))
    if(k==='invoices')check(date(r.issued)&&str(r.number))
    if(k==='transactions')check(types.includes(r.type)&&str(r.category)&&(!r.account||str(r.account)))
    if(k==='bills')check(str(r.category))
    if(k==='budgets')check(date(r.month+'-01'))
    if(k==='savings'||k==='debts')check(num(r.opening))
    if(k==='inventory')check(num(r.qty)&&num(r.low)&&num(r.cost))
    if(r.seconds!=null)check(num(r.seconds))
    if(r.started!=null)check(num(r.started))
    if(r.day!=null)check(num(r.day))
    if(r.frequency)check(freq.includes(r.frequency))
    if(statusOptions[k]&&!['transactions','inventory'].includes(k))check(statusOptions[k].includes(r.status))
    if(r.status==='Paid')check(date(r.paid))
   }
  }
  const temp=w
  try{w=space;check(!financialIssue())}finally{w=temp}
 }
}
$('#file').onchange=async e=>{
 if(EDITION==='demo'||!db)return
 const file=e.target.files[0]
 e.target.value=''
 if(!file)return
 try{
  const data=JSON.parse(await file.text())
  const ask=value=>confirmRestore(value,file.name)
  if(edition.restore?.(data,ask))return
  validate(data)
  ask(data)
 }catch{show('Unable to restore','<p>Choose a valid Clover JSON backup. No records were changed.</p>'+btn('restore','Choose backup','upload'))}
}
function confirmRestore(data,filename){
  const protection=EDITION==='online'?(edition.protected()?' Your current local passphrase will stay in use.':' Restored records will be readable in this browser until you enable a local passphrase.'):''
  confirmAction('Restore backup?','Replace both workspaces and settings with '+filename+'? Export a backup of your current data first if you need to keep it.'+protection,'Restore backup',async()=>{
   if(JSON.stringify(data).length>4900000)return 'This backup is too large for browser storage.'
   try{
    // A deliberate restore must keep all imported records, including examples.
    if(EDITION==='buyer')data.buyerSetup=true
    await edition.persist(JSON.stringify(data))
    readFailed=false;db=data;w=db[db.active];saveError='';month=now;go('dashboard');toast('Backup restored')
   }catch{return 'Storage unavailable. Your existing records are unchanged.'}
  })
}
function changeTask(id,status){
 const r=find('tasks',id)
 if(!r)return
 commit(()=>{const old={...r};r.status=status;complete('tasks',r,old)},status==='Done'?'Task completed':'Task updated')
}
function actions(el){
 const {job,k,id}=el.dataset, r=tables.includes(k)?find(k,id):null
 if(job==='install'){installApp();return}
 if(job==='close'){modal.close();return}
 if(!db||!edition.allow(job,k,r))return
 switch(job){
 case 'menu':document.body.classList.add('open');$('#side .mobile').focus();break
 case 'menuClose':document.body.classList.remove('open');break
 case 'go':go(k);break
 case 'spaces':spaces();break
 case 'switch':month=now;view='dashboard';commit(()=>{db.active=k;w=db[k]});go('dashboard');break
 case 'profile':menu(el,[['preferences','Edit profile','user'],...edition.profile(),['install','Install app','download'],['go','Settings','settings','settings'],['go','Help & guide','help','help']]);break
 case 'storage':show('Saved on this device',`<p>${esc(saveError||'Your data lives in this browser. Use a backup to keep a copy or move between devices.')}</p>${btn('backup','Export backup','download','','btn primary')} ${btn('go','Settings','settings','settings')}`);break
 case 'alerts':agenda();break
 case 'theme':commit(()=>{db.theme=db.theme==='light'?'dark':'light'});break
 case 'preferences':preferences();break
 case 'custom':custom();break
 case 'removeDemo':removeDemo();break
 case 'quick':menu(el,[['new','Expense','expense','transactions','data-type="Expense"'],['new','Income','income','transactions','data-type="Income"'],...['bills','tasks','savings','debts','budgets',...businessKeys].filter(enabled).map(key=>['new',({payroll:'Payroll payment',inventory:'Inventory item',savings:'Savings goal'})[key]||modules[key][2][0].toUpperCase()+modules[key][2].slice(1),modules[key][1],key])]);break
 case 'search':show('Search workspace','<input id="global" type="search" aria-label="Search workspace" placeholder="Search names, categories or pages..." autocomplete="off"><div id="results"></div>');searchResults('');break
 case 'period':year=+month.slice(0,4);picker();break
 case 'yearPrev':case 'yearNext':year=Math.max(1900,Math.min(2199,year+(job==='yearPrev'?-1:1)));picker();break
 case 'chooseMonth':case 'today':case 'prev':case 'next':
  month=job==='chooseMonth'?k:job==='today'?now:move(month,job==='prev'?-1:1)
  if(month<'1900-01'||month>'2199-12')month=now
  modal.close();render();break
 case 'range':menu(el,[3,6,12].map(n=>['setRange','Last '+n+' months',range===n?'check':'calendar',n]));break
 case 'setRange':range=Number(k);render();break
 case 'safe':calculation();break
 case 'metric':go('transactions');filter=k==='income'?'Income':'';if(k==='expense')subset=overview(month).breakdown.map(p=>p.name);render();break
 case 'breakdown':openSpending();break
 case 'category':case 'exact':{
  const group=job==='exact'?[k]:shownCategories[k].name==='Other categories'?overview(month).breakdown.filter(p=>!shownCategories.slice(0,4).some(g=>g.name===p.name)).map(p=>p.name):[shownCategories[k].name]
  go('transactions');subset=group;render();break}
 case 'clear':subset=null;render();break
 case 'day':agenda(k);break
 case 'new':edit(k,null,{date:el.dataset.date,name:el.dataset.name,type:el.dataset.type,status:el.dataset.status});break
 case 'edit':edit(k,id);break
 case 'delete':deleteRecord();break
 case 'transfer':edit('transactions',null,{account:id,type:k==='debts'?'Debt payment':'Savings deposit',name:r.name});break
 case 'paid':markPaid(k,id);break
 case 'adjust':stock(id);break
 case 'copy':{
  const from=w.budgets.filter(t=>t.month===move(month,-1)&&!w.budgets.some(b=>b.month===month&&b.name===t.name))
  if(!from.length)return toast('No new limits to copy from last month.')
  commit(()=>w.budgets.push(...from.map(t=>({...t,id:uid(),month,sample:false}))),'Copied '+from.length+' limits')
  break}
 case 'print':printInvoice(id);break
 case 'done':changeTask(id,'Done');break
 case 'timer':commit(()=>{const active=r.started;w.tasks.filter(t=>t.started).forEach(pause);if(!active){r.started=Date.now();r.status='In progress'}},r.started?'Timer stopped':'Timer started');break
 case 'board':board=!board;render();break
 case 'csv':csv();break
 case 'backup':download(JSON.stringify(db,null,2),'Clover-backup-'+today+'.json','application/json');break
 case 'restore':$('#file').click();break
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-job]')
 if(modal.inert)return
 if(e.target===modal){
  const b=modal.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()
 }
 hidePop()
 if(el)actions(el)
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const fields=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,e.target.elements.namedItem(k)?.type==='password'?v:v.trim()]))
 const error=await currentForm(fields)
 if(error&&$('#formerror'))$('#formerror').textContent=error
})
document.addEventListener('input',e=>{
 if(e.target.id==='filterText'){query=e.target.value;$('#records').innerHTML=recordList()}
 if(e.target.id==='global')searchResults(e.target.value)
})
document.addEventListener('change',e=>{
 const a=e.target
 if(a.id==='filter'){filter=a.value;$('#records').innerHTML=recordList()}
 if(a.name==='type') $('#txfields').innerHTML=txFields(a.value)
 if(a.name==='status'&&$('#paidfield'))$('#paidfield').innerHTML=paidField(a.value)
})
document.addEventListener('keydown',e=>{
 if(modal.inert){e.preventDefault();return}
 if(!popup.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault()
  const buttons=Array.from(popup.children),i=buttons.indexOf(document.activeElement)
  buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
 }
 if(e.key==='Escape'){hidePop();if(!modal.open)document.body.classList.remove('open')}
 if(db&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!modal.open){e.preventDefault();actions($('.search'))}
 if(e.target.id==='global'&&e.key==='Enter')$('#results button')?.click()
})
document.addEventListener('pointerover',e=>{
 const el=e.target.closest('[data-tip]')
 if(!el||e.pointerType==='touch'){hint.hidden=true;return}
 const b=el.getBoundingClientRect()
 hint.textContent=el.dataset.tip;hint.hidden=false
 hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,b.x+(b.width-hint.offsetWidth)/2))+'px'
 hint.style.top=Math.max(6,b.y-hint.offsetHeight-5)+'px'
})
document.addEventListener('pointerout',e=>{if(e.target.closest('[data-tip]'))hint.hidden=true})
window.addEventListener('scroll',hidePop)
window.addEventListener('resize',()=>{hidePop();fitAmounts()})
document.fonts.ready.then(fitAmounts)
let dragging
document.addEventListener('dragstart',e=>{dragging=e.target.closest('.taskcard')?.dataset.id;if(dragging)e.dataTransfer.setData('text/plain',dragging)})
document.addEventListener('dragover',e=>{if(dragging&&e.target.closest('.lane'))e.preventDefault()})
document.addEventListener('drop',e=>{const lane=e.target.closest('.lane');if(lane&&dragging){e.preventDefault();changeTask(dragging,lane.dataset.lane)}})
document.addEventListener('dragend',()=>dragging=null)
setInterval(()=>{
 if(!w)return
 const r=w.tasks.find(t=>t.started)
 if(r)$$('[data-clock]').forEach(el=>el.textContent=duration(seconds(r)))
 if(!modal.open&&today!==iso(new Date())){
  today=iso(new Date());if(month===now)month=today.slice(0,7);now=today.slice(0,7);render()
 }
},1000)
window.addEventListener('storage',e=>{
 if(EDITION!=='demo'&&e.key===dbKey&&!modal.open&&!saveError&&e.newValue&&!edition.protected?.()){
  try{const next=JSON.parse(e.newValue);validate(next);db=next;w=db[db.active];previousRaw=e.newValue;go('dashboard');toast('Updated from another tab')}catch{}
 }
})
edition.start()
