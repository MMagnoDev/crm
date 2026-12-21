import {inMeeting} from './agenda.mjs';
export const defaults={sdr:'1, 3, 7, 10',closing:'1, 3, 7, 10',minutes:10,rotate:false,skip:true,redistribute:false};
export const channels=['WhatsApp','Instagram','Indicação','Prospecção','Site','Outro','Instagram · Stories','Instagram · Direct','Formulário','LinkedIn','Presencial','Telefone','E-mail'];
export const agencies=['Clean Design','Minimum Design'];
export const roles=['Vendas','BDR','SDR','Closer','Liderança'];
export const offerings=['Assessoria','Identidade visual','Naming','Mini site','Landing page','Site institucional','E-commerce','Social media','Consultoria','Aplicativos'];
export const consent=['A confirmar','Autorizado','Descadastrado'];
export const groups=['Até 3 meses','Mais de 3 até 6 meses','Mais de 6 até 12 meses','Mais de 12 meses'];
export const approaches=['A marca ajuda a atrair clientes ou pacientes pelo digital?','Você tem cinco minutos?','Posso te fazer uma pergunta rápida?','Aulão com Rafael · O que mais te trava no digital?'];
export const config=s=>({...defaults,...JSON.parse(s.operation||'{}')});
export const normalize=s=>String(s||'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function contactKey(raw){
 const key=normalize(raw);
 if(!/^[+()0-9.\s-]+$/.test(key))return key.replace(/\s/g,'');
 const n=key.replace(/\D/g,'');
 return /^55\d{10,11}$/.test(n)?n.slice(2):n;
}
export function localNow(t=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(t).map(p=>[p.type,p.value]));
 return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
}
export const plusDays=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
export const canClose=m=>['Liderança','Vendas','Closer'].includes(m.role);
export const canStart=m=>['Vendas','BDR','SDR'].includes(m.role);
export const approvedProduct=(d,eligible)=>d.path==='Assessoria'||(d.path==='Avulso'&&!!d.offer&&eligible.some(x=>normalize(x)===normalize(d.offer)));
export function suggestions(d,settings,day){
 if(!d.follow||d.status!=='Aberta'||d.consent!=='Autorizado'||d.meeting?.status==='Agendada')return [];
 return d.follow.dates.slice(d.follow.index);
}
export function chooseOwner(members,deals,opts,except=''){
 const now=localNow();
 const available=members.filter(m=>canStart(m)&&m.email!==except&&(!opts.skip||!deals.some(d=>d.meeting?.status==='Agendada'&&d.meeting.closer===m.email&&inMeeting(d.meeting,now))));
 const latest=email=>deals.filter(d=>!d.prospect&&d.assigned===email).map(d=>d.assignedAt).sort().at(-1)||'';
 return available.sort((a,b)=>latest(a.email).localeCompare(latest(b.email))||a.email.localeCompare(b.email))[0]?.email;
}
export function expired(d,opts){
 return !d.prospect&&!d.turn&&d.status==='Aberta'&&d.stage==='Lead novo'&&d.path==='SDR'&&!d.responseAt&&!d.redistributed&&d.consent!=='Descadastrado'&&Date.now()-Date.parse(d.assignedAt)>=opts.minutes*60000;
}
export const currentProduct=d=>d.sold||d.offer||d.product;
export const total=(ps,fn)=>ps.reduce((sum,p)=>sum+fn(p),0);
export function overdueBoletos(payments,today){
 return payments.filter(p=>p.deal.method==='Boleto parcelado'&&!p.paid&&p.due<today)
  .sort((a,b)=>a.due.localeCompare(b.due));
}
export const creditAgency=deal=>deal.soldAgency||deal.agency;
export function cash(deals,month,agency=''){
 if(agency)deals=deals.filter(d=>creditAgency(d)===agency);
 const payments=deals.flatMap(deal=>deal.payments.map(p=>({...p,deal})));
 const paid=payments.filter(p=>p.paid?.day.startsWith(month));
 return {payments,paid,gross:total(paid,p=>p.value),fees:total(paid,p=>p.paid.fee),net:total(paid,p=>p.paid.net),
 contracted:total(deals.filter(d=>d.status==='Ganha'),d=>d.amount),pending:total(payments.filter(p=>!p.paid),p=>p.value)};
}
