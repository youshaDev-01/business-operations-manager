function initial(){
 return {version:1,buyerSetup:true,name:'Planner',currency:'USD',theme:'light',active:'business',
  business:blank('My business'),personal:blank('Personal'),week:1}
}

// The original Buyer saved the example studio on first load. Migrate only
// unedited examples. The normal, confirmed removal action handles mixed cases.
edition.upgrade=()=>{
 if(db.buyerSetup)return false
 const space=db.business
 const samples=k=>space[k].filter(r=>r.sample===true)
 const rows=tables.flatMap(samples)
 if(!rows.length||samplesInUse(space))return false
 // The edit form adds a notes field even when left empty. Quick actions
 // (timer, status, payment and stock changes) can bypass that form.
 if(rows.some(r=>'notes' in r||r.started||r.seconds||r.previous))return false
 if(samples('tasks').map(r=>r.status).join()!=='In progress,To do,To do,To do,Done'||
    samples('inventory').map(r=>r.qty).join()!=='36,8,17'||
    samples('invoices').map(r=>r.status).join()!=='Paid,Sent'||
    samples('payroll').map(r=>r.status).join()!=='Paid,Pending'||
    samples('bills').some(r=>r.status!=='Unpaid'))return false
 for(const k of tables)space[k]=space[k].filter(r=>r.sample!==true)
 if(db.name==='Olivia Morgan')db.name='Planner'
 if(space.name==='Willow Studio')space.name='My business'
 db.buyerSetup=true
 return true
}
