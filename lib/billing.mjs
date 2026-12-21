export function documents(d){
 return d.contractVersions?.length?d.contractVersions:d.contract?[{key:d.contract}]:[];
}
export const canReadContract=(d,user)=>user.role==='Liderança'||d.owner===user.email||d.delivery?.manager===user.email;
export function financialSummary(d){
 let gross=0,fees=0,net=0,pending=0;
 for(const p of d.payments){
  if(!p.paid){pending+=p.value;continue}
  gross+=p.value;fees+=p.paid.fee;net+=p.paid.net;
 }
 return {gross,fees,net,pending,balanced:d.amount===gross+pending&&gross===net+fees};
}
export function scheduledCollections(payments){
 const sales=new Map();
 for(const {deal:d,paid,value} of payments){
  if(paid||!d.collection||d.consent==='Descadastrado'||d.status!=='Ganha')continue;
  if(!sales.has(d.id))sales.set(d.id,{deal:d,value:0});
  sales.get(d.id).value+=value;
 }
 return [...sales.values()].sort((a,b)=>a.deal.collection.due.localeCompare(b.deal.collection.due));
}
