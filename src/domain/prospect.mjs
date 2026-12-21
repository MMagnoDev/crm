
const names=['Indicação de cliente','Indicação de colaborador','Networking','Eventos e feiras','Prospecção ativa pelo Instagram','Prospecção ativa pelo WhatsApp','Prospecção ativa pelo LinkedIn','Parcerias comerciais','Contato pessoal do vendedor','Outros'];
export const defaultOrigins=()=>({version:0,items:names.map((label,i)=>({id:'base-'+i,label,active:true}))});
export const origins=settings=>settings.prospectOrigins?JSON.parse(settings.prospectOrigins):defaultOrigins();
export function byEntry(deals,month,email=''){
 const all=deals.filter(d=>!email||(d.prospect?.creator||d.turn?.original||d.owner)===email);
 function row(label,pool){
  const won=pool.filter(d=>d.status==='Ganha'&&d.closed?.startsWith(month));
  const losses=pool.filter(d=>d.status==='Perdida'&&d.lostAt?.startsWith(month)).length;
  const choices=won.length+losses;
  return {label,leads:pool.filter(d=>d.created?.startsWith(month)).length,wins:won.length,losses,
   amount:won.reduce((s,d)=>s+d.amount,0),rate:choices?Math.round(100*won.length/choices)+'%':'—'};
 }
 const own=all.filter(d=>d.prospect),company=all.filter(d=>d.turn&&!d.prospect);
 const other=all.filter(d=>!d.prospect&&!d.turn);
 return [row('Prospecção própria',own),row('Leads da empresa',company),...(other.length?[row('Sem classificação',other)]:[]),row('Consolidado',all)];
}
