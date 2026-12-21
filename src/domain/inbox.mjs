import {contactKey,normalize} from './operation.mjs';

export const channels=['Todas','WhatsApp','Instagram'];
export const sources=['WhatsApp','Instagram · Direct'];
export const lastMessage=d=>d.lastContact||d.history?.[0]?.stamp||'';
export const groups=['Ativas','Chegaram agora','Em atendimento','Follow-up','Finalizados'];
export function category(d){
 if(!['Aberta','Repescagem'].includes(d.status)||d.consent==='Descadastrado')return 'Finalizados';
 if(d.follow||d.status==='Repescagem'||d.stage?.startsWith('Follow-up'))return 'Follow-up';
 if(!d.prospect&&!d.responseAt&&(d.stage==='Lead novo'||(d.turn&&d.path==='SDR'&&d.stage==='Em atendimento')))return 'Chegaram agora';
 return 'Em atendimento';
}
export function inboxView(deals,channel='Todas',search='',group='Ativas'){
 const active=deals.filter(d=>sources.includes(d.source)&&(group==='Ativas'?category(d)!=='Finalizados':category(d)===group));
 const counts=[active.length,...sources.map(s=>active.filter(d=>d.source===s).length)];
 const source=sources[channels.indexOf(channel)-1];
 const list=active.filter(d=>!source||d.source===source);
 const query=normalize(search),contact=contactKey(search);
 const results=list.filter(d=>!query||normalize(d.name+' '+d.contact).includes(query)||(contact&&d.contactKey.includes(contact)))
  .sort((a,b)=>lastMessage(b).localeCompare(lastMessage(a))||a.name.localeCompare(b.name,'pt-BR'));
 return {counts,list,results,source};
}
