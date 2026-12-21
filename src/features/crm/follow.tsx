// @ts-nocheck
import {useState} from 'react';
import {businessDay} from '@/domain/commercial.mjs';
import {cadence,scenarios,followLabel,datesFor,initialScenario,enabled} from '@/domain/follow.mjs';
const fmt=s=>s.split('-').reverse().join('/');
export function CadenceRules({settings,save,busy}){
 const [saved,show]=useState(false);
 return <form key={settings.cadence} className="followBox" onChange={()=>show(false)} onSubmit={e=>{
  e.preventDefault();
  const days=new FormData(e.currentTarget).getAll('days').map(Number);
  save({action:'cadence',days},()=>show(true));
 }}>
 <h3>Cadência de follow-up</h3>
 <p>Dias corridos a partir do contato, em todos os funis. Uma data combinada substitui a primeira data e desloca as demais pelo mesmo intervalo. Alterações valem para novas sequências.</p>
 <div className="followDates">{cadence(settings).map((n,i)=><label className="field" key={i}><span>{i===3?'Encerramento':'Tentativa '+(i+1)}</span><input type="number" name="days" required min="1" max="365" defaultValue={n}/></label>)}</div>
 <button disabled={busy} className="primary">Salvar cadência</button>{saved&&<small role="status">Cadência salva.</small>}</form>
}
export function ContactOptions({d,inbox=false}){
 const [kind,choose]=useState(inbox?'Resposta do cliente':'Contato realizado');
 return <><label className="field"><span>Registro manual</span><select name="kind" value={kind} onChange={e=>choose(e.target.value)}>{(inbox?['Resposta do cliente','Contato realizado','Nota interna']:['Contato realizado','Resposta do cliente','Nota interna','Descadastro']).map(k=><option key={k}>{k}</option>)}</select></label>
 {kind==='Contato realizado'&&!d.follow&&enabled(d)&&<><p>Este registro inicia a cadência em dias corridos.</p><PlanFields d={d}/></>}
 {kind==='Contato realizado'&&d.follow&&<p>Para concluir uma tentativa, use o acompanhamento na ficha. Este registro avulso não avança a sequência.</p>}</>
}
function PlanFields({d,preview=false,settings={}}){
 const day=businessDay(),f=d.follow;
 const [date,pick]=useState(f?.agreed??(d.due>day?d.due:''));
 const [scenario,choose]=useState(f?.scenario??initialScenario(d));
 const dates=datesFor(f?.start||day,date,f?.days||cadence(settings));
 return <><label className="field"><span>Situação do cliente</span><select name="scenario" value={scenario} onChange={e=>choose(Number(e.target.value))}>{scenarios.map(([title],i)=><option key={title} value={i}>{title}</option>)}</select></label>
 <label className="field"><span>Compromisso de retorno {scenario===5?'':'(opcional)'}</span><input name="agreed" type="date" min={day} required={scenario===5} value={date} onChange={e=>pick(e.target.value)}/></label>
 {preview&&<p>{dates.map(fmt).join(' · ')}</p>}</>
}
export function Follow({d,act,submit,settings,can}){
 const today=businessDay(),f=d.follow;
 if(!enabled(d))return d.status==='Aberta'&&d.consent==='A confirmar'?<p className="notice">Para iniciar os follow-ups, registre a autorização de contato na ficha.</p>:null;
 const final=f?.index===3;
 return <section className="followBox">
 {f&&<><h3>{followLabel(f.index)} · {d.due<today?'Em atraso':d.due===today?'Hoje':'Agendado'}</h3>
 <p>{scenarios[f.scenario][0]}{f.agreed?' · Retorno combinado para '+fmt(f.agreed):''}</p>
 <div className="followDates">{f.dates.map((v,i)=><div key={i} data-state={i===f.index?'now':i<f.index?'done':'next'}><small>{i<f.index?'✓ ':''}{i===3?'Encerramento':'Follow-up '+(i+1)}</small><b>{fmt(v)}</b></div>)}</div>
 {can&&d.due<=today&&<form key={f.index} onSubmit={e=>act(e,'followDone',{step:String(f.index+1)})}>
 <label className="field"><span>Mensagem enviada manualmente</span><textarea name="note" required maxLength={2000}/></label>
 {final&&<label className="tick"><input required type="checkbox" name="confirm" value="yes"/>Enviei o encerramento. Marcar como perdido — {scenarios[f.scenario][1].toLowerCase()}.</label>}
 {submit(final?'Encerrar e mover para Perdidos':'Registrar tentativa já realizada')}</form>}</>}
 {can&&(!f||!f.index)&&<details><summary>{f?'Ajustar compromisso de retorno':'Programar follow-ups'}</summary>
 <form onSubmit={e=>act(e,'followPlan')}><PlanFields d={d} settings={settings} preview/><p>O agendamento substitui a próxima tarefa. O CRM não envia mensagens.</p>{submit('Salvar datas')}</form></details>}
 </section>
}
