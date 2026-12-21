// Internal rehearsal only. Each completed appointment keeps a stable index
// when archived by the next booking on the same opportunity.
export function meetings(deals){
 return deals.flatMap(d=>[...(d.meetings||[]),d.meeting].flatMap((m,i)=>m?[{d,m,key:d.id+':'+i}]:[]));
}
export const draft=['Cumprimento do roteiro','Abordagem','Perguntas de diagnóstico','Apresentação da solução','Construção de valor','Objeções','Negociação','Fechamento','Próximos passos'];
export const penalties={zero:'Zero no critério',alert:'Zero e alerta à liderança',limit:'Zero e nota final limitada a 7'};
export const initialScript=()=>({version:0,items:draft.map(label=>({label,mandatory:false,penalty:'zero'}))});
export const central='socialmediaclean@gmail.com';
