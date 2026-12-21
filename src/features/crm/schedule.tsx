// @ts-nocheck
import {useState} from 'react';
import {localNow,agencies} from '@/domain/operation.mjs';
import {absences,alerts,config21,dueEvents,instant,leaders,metrics,scheduler,stats} from '@/domain/scheduling.mjs';
import './schedule.css';
const pct=n=>n==null?'—':(n*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%';
const cash=n=>n==null?'—':(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const date=t=>t.slice(0,10).split('-').reverse().join('/')+' às '+t.slice(11);

export function AgendaAlerts({deals,user,open}){
 const rows=alerts(deals,user,Date.now());
 return rows.length?<div className="turnWarn" role="status"><b>Agenda · Pendências</b>{rows.map(({d,text},i)=><button key={i} onClick={()=>open(d)}>{d.name} · {text}</button>)}</div>:null;
}
export function AgendaRules(props){
 const r=config21(props.settings);
 return <section className="panel supplemental sc"><h2>Distribuição de reuniões</h2>
 <p>Segunda a sexta, das 9h às 19h de Brasília. Cada reunião ocupa uma hora. O aceite vence em 15 minutos comerciais.</p>
 <Rehearsal/><RuleForm {...props} r={r} key={r.version}/></section>
}
function RuleForm({r,members,save,submit}){
 const [order,set]=useState(leaders(members,r));
 return <form onSubmit={e=>{
  e.preventDefault();const f=new FormData(e.currentTarget),num=k=>f.get(k)===''?null:Number(f.get(k));
  save({action:'schedule21',version:r.version,min:num('min'),quota:num('quota'),limit:num('limit'),penalty:f.get('penalty'),auto:f.has('auto'),override:f.has('override'),order:order.map(x=>x.email),visible:f.getAll('visible').map(Number)});
 }}>
 <details open><summary>Conversão e novos closers</summary>
 <p>Maior conversão histórica entre os disponíveis. Em empate, menos atribuições e depois ordem alfabética. Preencha ambos os campos para reservar uma parcela das reuniões aos novatos.</p>
 <div className="pair"><label className="field">Mínimo de reuniões realizadas<input type="number" min="1" max="100000" name="min" defaultValue={r.min??''} placeholder="A definir"/></label>
 <label className="field">Cota do grupo iniciante (%)<input type="number" min="0" max="100" name="quota" defaultValue={r.quota??''} placeholder="A definir"/></label></div>
 <label className="tick"><input name="override" type="checkbox" defaultChecked={r.override}/>Permitir troca do indicado com justificativa obrigatória</label>
 <label className="tick"><input name="auto" type="checkbox" defaultChecked={r.auto}/>Redistribuir após 15 minutos sem aceite e alertar a liderança</label>
 <p>Sem redistribuição ou sem substituto, o horário permanece reservado. O SDR e a liderança recebem um alerta.</p>
 <h3>Prioridade para assumir</h3>
 {order.map((m,i)=><div className="sc-line" key={m.email}><span>{i+1}. {m.name}</span>{i>0&&<button type="button" className="link" onClick={()=>{const copy=order.slice();copy.splice(i,1);copy.splice(i-1,0,m);set(copy)}}>Subir</button>}</div>)}
 </details>
 <details><summary>Ausências do cliente</summary><p>Histórico permanente por agência. Ausências na outra agência geram apenas aviso.</p>
 <div className="pair"><label className="field">Aplicar a partir de quantas faltas?<input type="number" min="1" max="10000" name="limit" defaultValue={r.limit??''} placeholder="Sem limite definido"/></label>
 <label className="field">Consequência<select name="penalty" defaultValue={r.penalty}><option value="alert">Alertar liderança</option><option value="approval">Exigir autorização para reagendar</option><option value="lost">Marcar como perdida</option></select></label></div></details>
 <details><summary>Indicadores visíveis à liderança</summary><div className="sc-grid">{metrics.map((title,i)=><label key={i} className="tick"><input type="checkbox" name="visible" value={i} defaultChecked={r.visible.includes(i)}/>{title}</label>)}</div></details>
 {submit('Salvar regras e painel')}{r.version>0&&<small role="status">Configuração salva · versão {r.version}</small>}
 </form>
}
export function AgendaReport({info,members,deals,settings}){
 const r=config21(settings);
 const [agency,set]=useState('');
 const group=r.visible.includes(11)?agency:'';
 const people=members.filter(m=>['Closer','Vendas'].includes(m.role)||deals.some(d=>[...(d.meetings||[]),d.meeting].some(t=>t?.closer===m.email||t?.assignments?.some(a=>a.email===m.email))));
 return <section className="panel supplemental sc"><div className="panelHead"><div><h2>Desempenho dos closers</h2><p>Histórico completo · Personalize em Regras de atendimento</p></div>
 {r.visible.includes(11)&&<label className="field">Empresa<select value={group} onChange={e=>set(e.target.value)}><option value="">Ambas</option>{agencies.map(x=><option key={x}>{x}</option>)}</select></label>}</div>
 {!people.length&&<p>Sem closers cadastrados ou reuniões no histórico.</p>}
 {people.map(x=>{
  const s=stats(deals,x.email,group,info?.reviews);
  const values=[s.received,s.done,s.cancel,s.moved,pct(s.missRate),pct(s.rate),cash(s.value),cash(s.ticket),s.time==null?'—':s.time.toFixed(1)+' min',s.lost,s.grade==null?'—':s.grade.toFixed(1)+'/10'];
  return <details key={x.email}><summary>{x.name}{r.visible.includes(5)?' · '+pct(s.rate):''}</summary><div className="sc-grid">
   {values.map((v,i)=>r.visible.includes(i)&&<div className="sc-cell" key={i}><small>{metrics[i]}</small><b>{v}</b></div>)}
  </div></details>
 })}
 <p>Conversão considera uma venda por oportunidade, atribuída à última reunião realizada. Ausências consideram faltas sobre realizadas e faltas. Tempo de aceite em minutos corridos. Traço indica ausência de dados.</p>
 </section>
}
export function Booking(props){
 const {d,deals,save,user,ownername,submit,busy,act,lead}=props;
 const m=d.meeting,pending=m?.status==='Agendada',now=localNow();
 const [at,setAt]=useState(''),[selected,select]=useState('');
 const plan=scheduler(props,d),list=at>=now?plan.options(at):[],first=list[0],r=plan.r;
 const chosen=r.override&&list.some(x=>x.email===selected)?selected:first?.email||'';
 const counts=absences(d,deals);
 const requireApproval=r.limit&&counts.own>=r.limit&&r.penalty==='approval'&&!m?.authorized;
 const [cancel,show]=useState(false);
 const [note,setNote]=useState('');
 const send=choice=>save({action:'agenda21',choice,id:d.id,revision:d.revision});
 const change=t=>{setAt(t);select('')};
 const proposed=m?.requested?m.options?.filter(t=>t>=now&&plan.options(t).length).map(t=>({at:t,...plan.options(t)[0]})):[];
 const slots=proposed?.length===3?proposed:plan.slots(at&&at>now&&!m?.requested?at:now);
 const canMiss=m&&Date.now()>=instant(m.at)+900000&&!m.joined;
 const action=result=>save({action:'meetingResult',result,note,id:d.id,revision:d.revision});
 if(d.consent==='Descadastrado')return <p>Contato encerrado a pedido do cliente.</p>;
 return <div className="sc stack">
 <p>Agenda interna · Horário de Brasília · Sem envio externo. As respostas do cliente são simulações.</p>
 <div className="sc-cell">Ausências em {d.agency} · {counts.own}{counts.other>0&&<strong className="notice">Atenção · {counts.other} ausência(s) na outra agência, fora desta contagem.</strong>}</div>
 {m&&<div className="stack inset"><h3>{date(m.at)} · {m.status}</h3>
 <p>{ownername(m.closer)} · SDR {ownername(m.sdr)}</p><p>{m.participants} · {m.objective}</p><p className="preserve">{m.brief}</p>
 {pending&&<>
 <strong>{m.accepted?'Passagem aceita':'Aceite pendente · 15 min comerciais'} · {m.joined?'Cliente na sala':m.confirmed?'Presença confirmada':'Aguardando confirmação'}</strong>
 {m.alert&&<p className="notice">{m.alert}</p>}
 {m.priority===user.email&&<button className="primary" disabled={busy} onClick={()=>send('take')}>Assumir reunião</button>}
 {!m.accepted&&user.email===m.closer&&<button className="primary" disabled={busy} onClick={()=>action('Confirmar passagem')}>Li o histórico e aceito a reunião</button>}
 <details><summary>Lembretes e mensagens simuladas</summary>
 <p>WhatsApp do closer · Nova reunião com {d.name} em {date(m.at)}. Confira a ficha e confirme o recebimento.</p>
 <p>24h antes · Podemos confirmar nossa reunião de {date(m.at)}?</p>
 <p>1h antes · Nos encontramos em uma hora. [Link simulado]</p>
 <p>No horário · Já estou na sala. [Link simulado]</p>
 <p>Após 10 min sem entrada · Precisa de ajuda para acessar?</p>
 <p>Registro manual de contato externo</p><div className="tools">{['Confirmação enviada','Lembrete enviado'].map(v=><button type="button" key={v} className="secondary" disabled={busy||m[v]} onClick={()=>action(v)}>{m[v]?'✓ ':''}{v}</button>)}</div></details>
 <h3>Simular resposta do cliente</h3><div className="tools">
 <button className="secondary" disabled={busy||m.confirmed} onClick={()=>send('confirm')}>Confirmar presença</button>
 <button className="secondary" disabled={busy} onClick={()=>send('change')}>Reagendar reunião</button>
 <button className="secondary" onClick={()=>show(!cancel)}>Cancelar reunião</button></div>
 {cancel&&<form onSubmit={e=>act(e,'meetingResult',{result:'Cancelada'})}><label className="field">Motivo do cancelamento (opcional)<textarea name="note" maxLength={1500}/></label>{submit('Cancelar e liberar horário')}</form>}
 {!m.joined&&<button disabled={busy} className="secondary" onClick={()=>send('join')}>Registrar entrada na sala</button>}
 {m.accepted&&<label className="field">Observações do resultado<textarea value={note} maxLength={1500} onChange={e=>setNote(e.target.value)}/></label>}
 {m.accepted&&<div className="tools"><button className="primary" disabled={busy} onClick={()=>action('Realizada')}>Marcar realizada</button>
 <button className="secondary" disabled={!canMiss||busy} onClick={()=>action('Falta')}>Registrar falta</button></div>}
 {!canMiss&&!m.joined&&<small>O registro de falta abre 15 minutos após o início.</small>}
 </>}
 {m.offer&&<><p>Antes de encerrar, quer escolher outro horário?</p><div className="tools"><button className="primary" onClick={()=>send('change')}>Ver opções</button><button className="secondary" onClick={()=>send('decline')}>Recusar e devolver ao SDR</button></div></>}
 {m.requested&&<><p>{m.reminded?'Lembrete simulado · Qual destes horários funciona melhor?':'Aguardando escolha · Lembrete em 1h e retorno ao SDR após mais 30 min.'}</p><button className="secondary" onClick={()=>send('decline')}>Nenhum desses horários funciona para mim</button></>}
 {m.note&&<p>Registro · {m.note}</p>}
 {m.returned&&<strong>{m.returned}</strong>}
 {m.immediate&&<form onSubmit={e=>act(e,'agenda21',{choice:'immediate'})}><label className="field">Tentativa imediata de reagendamento<textarea required name="note" maxLength={500}/></label><p>Depois, retornos nos dias 1, 3, 7 e encerramento no dia 10.</p>{submit('Registrar tentativa imediata')}</form>}
 </div>}
 {requireApproval?<div><p>Limite atingido. A liderança precisa autorizar o reagendamento.</p>{lead&&m?.escalation&&<button className="primary" onClick={()=>send('authorize')}>Autorizar reagendamento</button>}</div>:null}
 {(!requireApproval||lead)&&<details open={!pending}><summary>{pending?'Reagendar reunião':'Agendar reunião'}</summary>
 <form onSubmit={e=>act(e,'meeting')}>
 <label className="field">Data e hora · Brasília<input type="datetime-local" min={now} required name="at" value={at} onChange={e=>change(e.target.value)}/></label>
 {(!first||m?.requested)&&<><p>{at&&!first?'Sem profissional disponível nesse horário. ':''}Próximos horários de uma hora</p>
 {slots.map(x=><button type="button" className="sc-line" key={x.at} onClick={()=>change(x.at)}>{date(x.at)} <b>{x.name}</b></button>)}
 {!slots.length&&<p>Nenhum horário livre nos próximos 60 dias. Confira os perfis de vendas e closer.</p>}</>}
 {first&&<><p>Indicação · {first.name}{first.email===m?.closer?' · Continuidade':first.junior?' · Em experiência':' · Conversão histórica'}</p>
 {list.map(x=><label className="sc-line" key={x.email}><input required type="radio" name="closer" value={x.email} checked={chosen===x.email} disabled={x!==first&&!r.override} onChange={()=>select(x.email)}/><span>{x.name} · {pct(x.rate)} · {x.done} realizadas</span></label>)}
 {first.email!==chosen&&<label className="field">Justificativa da troca<textarea name="reason" maxLength={500} required/></label>}</>}
 <label className="field">Participantes<input name="participants" required defaultValue={m?.participants||d.decider||d.name}/></label>
 <label className="field">Objetivo<input name="objective" required defaultValue={m?.objective||'Diagnóstico e apresentação da assessoria'}/></label>
 <label className="field">Resumo para o closer<textarea required name="brief" defaultValue={m?.brief||d.brief||[d.need,d.urgency,d.diagnosis].filter(Boolean).join(' · ')}/></label>
 <button className="primary" disabled={busy||!first}>{pending?'Reagendar e transferir':'Agendar e transferir'}</button>
 </form></details>}
 </div>
}

function Rehearsal(){
 const [step,set]=useState(-1440),[answered,confirm]=useState(false),[joined,enter]=useState(false);
 const m={at:'2027-01-12T15:00',status:'Agendada',confirmed:answered,joined:joined&&step>=0,closer:'Stefanie',sdr:'Gustavo'};
 const now=instant(m.at)+step*60000;
 const event=dueEvents(m,now)[0];
 const message=event?.startsWith('24h')?'Oi, Helena! Nossa reunião é amanhã às 15h, no horário de Brasília. Podemos confirmar?':
 event?.startsWith('1h')?'Helena, faltando uma hora para a reunião, aqui está o acesso à sala. [Link de teste]':
 event?.startsWith('Início')?'Oi, Helena! Já estou na sala. Pode entrar por aqui. [Link de teste]':
 event?.startsWith('10 min')?'Helena, está com dificuldade para entrar? Posso ajudar por aqui.':'';
 return <details><summary>Simular lembretes e ausência</summary>
 <p>Reunião fictícia com Helena · terça às 15h. Escolha um momento para ver o que o cliente e a equipe receberiam. Nada será salvo ou enviado.</p>
 <div className="tools">{[[-1440,'24h antes'],[-60,'1h antes'],[0,'15h'],[10,'15h10'],[15,'15h15']].map(([v,label])=><button type="button" className={step===v?'primary':'secondary'} aria-pressed={step===v} key={v} onClick={()=>set(v)}>{label}</button>)}</div>
 <label className="tick"><input type="checkbox" checked={answered} onChange={e=>confirm(e.target.checked)}/>Helena confirmou presença</label>
 {step>=0&&<label className="tick"><input type="checkbox" checked={joined} onChange={e=>enter(e.target.checked)}/>Helena entrou na sala</label>}
 <div className="sc-cell" aria-live="polite"><b>{date(localNow(new Date(now)))} · Cliente</b>{message||'Nenhuma mensagem neste momento.'}
 {step===-1440&&!answered&&<small>Confirmar presença · Reagendar · Cancelar</small>}
 <b>Equipe</b>{m.joined?'Cliente na sala. A mensagem de espera foi suspensa.':step===15?'Registro de falta liberado. Após a falta, Gustavo faz a tentativa imediata de reagendamento.':step===-60&&!answered?'Gustavo recebe o alerta de confirmação pendente. O horário permanece reservado.':answered?'Presença confirmada.':'Aguardando confirmação.'}</div>
 </details>
}
