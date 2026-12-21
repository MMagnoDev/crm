import {inMeeting} from './agenda.mjs';
import {agencies,canStart,localNow} from './operation.mjs';
export const minute=60000;
const day=1440*minute;
export const states=['Ativo','Em reunião','Ausente','Offline','Folga'];
export const defaults={order:[],idle:true,skipMeeting:true,alert:true,redistribute:true,temporary:false,business:true,compensate:false,version:0};
export const rules=settings=>({...defaults,...JSON.parse(settings.turns||'{}')});
export const inbound=s=>['WhatsApp','Instagram · Direct','Instagram'].includes(s);
export const presence=(settings,email)=>JSON.parse(settings['presence.'+email]||'{"status":"Offline","log":[]}');
// Convert a Sao Paulo local calendar date to its UTC start using the local offset.
function midnight(time){
 const local=localNow(new Date(time));
 const floor=Math.floor(time/minute)*minute;
 return floor-(+local.slice(11,13)*60 + +local.slice(14))*minute;
}
export function elapsed(start,end,business=true){
 if(!Number.isFinite(start)||end<=start)return 0;
 if(!business)return end-start;
 let base=midnight(start),sum=0;
 while(base<end){
  const weekday=new Date(base+12*60*minute).getUTCDay();
  if(weekday>=1&&weekday<=5)
   sum+=Math.max(0,Math.min(end,base+1140*minute)-Math.max(start,base+540*minute));
  base+=day;
 }
 return sum;
}
export const openNow=(time,r)=>!r.business||elapsed(time,time+1)>0;
export function state(p,now,r){
 if(p.status==='Ativo'&&r.idle&&now-p.last>=20*minute)return 'Ausente';
 return p.status;
}
export function changePresence(p,status,now,r){
 const log=p.log.slice(),last=log.at(-1);
 if(last&&last[2]==null){
  const until=last[0]==='Ativo'&&r.idle?Math.min(now,p.last+20*minute):now;
  if(last[0]===status&&until===now)return {...p,last:now};
  log[log.length-1]=[last[0],last[1],until];
 }
 if(['Ativo','Em reunião'].includes(status))log.push([status,now,null]);
 return {log,status,last:now};
}
export function duration(p,kind,start,end,r){
 return p.log.reduce((n,[k,a,b])=>k!==kind?n:n+elapsed(Math.max(a,start),Math.min(end,b??(kind==='Ativo'&&r.idle?p.last+20*minute:end)),r.business&&kind==='Ativo'&&start>0),0);
}
export function roster(members,deals,settings,now){
 const r=rules(settings),local=localNow(new Date(now));
 const order=m=>{
  const i=r.order.indexOf(m.email);
  if(i>=0)return i;
  const initial=['gustavo','stefanie','mariana'].indexOf(m.name.trim().split(/\s+/)[0].toLowerCase());
  return initial<0?1e5:1e4+initial;
 };
 return members.filter(canStart).sort((a,b)=>order(a)-order(b)||a.name.localeCompare(b.name,'pt-BR')||a.email.localeCompare(b.email)).map(m=>{
  const p=presence(settings,m.email);
  let status=state(p,now,r);
  if(status==='Ativo'&&r.skipMeeting&&deals.some(d=>d.meeting?.status==='Agendada'&&d.meeting.closer===m.email&&inMeeting(d.meeting,local)))status='Em reunião';
  return {...m,status,available:status==='Ativo'};
 });
}
export function rotation(members,deals,settings,now){
 const r=rules(settings),list=roster(members,deals,settings,now);
 const last=deals.reduce((v,d)=>(d.turn?.seq||0)>v.seq?d.turn:v,{seq:0});
 const start=list.findIndex(m=>m.email===last.cursor)+1;
 const ordered=list.slice(start).concat(list.slice(0,start)).filter(m=>m.available);
 if(r.compensate){
  const count=email=>deals.reduce((n,d)=>n+(d.turn?.attempts||[]).filter(a=>a.email===email).length,0);
  ordered.sort((a,b)=>count(a.email)-count(b.email));
 }
 return {r,list,seq:last.seq,next:except=>ordered.find(m=>m.email!==except)?.email||''};
}
export function assign(d,who,now,q,reason,consume=true){
 const t=d.turn,iso=new Date(now).toISOString();
 if(consume){t.seq=++q.seq;t.cursor=who}
 d.owner=d.assigned=d.sdr=who;d.assignedAt=iso;
 t.original||=who;
 t.attempts.push({email:who,at:now});
 d.history.push({stamp:iso,who:'Fila de atendimento',text:reason,owner:who,stage:d.stage,path:d.path,next:d.action,due:d.due});
}
export function begin(d,prior,q,now){
 const recurring=prior&&(prior.turn?.original||prior.sdr||prior.owner);
 const original=q.list.some(m=>m.email===recurring)?recurring:'';
 d.turn={original,recurring:!!original,attempts:[],replies:[]};
 d.entryAgency=d.agency;
 const person=original||q.next();
 if(person)assign(d,person,now,q,original?'Retorno ao vendedor original':'Distribuição pela vez',!original);
 else{
  d.owner=d.assigned=d.sdr='';d.assignedAt='';
  d.history[0].owner='';
 }
 d.history[0].owner=person;
}
// Monday opening extends the normal deadline to 10:00, never shortens it.
export function firstLimit(start,r){
 if(!r.business)return 20;
 const base=midnight(start);
 const weekday=new Date(base+12*60*minute).getUTCDay();
 const afterClose=start>=base+1140*minute;
 if(weekday===0||weekday===6||(weekday===5&&afterClose))return 60;
 if(weekday!==1)return 20;
 const opening=base+540*minute;
 const end=base+600*minute;
 return Math.max(20,(end-Math.max(opening,start))/minute);
}
export function age(d,now,r){
 const t=d.turn,last=t?.attempts.at(-1);
 if(!d.owner||!last||t.recurring||d.responseAt||d.status!=='Aberta'||d.consent==='Descadastrado'||d.path!=='SDR'||!['Lead novo','Em atendimento'].includes(d.stage))return -1;
 return elapsed(last.at,now,r.business)/minute;
}
export function advance(d,q,now){
 const t=d.turn,r=q.r;
 if(!t||d.status!=='Aberta'||d.consent==='Descadastrado'||d.path!=='SDR')return false;
 if(!d.owner){
  const who=q.next(t.excluded)||(!q.list.some(m=>m.email!==t.excluded)?q.next():'');if(!who)return false;
  delete t.excluded;
  assign(d,who,now,q,'Primeiro vendedor disponível');return true;
 }
 if(t.recurring&&t.original&&d.stage==='Lead novo'&&!d.responseAt){
  if(r.temporary&&!q.list.some(m=>m.email===d.owner&&m.available)&&q.next(d.owner)){
   assign(d,q.next(d.owner),now,q,'Cobertura temporária de retorno');return true;
  }
  return false;
 }
 const time=age(d,now,r),last=t.attempts.at(-1);
 if(time<15)return false;
 let changed=false;
 if(r.alert&&!last.warned){last.warned=true;changed=true}
 const limit=firstLimit(last.at,r);
 if(time>=limit&&r.redistribute){
  const who=q.next(d.owner);
  last.lost=true;
  if(who)assign(d,who,now,q,limit>20?'Redistribuição ao fim da janela de segunda, às 10h':'Redistribuição após 20 minutos sem primeiro contato');
  else{
   t.excluded=d.owner;
   d.owner=d.assigned=d.sdr=d.assignedAt='';
   d.history.push({stamp:new Date(now).toISOString(),who:'Fila de atendimento',text:'Prazo encerrado. Aguardando vendedor disponível.',owner:'',stage:d.stage,path:d.path,next:d.action,due:d.due});
  }
  return true;
 }
 return changed;
}
export function interaction(d,old,a,settings,now){
 const t=d.turn;
 if(!t)return;
 if(d.owner!==old.owner&&d.path==='SDR'&&!d.responseAt&&d.owner)t.attempts.push({at:now,email:d.owner});
 if(a.action!=='interaction')return;
 if(a.kind==='Resposta do cliente'&&d.responseAt)t.waiting??=now;
 if(a.kind!=='Contato realizado')return;
 const r=rules(settings),last=t.attempts.at(-1);
 if(!old.responseAt&&last){
  if(!t.recurring)t.original=d.owner;
  last.first=elapsed(last.at,now,r.business);
  if(last.first>=15*minute&&r.alert&&!t.recurring)last.warned=true;
 }else if(t.waiting){
  const p=presence(settings,d.owner);
  t.replies.push({email:d.owner,at:now,ms:duration(p,'Ativo',t.waiting,now,r)});
 }
 delete t.waiting;
}
export function preference(deals,repeats){
 const seen=new Map();
 function add(key,agency,stamp,won){
  if(!key||!agencies.includes(agency))return;
  if(!seen.has(key))seen.set(key,{visits:new Set(),wins:new Set(),first:'',time:Infinity});
  const group=seen.get(key);
  group.visits.add(agency);
  if(won)group.wins.add(agency);
  if(stamp<group.time){group.first=agency;group.time=stamp}
 }
 for(const d of deals){
  add(d.contactKey,d.entryAgency||d.agency,Date.parse(d.history[0]?.stamp||d.created),false);
  if(d.status==='Ganha')add(d.contactKey,d.soldAgency||d.agency,Date.parse(d.history.find(h=>h.event==='win')?.stamp||d.closed+'T23:59:59.999-03:00'),true);
 }
 for(const e of repeats)add(e.contact,e.agency,Date.parse(e.at),false);
 const both=[...seen.values()].filter(g=>g.visits.size===2);
 return {total:both.length,none:both.filter(g=>!g.wins.size).length,both:both.filter(g=>g.wins.size===2).length,
  agencies:agencies.map(name=>({name,first:both.filter(g=>g.first===name).length,won:both.filter(g=>g.wins.has(name)).length}))};
}
