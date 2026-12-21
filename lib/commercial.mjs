import {documents} from './billing.mjs';
import {updateFollow} from './follow.mjs';
import {agencies,channels,consent,contactKey,approvedProduct,canClose,localNow,groups,approaches} from './operation.mjs';
export const stages={SDR:['Lead novo','Em atendimento','Qualificação','Follow-up 1','Follow-up 2','Follow-up 3','Follow-up 4'],Avulso:['Briefing','Orçamento','Em negociação'],Assessoria:['Reunião agendada','No-show','Diagnóstico','Proposta enviada','Em negociação']};
export const routes=Object.keys(stages);
export const active=d=>d.status==='Aberta';
export const str=(x,max=240)=>String(x??'').trim().slice(0,max);
export function check(ok,msg){if(!ok)throw new Error(msg)}
export function date(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x}
export function cents(x){let n=Math.round(Number(x)*100);check(Number.isSafeInteger(n)&&n>=0&&n<1e12,'Valor inválido.');return n}
export function paymentCents(value){
 check(['number','string'].includes(typeof value)&&/^\d+(?:\.\d{1,2})?$/.test(String(value)),'Informe um valor com até duas casas decimais.');
 return cents(value);
}
export function businessDay(){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
export function changeDeal(prior,a,user,{owners,eligible,members=[],assigned,previous,days=[1,3,7,10]}){
 const lead=user.role==='Liderança', day=businessDay(), stamp=new Date().toISOString();let d=prior?structuredClone(prior):null;
 let msg='';
 const details=()=>{for(const k of ['company','agency','origin','priorHistory','consent','permissionSource','permissionDate','group','approach']){
   if(a[k]!==undefined)d[k]=str(a[k],k==='priorHistory'?2500:240);
 }
 check(agencies.includes(d.agency)&&channels.includes(d.source),'Informe a agência e o canal.');
 if(prior?.consent==='Descadastrado'&&d.consent!=='Descadastrado'){
   check(d.consent==='Autorizado'&&str(a.permissionSource)&&date(a.permissionDate)&&a.permissionDate>=(prior.optedOutDay||prior.created),'Registre nova autorização com origem e data para retomar.');
 }
 if(d.consent==='Descadastrado'){
   if(prior?.consent!=='Descadastrado'){d.optedOutAt=stamp;d.optedOutDay=day}
   d.approach='';
 }
 d.contactKey=contactKey(d.contact);check(d.contactKey.length>=3,'Confira o contato.');
 check(consent.includes(d.consent),'Permissão inválida.');
 if(d.consent==='Autorizado')check(d.permissionSource&&date(d.permissionDate)&&d.permissionDate<=day,'Informe a origem e a data da autorização.');
 if(d.approach)check(d.consent==='Autorizado'&&groups.includes(d.group)&&approaches.includes(d.approach),'O piloto exige autorização, recência e abordagem.');
 if(d.consent==='Descadastrado'){d.action='';d.due='';d.responded=true;d.approach=''}
 };
 const setOwner=email=>{check(owners.includes(email),'Responsável sem acesso.');d.owner=email};
 const saleReady=()=>{check(active(d)&&d.path!=='SDR','Encaminhe a oportunidade ao funil de fechamento.');
 check(d.diagnosis&&d.presented&&d.offer,'Registre o diagnóstico e a apresentação da assessoria antes do fechamento.');
 check(d.meeting?.status!=='Agendada','Registre o resultado da reunião antes de fechar.');};
 const cancelMeeting=()=>{if(d.meeting?.status==='Agendada'){d.meeting.status='Cancelada';d.stage='Diagnóstico'}};

 if(!d){
  check(a.action==='create'&&str(a.name)&&str(a.contact)&&str(a.product),'Preencha nome, contato e interesse.');
  d={id:a.requestId||crypto.randomUUID(),name:str(a.name),contact:str(a.contact),product:str(a.product),source:str(a.source),owner:user.email,path:'SDR',stage:stages.SDR[0],status:'Aberta',amount:0,history:[],payments:[],created:day,action:'',due:'',brief:'',approval:null};
  d.agency=agencies[0];d.consent=consent[0];d.meetings=[];d.previous=previous||null;details();
  setOwner(assigned||user.email);d.assigned=d.owner;d.assignedAt=stamp;d.sdr=d.owner;
  msg='Oportunidade criada · '+d.product+' · '+d.agency+' · '+d.source;
  if(a.conversation===true){
   check(str(a.note)&&['new','started'].includes(a.initial)&&d.consent!=='Descadastrado','Confira a mensagem e o atendimento.');
   d.lastContact=stamp;
   if(a.initial==='started'){d.stage='Em atendimento';d.responseAt=stamp}
   else{d.action='Responder ao cliente';d.due=day}
   msg+=' · Mensagem recebida · '+str(a.note,2000);
  }
 }else{
  check(lead||d.owner===user.email||(a.action==='delivery'&&d.delivery?.manager===user.email),'Somente o responsável ou a liderança pode editar.');
  if(d.consent==='Descadastrado')check(!['meeting','move','task','pause','reopen','collect'].includes(a.action),'Contato encerrado. Registre uma nova autorização antes de retomar.');
  if(['followPlan','followDone'].includes(a.action)){check(active(d),'Atendimento encerrado.')}else if(a.action==='diagnose'){
    check(active(d),'Atendimento encerrado.');
    for(const k of ['need','decider','urgency','diagnosis','revenue','customers','average','acquisition','objection','presented','fallback','decline']){
     if(a[k]!==undefined)d[k]=str(a[k],2000);
    }
    check(d.diagnosis,'Registre o diagnóstico.');
    if(d.fallback||d.decline)check(d.presented&&d.decline&&d.fallback,'Registre a assessoria apresentada, o motivo da recusa e a alternativa.');
    if(d.path==='Avulso')check(d.presented&&d.decline&&d.fallback,'Mantenha o registro da oferta avulsa.');
    if(d.offer!==d.fallback&&d.path==='Avulso')d.approval=null;
    if(d.path==='Avulso')d.offer=d.fallback;
    if(d.path==='Assessoria')d.offer='Assessoria';
    if(d.stage==='Lead novo')d.stage='Qualificação';
    msg='Diagnóstico · '+d.diagnosis+(d.presented?' · Assessoria apresentada: '+d.presented:'')+(d.fallback?' · '+d.decline+' · Alternativa: '+d.fallback:'');
  }else if(a.action==='interaction'){
    check(active(d)||d.status==='Repescagem','Atendimento encerrado.');
    check(['Resposta do cliente','Contato realizado','Nota interna','Descadastro'].includes(a.kind)&&str(a.note),'Informe o tipo e o relato.');
    if(a.kind==='Contato realizado'){
     check(d.consent!=='Descadastrado'&&(!d.due||d.status!=='Repescagem'||d.due<=day),'Respeite a permissão e o prazo combinado.');
     d.responseAt||=stamp;d.lastContact=stamp;
    }
    if(a.kind==='Resposta do cliente'){
     d.lastContact=stamp;d.responded=true;d.reply=str(a.note,2000);d.status='Aberta';
     if(d.consent!=='Descadastrado'&&d.meeting?.status!=='Agendada'){d.action='Responder ao cliente';d.due=day}
    }
    if(a.kind==='Descadastro'){
     d.consent='Descadastrado';d.optedOutAt=stamp;d.optedOutDay=day;d.action='';d.due='';d.responded=true;cancelMeeting();
    }
    if((d.stage==='Lead novo'&&['Resposta do cliente','Contato realizado'].includes(a.kind))||(d.path==='SDR'&&d.stage.startsWith('Follow-up ')&&a.kind==='Resposta do cliente'))d.stage='Em atendimento';
    msg=a.kind+' · '+str(a.note,2000);
  }else if(a.action==='meeting'){
    check(active(d)&&d.consent!=='Descadastrado','Agendamento indisponível.');
    check(d.owner,'Aguarde a atribuição de um responsável antes de agendar.');
    check(date(a.at?.slice(0,10))&&/^.{10}T([01]\d|2[0-3]):[0-5]\d$/.test(a.at)&&a.at>=localNow(),'Informe uma data e um horário disponíveis a partir de agora.');
    check(members.some(m=>m.email===a.closer&&canClose(m)),'Selecione um closer autorizado.');
    check(str(a.objective)&&str(a.participants)&&str(a.brief),'Informe objetivo, participantes e resumo para o closer.');
    const pending=d.meeting?.status==='Agendada';
    if(d.meeting)d.meetings.push({...d.meeting,status:pending?'Reagendada':d.meeting.status});
    if(d.path==='SDR')d.sdr=d.owner;
    d.meeting={at:a.at,closer:a.closer,sdr:d.sdr,objective:str(a.objective,1000),participants:str(a.participants,1000),brief:str(a.brief,2500),status:'Agendada',accepted:false};
    setOwner(a.closer);d.brief=d.meeting.brief;d.path='Assessoria';d.stage='Reunião agendada';d.offer='Assessoria';d.approval=null;
    d.action='Reunião às '+a.at.slice(11);d.due=a.at.slice(0,10);d.cadenceStart=day;
    msg=(pending?'Reunião reagendada':'Reunião agendada')+' · '+a.at.replace('T',' ')+' · '+a.closer+' · '+d.meeting.objective+' · '+d.meeting.participants+' · '+d.brief;
  }else if(a.action==='meetingResult'){
    const m=d.meeting;
    check(active(d)&&m?.status==='Agendada'&&['Confirmar passagem','Realizada','Falta','Cancelada','Confirmação enviada','Lembrete enviado'].includes(a.result),'Reunião indisponível.');
    if(a.result==='Confirmar passagem'){
     check(!m.accepted&&user.email===m.closer,'A confirmação cabe ao closer designado.');m.accepted=stamp;
    }else if(['Confirmação enviada','Lembrete enviado'].includes(a.result)){
     check(d.consent!=='Descadastrado','Contato encerrado.');check(!m[a.result],'Envio já registrado para esta reunião.');m[a.result]=stamp;
    }else{
     check(m.accepted||a.result==='Cancelada','O closer precisa confirmar a passagem.');
     m.status=a.result;m.note=str(a.note,1500);d.due=day;d.approval=null;
     if(a.result==='Realizada'){d.stage='Diagnóstico';d.action='Acompanhar proposta'}
     else{setOwner(m.sdr);d.path='SDR';d.stage='Qualificação';d.offer='';d.action='Reagendar reunião';d.cadenceStart=day}
    }
    msg=(a.result==='Confirmar passagem'?'Passagem confirmada':a.result)+' · '+m.at.replace('T',' ')+(m.note?' · '+m.note:'')+(d.path==='SDR'?' · Devolvida ao SDR '+d.owner:'');
  }else if(a.action==='reassign'){
    check(lead&&(active(d)||d.status==='Repescagem'),'Transferência restrita à liderança.');
    check(a.owner!==d.owner,'Selecione outro responsável.');
    setOwner(a.owner);
    if(d.path==='SDR')d.sdr=d.owner;
    if(d.meeting?.status==='Agendada'){check(members.some(m=>m.email===d.owner&&canClose(m)),'Escolha um closer.');d.meeting.closer=d.owner;d.meeting.accepted=false}
    msg='Responsável: '+d.owner;
  }else if(a.action==='delivery'){
    check(d.status==='Ganha'&&owners.includes(a.manager)&&str(a.scope)&&str(a.schedule),'Defina o responsável, escopo e cronograma.');
    check(['Aguardando início','Em execução','Entregue','Cancelado'].includes(a.deliveryStatus),'Situação inválida.');
    if(['Em execução','Entregue'].includes(a.deliveryStatus))check(d.payments.some(p=>p.paid)&&d.delivery?.status!=='Cancelado','Verifique o primeiro crédito e o cancelamento antes do início.');
    d.delivery={manager:a.manager,scope:str(a.scope,2500),schedule:str(a.schedule,2500),status:a.deliveryStatus,progress:str(a.progress,2500)};
    msg='Pós-venda · '+d.delivery.status+' · '+d.delivery.manager+' · '+d.delivery.progress;
  }else if(a.action==='contract'){
    check(d.status==='Ganha'&&a.internalContract,'Anexo indisponível.');const versions=documents(d);
    d.contractVersions=[...versions,{key:a.internalContract,stamp,by:user.name}];
    d.contract=a.internalContract;msg='Contrato anexado · Versão '+d.contractVersions.length;
  }else if(a.action==='collect'){
    check(d.status==='Ganha'&&d.payments.some(p=>!p.paid)&&str(a.note)&&date(a.due)&&d.consent!=='Descadastrado','Revise a cobrança, a permissão e a próxima data.');
    d.collection={note:str(a.note,1500),due:a.due,stamp,by:user.name};msg='Cobrança · '+d.collection.note+' · '+a.due;
  }else if(a.action==='contact'){check(str(a.name)&&str(a.contact),'Preencha nome e contato.');d.name=str(a.name);d.contact=str(a.contact);d.source=str(a.source);details();
    if(prior.contactKey!==d.contactKey)d.previous=previous||null;
    const labels={name:'Nome',contact:'Contato',company:'Empresa',agency:'Agência',source:'Canal',origin:'Origem',consent:'Permissão',permissionSource:'Origem da permissão',permissionDate:'Data da permissão',priorHistory:'Histórico anterior',group:'Última compra',approach:'Abordagem'};
    const changed=Object.keys(labels).filter(k=>(prior[k]||'')!==(d[k]||'')).map(k=>['agency','source','consent'].includes(k)?labels[k]+': '+prior[k]+' → '+d[k]:labels[k]);
    msg='Dados do cliente atualizados'+(changed.length?' · '+changed.join(' · '):'')
  }else if(a.action==='task'||a.action==='move'){
   check(active(d),'Reabra a oportunidade antes de editar.');
   if(a.action==='task')check(d.meeting?.status!=='Agendada','Use a aba Reunião para reagendar.');
   if(a.action==='move'){
    check(d.owner||a.owner,'Defina o responsável antes de mover.');
    if(d.path==='SDR'&&a.path==='Assessoria')check(members.some(m=>m.email===(a.owner||d.owner)&&canClose(m)),'Escolha um responsável habilitado para o fechamento.');
    check(routes.includes(a.path)&&stages[a.path].includes(a.stage),'Etapa inválida.');
    if(a.path!==d.path&&d.path==='SDR')check(str(a.brief)&&str(a.next)&&date(a.due),'Informe o resumo, a próxima ação e a data da passagem.');
    check(d.meeting?.status!=='Agendada','Registre o resultado ou reagende na aba Reunião.');
    check(!['Reunião agendada','No-show'].includes(a.stage),'Use a aba Reunião para agendar ou registrar falta.');
    if(a.path==='Avulso')check(d.diagnosis&&d.presented&&d.decline&&d.fallback,'Registre o diagnóstico, a apresentação da assessoria, a recusa e a alternativa na aba Diagnóstico.');
    if(d.path!==a.path){d.approval=null;d.cadenceStart=day}
    d.offer=a.path==='Assessoria'?'Assessoria':a.path==='Avulso'?d.fallback:'';
    d.path=a.path;d.stage=a.stage;if(a.brief!==undefined)d.brief=str(a.brief,2500);msg='Etapa: '+d.path+' / '+d.stage;
   }else msg=str(a.note,2000)||'Próxima ação atualizada';
   if(a.owner&&a.owner!==d.owner){check((lead||(prior.path==='SDR'&&a.action==='move'&&d.path!=='SDR'))&&owners.includes(a.owner),'Transferência inválida.');d.owner=a.owner;msg+=' · Responsável: '+d.owner}
  }else if(a.action==='pause'||a.action==='lost'||a.action==='unqualified'){
    check(active(d)&&str(a.reason),'Informe o motivo.');check(a.action!=='pause'||date(a.due),'Defina a data de repescagem.');
    cancelMeeting();d.lostAt=day;d.retake=str(a.retake);d.status={pause:'Repescagem',lost:'Perdida',unqualified:'Desqualificada'}[a.action];d.reason=str(a.reason);d.due=a.action==='pause'?a.due:'';d.action=a.action==='pause'?'Retomar contato':'';d.approval=null;msg=d.status+' · '+d.reason;
  }else if(a.action==='reopen'){check(['Repescagem','Perdida','Desqualificada'].includes(d.status),'Retomada indisponível.');check(d.consent!=='Descadastrado','Registre nova autorização antes da retomada.');check(d.status!=='Repescagem'||!d.due||d.due<=day,'Aguarde a data combinada ou registre a resposta do cliente.');d.status='Aberta';d.due=day;d.action='Retomar atendimento';msg='Atendimento retomado'}
  else if(a.action==='exception'){
   saleReady();check(approvedProduct(d,eligible),'Produto sem permissão para solicitar boleto parcelado.');
   check(str(a.reason)&&Array.isArray(a.schedule)&&a.schedule.length>=2&&a.schedule.length<=48,'Informe justificativa e parcelas.');
   const schedule=a.schedule.map(p=>({value:paymentCents(p?.value),due:p.due}));check(schedule.every(p=>p.value>0&&date(p.due)),'Revise as parcelas.');
   d.approval={requestedBy:user.email,requestedAt:stamp,offer:d.offer,status:'Pendente',reason:str(a.reason),schedule};msg='Boleto parcelado solicitado · '+d.offer+' · '+d.approval.reason+' · '+schedule.map(p=>p.due+' R$ '+(p.value/100).toFixed(2)).join(' + ');
  }else if(['approve','deny'].includes(a.action)){check(lead&&active(d)&&d.approval?.status==='Pendente','A decisão exige liderança e pedido pendente.');if(a.action==='approve')check(d.approval.offer===d.offer&&approvedProduct(d,eligible),'Confira o produto antes de aprovar.');
   d.approval.decidedAt=stamp;d.approval.status=a.action==='approve'?'Aprovado':'Recusado';d.approval.by=user.email;msg='Boleto parcelado: '+d.approval.status}
  else if(a.action==='win'){
   saleReady();
   if(a.saleAgency){check(agencies.includes(a.saleAgency),'Agência inválida.');d.agency=a.saleAgency}
   check(['Pix / à vista','Cartão de crédito','Boleto parcelado','Mensalidade'].includes(a.method),'Modalidade inválida.');
   let rows;
   if(a.method==='Boleto parcelado'){check(d.approval?.status==='Aprovado'&&d.approval.offer===d.offer&&approvedProduct(d,eligible),'É necessária uma autorização vigente.');rows=d.approval.schedule;
    const total=rows.reduce((sum,p)=>sum+p.value,0);
    check((a.value===undefined||paymentCents(a.value)===total)
     &&(a.parts===undefined||String(a.parts)===String(rows.length))
     &&a.due===undefined
     &&(a.schedule===undefined||(Array.isArray(a.schedule)&&a.schedule.length===rows.length&&a.schedule.every((p,i)=>p?.due===rows[i].due&&paymentCents(p.value)===rows[i].value))),
     'As condições divergem da aprovação. Solicite nova análise antes de fechar.');
   }
   else{check(date(a.due)&&paymentCents(a.value)>0,'Informe valor e data prevista.');rows=[{value:paymentCents(a.value),due:a.due}]}
   if(a.method==='Cartão de crédito')check(['number','string'].includes(typeof a.parts)&&Number.isInteger(+a.parts)&&+a.parts>=1&&+a.parts<=48&&+a.parts<=rows[0].value,'Quantidade de parcelas inválida.');
   if(a.method==='Mensalidade')check(d.path==='Assessoria','Mensalidade exclusiva da assessoria.');
   d.sold=d.offer;d.parts=a.method==='Cartão de crédito'?Number(a.parts):1;d.method=a.method;if(a.method!=='Boleto parcelado'&&d.approval)d.approval.status='Não utilizada';d.payments=rows.map(p=>({...p,id:crypto.randomUUID(),paid:null}));d.amount=rows.reduce((s,p)=>s+p.value,0);d.status='Ganha';d.closed=day;d.due='';d.action='';msg='Venda ganha · '+d.sold+' · '+a.method;
  }else if(a.action==='month'){
   check(d.status==='Ganha'&&d.method==='Mensalidade'&&date(a.due)&&paymentCents(a.value)>0&&!d.payments.some(p=>p.due.slice(0,7)===a.due.slice(0,7)),'Competência inválida ou já registrada.');d.payments.push({id:crypto.randomUUID(),value:paymentCents(a.value),due:a.due,paid:null});d.amount+=paymentCents(a.value);msg='Nova mensalidade · '+a.due+' · R$ '+(d.payments.at(-1).value/100).toFixed(2);
  }else if(a.action==='receive'){
   const p=d.payments.find(p=>p.id===a.payment);check(lead&&d.status==='Ganha'&&p&&!p.paid,'Recebimento indisponível.');
   const fee=paymentCents(a.fee??0);check(date(a.date)&&a.date<=day&&fee<p.value,'Revise data e taxa.');p.paid={day:a.date,fee,net:p.value-fee,by:user.email};if(d.payments.every(p=>p.paid))d.collection=null;msg=(d.method==='Boleto parcelado'?'Baixa de boleto · Parcela '+(d.payments.indexOf(p)+1)+'/'+d.payments.length:'Recebimento confirmado')+' · '+a.date+' · R$ '+(p.value/100).toFixed(2);
  }else throw new Error('Ação desconhecida.');
 }
 if(['create','task','move'].includes(a.action)&&!(a.action==='move'&&a.next===undefined&&a.due===undefined)&&!(a.action==='create'&&a.conversation===true&&!a.next&&!a.due)){check((!a.next&&!a.due)||(str(a.next)&&date(a.due)),'Preencha a próxima ação e a data juntas.');d.action=str(a.next);d.due=str(a.due);if(a.estimate!==undefined)d.amount=cents(a.estimate)}
 if(d.path==='SDR'&&active(d))d.sdr=d.owner;
 if(a.action==='create'&&a.manual!==true&&!d.action){d.action='Primeiro contato';d.due=day}
 if(d.consent==='Descadastrado'){d.action='';d.due='';d.approach='';cancelMeeting()}
 d.history.push({event:a.action,stamp,who:user.name,text:msg,stage:d.stage,path:d.path,owner:d.owner,next:d.action,due:d.due});
 updateFollow(d,prior,a,days,day,date);
 return d;
}
