// A session-scoped trial. It never reads a buyer's local storage.
const trialLimit=5
function demoInfo(){
 show('Free demo',`<p>Explore the sample studio and try up to five of your own income or expense entries. You can edit or delete your trial entries. Closing this tab ends the session.</p>
 <p>Full editions include unlimited records, personal and business workspaces, invoice printing, backups and exports.</p>
 <p>${w.transactions.filter(t=>!t.sample).length} of ${trialLimit} trial entries used.</p>${btn('resetTrial','Reset demo','repeat')} ${btn('close','Continue exploring','','','btn primary')}`)
}
Object.assign(edition,{
 storage:()=>sessionStorage,
 status:()=>'Free demo',
 extra:()=>`<section class="card plan">${head('Free demo',btn('trial','Details','info','','btn mini'))}<p>Explore the examples and try five transactions in this tab.</p></section>`,
 allow(job,k,r){
  if(job==='trial'||job==='storage'||job==='removeDemo'){demoInfo();return false}
  if(job==='resetTrial'){
   confirmAction('Reset demo?','Remove your trial entries and reload the sample studio.','Reset demo',()=>{
    edition.storage().removeItem(dbKey);location.reload()
   })
   return false
  }
  const blocked=['backup','restore','csv','print','transfer','paid','adjust','done','copy','timer','preferences','switch','custom']
  if(blocked.includes(job)||job==='new'&&(k!=='transactions'||w.transactions.filter(t=>!t.sample).length>=trialLimit)||job==='edit'&&(k!=='transactions'||r?.sample)){
   demoInfo();return false
  }
  return true
 },
 check(before){
  const limited='Only your five trial transactions can be changed in this demo.'
  const own=w.transactions.filter(t=>!t.sample)
  if(own.length>trialLimit||own.some(t=>!['Income','Expense'].includes(t.type)))return limited
  const snapshot=data=>{
   data.business.transactions=data.business.transactions.filter(r=>r.sample)
   delete data.theme
   return JSON.stringify(data)
  }
  return snapshot(JSON.parse(before))===snapshot(JSON.parse(JSON.stringify(db)))?'':limited
 }
})
