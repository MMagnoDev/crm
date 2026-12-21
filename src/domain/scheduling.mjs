import {meetings} from './reviews.mjs';
import {overlaps,shiftHour} from './agenda.mjs';
import {elapsed,minute} from './turns.mjs';

export const metrics=['Recebidas','Realizadas','Canceladas','Reagendamentos','Ausências de clientes','Conversão','Valor vendido','Ticket médio','Tempo até o aceite','Perdidas por falta de aceite','Nota média','Por empresa'];
export function config21(settings){
 return {version:0,min:null,quota:null,limit:null,penalty:'alert',override:false,auto:true,order:[],visible:metrics.map((_,i)=>i),...JSON.parse(settings.schedule21||'{}')};
}
export function leaders(members,r){
 const rank=m=>r.order.includes(m.email)?r.order.indexOf(m.email):r.order.length+(m.founder===3?0:1);
 return members.filter(m=>m.role==='Liderança').sort((a,b)=>rank(a)-rank(b));
}
export const instant=at=>Date.parse(at+':00-03:00');
export function validSlot(at){
 const t=Date.parse(at+'Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,16)===at&&![0,6].includes(new Date(t).getUTCDay())&&at.slice(11)>='09:00'&&at.slice(11)<='18:00';
}
export function absences(d,deals){
 const past=meetings(deals.filter(x=>x.contactKey===d.contactKey)).filter(x=>x.m.status==='Falta');
 const own=past.filter(x=>(x.m.agency||x.d.agency)===d.agency).length;
 return {own,other:past.length-own};
}
export function stats(deals,email,agency='',reviews={}){
 const all=meetings(deals).filter(({d,m})=>!agency||(m.agency||d.agency)===agency);
 const events=all.flatMap(({m})=>m.assignments||[{email:m.closer,accepted:m.accepted}]).filter(x=>x.email===email);
 const mine=all.filter(x=>x.m.closer===email);
 const done=mine.filter(x=>x.m.status==='Realizada');
 const misses=mine.filter(x=>x.m.status==='Falta').length;
 const sales=done.filter(({d,m})=>d.status==='Ganha'&&[...(d.meetings||[]),d.meeting].filter(x=>x?.status==='Realizada').at(-1)===m);
 const value=sales.reduce((s,x)=>s+x.d.amount,0);
 const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
 return {email,received:events.length,done:done.length,cancel:mine.filter(x=>x.m.status==='Cancelada').length,
 moved:mine.filter(x=>x.m.status==='Reagendada'||x.m.fromCancellation).length,
 missRate:done.length+misses?misses/(done.length+misses):null,
 rate:done.length?sales.length/done.length:null,value,ticket:sales.length?value/sales.length:null,
 time:avg(events.filter(x=>x.accepted&&x.at).map(x=>Math.max(0,(Date.parse(x.accepted)-x.at)/minute))),
 lost:events.filter(x=>x.expired).length,grade:avg(done.map(x=>reviews[x.key]?.grade).filter(Number.isFinite))};
}
export function scheduler({members,deals,settings},d){
 const r=config21(settings);
 const past=meetings(deals).filter(x=>x.m.quotaVersion===(r.cycle||0));
 const traineeTurn=r.min!=null&&past.filter(x=>x.m.trainee).length<Math.floor((past.length+1)*r.quota/100);
 const people=members.filter(x=>['Vendas','Closer'].includes(x.role)).map(x=>{
  const s=stats(deals,x.email);
  return {...s,name:x.name,junior:r.min!=null&&s.done<r.min};
 });
 const busy=(email,at)=>deals.some(x=>x.id!==d.id&&overlaps({at,closer:email},x.meeting));
 function options(at,exclude=[]){
  if(!validSlot(at))return [];
  const original=!exclude.length&&['Agendada','Reagendada','Falta','Cancelada'].includes(d.meeting?.status)?d.meeting.closer:null;
  const list=people.filter(x=>!exclude.includes(x.email)&&!busy(x.email,at));
  return list.sort((a,b)=>Number(b.email===original)-Number(a.email===original)||
    Number(b.junior===traineeTurn)-Number(a.junior===traineeTurn)||
    (a.junior&&b.junior?0:(b.rate??-1)-(a.rate??-1))||a.received-b.received||a.name.localeCompare(b.name));
 }
 function slots(start){
  if(!people.length||!Number.isFinite(Date.parse(start+'Z')))return [];
  const out=[];
  let at=start.slice(0,14)+'00';
  if(at<start)at=shiftHour(at);
  for(let i=0;i<24*60&&out.length<3;i++,at=shiftHour(at)){
   if(at===d.meeting?.at)continue;
   const pick=options(at)[0];
   if(pick)out.push({at,...pick});
  }
  return out;
 }
 return {options,slots,busy,r};
}
export function dueEvents(m,now){
 if(!m||m.status!=='Agendada')return [];
 const t=instant(m.at),created=m.booked||0,delta=now-t;
 const events=[];
 if(created<=t-1440*minute&&delta>=-1440*minute&&delta<-60*minute&&!m.confirmed&&!m['Confirmação enviada'])events.push('24h · Confirmar presença, reagendar ou cancelar');
 if(delta>=-60*minute&&delta<0&&!m['Lembrete enviado'])events.push('1h · Lembrete com link');
 if(delta>=0&&delta<15*minute&&!m.joined){
  if(delta<10*minute)events.push('Início · O closer está aguardando');
  else events.push('10 min · Precisa de ajuda para entrar?');
 }
 return events;
}
export function alerts(deals,user,now){
 const out=[];
 for(const d of deals){
  const m=d.meeting;
  if(!m||d.status!=='Aberta'||d.consent==='Descadastrado')continue;
  const pending=m.status==='Agendada',sdr=m.sdr===user.email,leader=user.role==='Liderança';
  const add=text=>out.push({d,text});
  if(pending&&m.alert&&(leader||sdr))add(m.alert);
  if(pending&&sdr&&!m.confirmed&&instant(m.at)-now<=60*minute&&now<instant(m.at))add('Confirmação do cliente pendente');
  if(pending&&m.closer===user.email)for(const text of dueEvents(m,now))add('Simulação · '+text);
  if(m.returned&&sdr&&!pending)add(m.returned);
  if(m.escalation&&leader)add('Limite de ausências atingido');
 }
 return out;
}
export function overdue(m,now){
 return m?.status==='Agendada'&&!m.accepted&&!m.escalated&&m.assignedAt!=null&&elapsed(m.assignedAt,now)>=15*minute;
}
