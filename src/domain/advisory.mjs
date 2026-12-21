import {agencies,normalize} from './operation.mjs';
export const rate=(n,d)=>d?(100*n/d).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%':'—';
export const origin=d=>d.entryAgency||d.agency;
function summarize(entries){
 const shown=[],pending=[],early=[],unknown=[],proposals=[],singles=[],won=[],declines=[],converted=[],reasons=new Map();
 for(const d of entries){
  const history=d.history||[];
  const presented=!!d.presented?.trim()||history.some(h=>h.text?.startsWith('Diagnóstico · ')&&h.text.includes(' · Assessoria apresentada: '));
  const at=(path,stage)=>[d,...history].some(h=>h.path===path&&(!stage||h.stage===stage));
  if(presented)shown.push(d);
  else if(d.status==='Ganha'||!history.some(h=>h.event==='create'||h.text?.startsWith('Oportunidade criada · ')))unknown.push(d);
  else if(['Perdida','Desqualificada'].includes(d.status)||d.consent==='Descadastrado')early.push(d);
  else pending.push(d);
  if(at('Assessoria','Proposta enviada'))proposals.push(d);
  if(at('Avulso'))singles.push(d);
  if(d.status==='Ganha'&&d.sold==='Assessoria'){
   won.push(d);
   if(presented)converted.push(d);
  }
  if(d.decline?.trim()){
   declines.push(d);
   const key=normalize(d.decline).replace(/\s+/g,' ');
   if(!reasons.has(key))reasons.set(key,{label:d.decline.trim(),items:[]});
   reasons.get(key).items.push(d);
  }
 }
 const known=entries.length-unknown.length;
 return {entries,shown,pending,early,unknown,proposals,singles,won,declines,converted,known,
  coverage:rate(shown.length,known),conversion:rate(converted.length,shown.length),
  reasons:[...reasons.values()].sort((a,b)=>b.items.length-a.items.length)};
}
export function advisory(deals,month,owner='',source=''){
 const entries=deals.filter(d=>d.created?.slice(0,7)===month);
 const selected=entries.filter(d=>(!owner||d.owner===owner)&&(!source||d.source===source));
 const group=agency=>summarize(selected.filter(d=>origin(d)===agency));
 return {owners:[...new Set(entries.map(d=>d.owner).filter(Boolean))],sources:[...new Set(entries.map(d=>d.source).filter(Boolean))],
  groups:[['Todas as agências',summarize(selected)],...agencies.map(a=>[a,group(a)])]};
}
