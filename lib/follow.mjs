import {plusDays} from './operation.mjs';

export const scenarios=[
 ['Sem primeira resposta','Sem resposta'],
 ['Qualificação interrompida','Sem resposta na qualificação'],
 ['Valores informados','Sem resposta após os valores'],
 ['Proposta em análise','Sem resposta após a proposta'],
 ['Pagamento pendente','Pagamento não realizado'],
 ['Retorno combinado','Sem resposta na data combinada'],
 ['Falta à reunião','Sem retorno após falta à reunião'],
 ['Sem interesse no momento','Sem interesse no momento']
];
export function initialScenario(d){
 if(d.meeting?.status==='Falta')return 6;
 if(d.stage==='Proposta enviada')return 3;
 if(d.stage==='Orçamento')return 2;
 if(d.responded||d.stage==='Qualificação')return 1;
 return 0;
}
export function cadence(settings){
 return JSON.parse(settings.cadence||'[1,3,7,10]');
}
export function validDays(days){
 return Array.isArray(days)&&days.length===4&&days.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=365&&(!i||n>days[i-1]));
}
export function datesFor(start,agreed,days){
 return days.map(n=>plusDays(agreed||start,n-(agreed?days[0]:0)));
}
export const followLabel=i=>i===3?'Follow-up 4 · Encerramento':'Follow-up '+(i+1);
export const enabled=d=>d.status==='Aberta'&&d.consent==='Autorizado'&&d.meeting?.status!=='Agendada'&&!!d.owner;
const setNext=d=>{
 const f=d.follow;
 d.action=followLabel(f.index);d.due=f.dates[f.index];
 if(d.path==='SDR')d.stage='Follow-up '+(f.index+1);
};
function clear(d){
 if(d.stage?.startsWith('Follow-up '))d.stage=d.follow?.base||'Em atendimento';
 delete d.follow;
}
const check=(ok,msg)=>{if(!ok)throw new Error(msg)};
function plan(d,a,days,day,validDate){
 check(enabled(d),'Confira o responsável, a autorização de contato e a agenda.');
 const agreed=String(a.agreed||'');
 check(!agreed||(validDate(agreed)&&agreed>=day),'Informe uma data de retorno válida a partir de hoje.');
 const scenario=Number(a.scenario??initialScenario(d));
 check(Number.isInteger(scenario)&&scenarios[scenario],'Selecione a situação do cliente.');
 check(scenario!==5||agreed,'Informe a data combinada com o cliente.');
 const base=d.stage.startsWith('Follow-up ')?d.follow?.base||'Em atendimento':d.stage;
 d.follow={start:day,agreed,scenario,dates:datesFor(day,agreed,days),index:0,base,days};
 setNext(d);
}
export function updateFollow(d,prior,a,days,day,validDate){
 const evt=d.history.at(-1);
 const outbound=a.action==='interaction'&&a.kind==='Contato realizado';
 const answer=a.action==='interaction'&&a.kind==='Resposta do cliente';
 if(a.action==='followPlan'){
  if(d.follow){
   check(!d.follow.index,'A primeira tentativa já foi registrada.');
   const start=d.follow.start;
   plan(d,a,d.follow.days,day,validDate);
   d.follow.start=start;
   d.follow.dates=datesFor(start,d.follow.agreed,d.follow.days);
   setNext(d);
  }else plan(d,a,days,day,validDate);
  evt.text='Cadência definida · '+scenarios[d.follow.scenario][0]+' · '+d.follow.dates.join(' / ');
 }else if(a.action==='followDone'){
  const f=d.follow;
  check(f&&enabled(d),'Nenhuma cadência disponível.');
  check(day>=f.dates[f.index],'Aguarde a data do próximo retorno.');
  check(a.step===String(f.index+1),'Confira a tentativa atual.');
  const note=String(a.note||'').trim().slice(0,2000);
  check(note,'Registre a mensagem enviada.');
  evt.text=followLabel(f.index)+' · '+note;
  d.lastContact=evt.stamp;d.responseAt||=evt.stamp;
  if(f.index===3){
   check(a.confirm==='yes','Confirme o envio da mensagem de encerramento.');
   d.status='Perdida';d.reason=scenarios[f.scenario][1];d.lostAt=day;d.action='';d.due='';d.approval=null;
   evt.text+=' · Perdida — '+d.reason;
   clear(d);
  }else{f.index++;setNext(d)}
 }else if(d.follow&&(answer||!enabled(d)||a.action==='task'||(a.action==='move'&&(d.path!==prior.path||d.stage!==prior.stage||d.action!==prior.action||d.due!==prior.due)))){
  if(d.action===followLabel(d.follow.index)&&d.due===d.follow.dates[d.follow.index]){d.action='';d.due=''}
  clear(d);
  evt.text+=' · Cadência interrompida';
 }else if(outbound&&enabled(d)&&!d.follow){
  plan(d,{...a,agreed:a.agreed||((prior.due>day)?prior.due:'')},days,day,validDate);
  evt.text+=' · Retorno em '+d.due;
 }
 Object.assign(evt,{stage:d.stage,next:d.action,due:d.due});
}
