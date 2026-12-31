const modal=$('#dialog')
let currentForm=null
function show(title,html,wide=false){
 hidePop()
 modal.className=wide?'wide':''
 modal.innerHTML=`<div class="modalhead"><h2 id="dialog-title">${esc(title)}</h2>${small('close','x','Close dialog')}</div><div class="modalbody">${html}</div>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 const first=modal.querySelector('[autofocus],input:not([type="hidden"]),select')
 first?.focus({preventScroll:true})
}
function form(title,body,submit,callback,del=false){
 currentForm=callback
 show(title,`<form id="entry"><div class="fields">${body}</div><p id="formerror" class="negative" role="alert"></p><div class="buttons">${del?small('delete','trash','Delete record','','danger'):''}${btn('close','Cancel')}<button type="submit" class="btn primary">${esc(submit)}</button></div></form>`)
}
function confirmAction(title,text,submit,fn){
 form(title,`<p class="full">${esc(text)}</p>`,submit,fn)
}
const field=(name,label,control,wide=false)=>`<label class="field ${wide?'full':''}"><span>${esc(label)}</span>${control}</label>`
const input=(name,label,value='',type='text',args='',wide=false)=>field(name,label,`<input type="${type}" name="${name}" value="${esc(value)}" ${args} ${type==='text'?'maxlength="100"':''}>`,wide)
const selectField=(name,label,list,v,wide=false,required=false)=>field(name,label,`<select name="${name}" ${required?'required':''}>${options(list,v)}</select>`,wide)
const amountField=(name,label,v,min=0.01)=>input(name,label+' ('+db.currency+')',v!=null?(v/100).toFixed(2):'','number',`required step=".01" min="${min}" max="999999999.99" inputmode="decimal"`)
const dateField=(name,label,v,required=true)=>input(name,label,v,'date',(required?'required ':'')+'min="1900-01-01" max="2199-12-31"')
const notesField=(v='',name='notes',label='Notes (optional)')=>field(name,label,`<textarea name="${name}" maxlength="3000" rows="2">${esc(v)}</textarea>`,true)
const freq=['Once','Weekly','Monthly','Yearly']
const selectLink=(k)=>[['','None'],...w[k].map(t=>[t.id,t.name])]
let editing=null
function txFields(type,r={}){
 const loan=type==='Debt payment',transfer=type.startsWith('Savings')
 if(loan||transfer){
  const k=loan?'debts':'savings',label=loan?'debt':'goal'
  if(!w[k].length)return `<div class="full formnote">Create a ${label} to record this transaction. ${btn('new','Add '+label,'plus',k,'link')}</div>`
  return selectField('account',loan?'Debt':'Savings goal',selectLink(k).slice(1),r.account,true,true)
 }
 const choices=type==='Income'?incCats:cats()
 return field('category','Category',`<input list="categories" name="category" required maxlength="48" placeholder="Select or type a category" value="${esc(r.category||'')}"><datalist id="categories">${options([...new Set([...choices,...w.budgets.map(b=>b.name),...w.transactions.filter(t=>t.type===type).map(t=>t.category)])])}</datalist>`,true)
}
const paidField=(s,d)=>s==='Paid'?dateField('paid','Payment date',d||today):''
function edit(k,id,seed={}){
 const old=find(k,id),r=old||seed, date=r.date||(['transactions','tasks'].includes(k)?monthDate():today)
 const name=(label,optional=false)=>input('name',label,r.name,'text',optional?'':'required',true)
 const amount=amountField('amount','Amount',r.amount)
 const status=statusOptions[k]?selectField('status','Status',statusOptions[k],r.status):''
 const repeat=selectField('frequency','Repeat',freq,r.frequency)
 const due=dateField('date','Due date',date)
 const client=selectField('client','Client',selectLink('clients'),r.client,true)
 let body='',title=(old?'Edit ':'Add ')+modules[k][2]
 switch(k){
 case 'transactions':{
  const type=r.type||'Expense'
  body=selectField('type','Type',EDITION==='demo'?types.slice(0,2):types,type,true)+name('Description')+amount+dateField('date','Date',date)+`<div class="subfields" id="txfields">${txFields(type,r)}</div>`
  break}
 case 'budgets':{
  const choices=[...new Set([...cats(),...overview(month).breakdown.map(p=>p.name),'Debt'])]
  body=field('name','Spending category',`<input name="name" value="${esc(r.name)}" list="budgetcats" required maxlength="48" placeholder="Select or type a category"><datalist id="budgetcats">${options(choices)}</datalist>`,true)+amountField('amount','Spending limit',r.amount)+input('month','Month',r.month||month,'month','required min="1900-01" max="2199-12"')
  break}
 case 'savings':case 'debts':{
  const loan=k==='debts'
  body=name(loan?'Debt name':'Goal name')+amountField('amount',loan?'Original amount':'Target',r.amount)+amountField('opening',loan?'Opening debt':'Opening savings',r.opening??(loan?undefined:0),0)+dateField('date',loan?'Next due date':'Target date',r.date||'',false)+`<small class="full">Record new ${loan?'payments':'deposits and withdrawals'} in Transactions. Opening balances apply to all months.</small>`
  break}
 case 'bills':case 'payroll':case 'invoices':{
  const invo=k==='invoices',bill=k==='bills'
  body=name(invo?'Description of work':bill?'Bill name':'Employee name')
  if(invo)body+=client+input('number','Invoice number',r.number||'INV-'+(Math.max(100,...w.invoices.map(i=>Number(i.number.match(/^INV-(\d{1,10})$/)?.[1])||0))+1),'text','required')+dateField('issued','Issue date',r.issued||today)
  if(bill)body+=input('category','Category',r.category||'','text','required list="billcats" maxlength="48"')+`<datalist id="billcats">${options(cats())}</datalist>`+repeat
  if(k==='payroll')body+=input('role','Role or pay period',r.role,'text','',true)
  body+=amount+due+status+`<div class="subfields" id="paidfield">${paidField(r.status,r.paid)}</div><small class="full">Marking this as paid adds ${invo?'income':'an expense'} to your transactions on the payment date.</small>`
  break}
 case 'clients':body=name('Client or company name')+input('contact','Contact person',r.contact)+status+input('email','Email',r.email,'email','maxlength="150"')+input('phone','Phone',r.phone,'tel','maxlength="50"');break
 case 'projects':body=name('Project name')+client+amountField('amount','Project value',r.amount||0,0)+due+status;break
 case 'inventory':body=name('Product name')+input('sku','SKU',r.sku)+amountField('cost','Unit cost',r.cost,0)+input('qty','Units in stock',r.qty??0,'number','required step="1" min="0" max="1000000"')+input('low','Low stock at',r.low??5,'number','required step="1" min="0" max="1000000"');break
 case 'tasks':body=name('Task name')+status+selectField('priority','Priority',['Normal','High','Low'],r.priority)+due+repeat+(personal()?'':selectField('project','Project',selectLink('projects'),r.project)+input('assignee','Assigned to',r.assignee));break
 }
 editing={k,id}
 form(title,body+notesField(r.notes),old?'Save changes':'Save '+modules[k][2],data=>{
  if(!data.name) return 'Enter a name or description.'
  const rec={...old,...data,id:old?.id||uid()}
  for(const key of ['amount','opening','cost']) if(key in data) rec[key]=cents(data[key])
  for(const key of ['qty','low']) if(key in data) rec[key]=Number(data[key])
  if(['bills','transactions'].includes(k)&&'category' in data&&!data.category) return 'Enter a category.'
  if(k==='transactions'){
   if(types.indexOf(rec.type)>1){
    if(!rec.account) return 'Choose an account first.'
    rec.category=rec.type==='Debt payment'?'Debt':'Savings'
   }else delete rec.account
  }
  if(k==='budgets'||k==='bills'||(k==='transactions'&&rec.type==='Expense')){
   const key=k==='budgets'?'name':'category'
   const standard=[...w.budgets.map(t=>t.name),...w.transactions.filter(spending).map(t=>t.category),...cats(),'Debt'].find(c=>c.toLowerCase()===rec[key].toLowerCase())
   if(standard)rec[key]=standard
  }
  if(k==='budgets'&&w.budgets.some(t=>t.id!==id&&t.month===rec.month&&t.name.toLowerCase()===rec.name.toLowerCase())) return 'This category already has a limit for that month. Edit the existing one.'
  if(k==='debts'&&rec.opening>rec.amount) return 'Opening debt must be at or below the original amount.'
  if(k==='invoices'){
   if(!rec.number||w.invoices.some(t=>t.id!==id&&t.number===rec.number)) return 'Enter a unique invoice number.'
   if(rec.issued>rec.date) return 'Choose a due date on or after the issue date.'
  }
  if(rec.status!=='Paid')delete rec.paid
  if(old?.date!==rec.date)delete rec.day
  return commit(()=>{
   if(old)w[k][w[k].findIndex(x=>x.id===id)]=rec
   else w[k].unshift(rec)
   complete(k,rec,old)
   if(k==='transactions')month=rec.date.slice(0,7)
   if(k==='budgets')month=rec.month
   if(k==='tasks'&&view==='calendar')month=rec.date.slice(0,7)
   query='';filter='';subset=null
  },old?'Changes saved':modules[k][2][0].toUpperCase()+modules[k][2].slice(1)+' saved')
 },!!old)
}
function deleteRecord(){
 const {k,id}=editing,r=find(k,id)
 if(k==='clients'&&[...w.invoices,...w.projects].some(t=>t.client===id)||k==='projects'&&w.tasks.some(t=>t.project===id)||['debts','savings'].includes(k)&&w.transactions.some(t=>t.account===id)){
  show('Linked records','<p>Reassign or remove the linked records before deleting this '+modules[k][2]+'.</p>'+btn('edit','Back to record','left',k,'btn',itemAttrs(k,id)))
  return
 }
 confirmAction('Delete '+modules[k][2]+'?','This removes “'+r.name+'”'+(r.status==='Paid'?' and its linked transaction':'')+'.','Delete',()=>commit(()=>{w[k]=w[k].filter(t=>t.id!==id)},'Record deleted'))
}
const currencies=['USD','EUR','GBP','CAD','AUD','NZD','PKR','INR','PHP','ZAR','AED','BRL','MXN','SGD','MYR','CHF','SEK','NOK','DKK','JPY','CNY','HKD','BDT','NGN','SAR','TRY','PLN','IDR','KES']
function preferences(){
 form('Profile & preferences',input('name','Your name',db.name,'text','required',true)+input('workspace','Workspace name',w.name,'text','required',true)+selectField('currency','Currency',currencies,db.currency)+selectField('week','Start weeks on',[[1,'Monday'],[0,'Sunday']],db.week)+`<small class="full">Currency changes labels in both workspaces. Existing values are not converted.</small>`+(personal()?'':notesField(w.address,'address','Invoice address & contact details')),'Save changes',d=>{
  if(!d.name||!d.workspace)return 'Enter both names.'
  return commit(()=>{db.name=d.name;db.currency=d.currency;db.week=Number(d.week);w.name=d.workspace;w.address=d.address||''},'Preferences saved')
 })
}
function custom(){
 const list=['calendar','tasks','budgets','bills','savings','debts',...(personal()?[]:businessKeys)]
 form('Customize sidebar','<p class="full">Choose the tools to show. Hidden records still count toward your totals.</p>'+list.map(k=>`<label class="toggle"><input type="checkbox" name="${k}" ${enabled(k)?'checked':''}> ${modules[k][0]}</label>`).join(''),'Save layout',d=>commit(()=>{w.hidden=list.filter(k=>!d[k])},'Layout saved'))
}
function markPaid(k,id){
 const r=find(k,id)
 form('Mark paid',`<p class="full">${esc(r.name)} · ${money(r.amount)}</p>`+dateField('paid','Payment date',today),'Record payment',d=>commit(()=>{
  const old={...r}
  r.paid=d.paid;r.status='Paid'
  complete(k,r,old)
 },'Payment recorded'))
}
function stock(id){
 const t=find('inventory',id)
 form('Adjust stock',`<p class="full">${esc(t.name)} · ${t.qty} units in stock</p>`+selectField('change','Change',['Add','Remove'])+input('units','Units',1,'number','required min="1" step="1" max="1000000"'),'Update stock',d=>{
  const n=t.qty+Number(d.units)*(d.change==='Add'?1:-1)
  if(n<0||n>1000000) return 'Choose a quantity that leaves between 0 and 1,000,000 units.'
  return commit(()=>{t.qty=n},'Stock updated')
 })
}
function printInvoice(id){
 const t=find('invoices',id),client=find('clients',t.client)
 $('#print').innerHTML=`<h1>${esc(w.name)}</h1><p>${esc(w.address)}</p><hr><h2>Invoice ${esc(t.number)} · ${esc(t.status)}</h2>
 <p>Issued ${t.issued} &nbsp; | &nbsp; Due ${t.date}</p><h3>Bill to</h3><p>${esc(client?.name||'Customer')}<br>${esc(client?.contact)}<br>${esc(client?.email)}</p>
 <hr><div class="line"><b>${esc(t.name)}</b><b>${money(t.amount)}</b></div><hr><h2>Total ${db.currency} ${money(t.amount)}</h2><p>${t.status==='Paid'?'Paid on '+t.paid:''}</p><p>${esc(t.notes)}</p>`
 window.print()
}
