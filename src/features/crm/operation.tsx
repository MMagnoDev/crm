// @ts-nocheck
'use client';
import {financialSummary} from '@/domain/billing.mjs';
import {reminders,shiftHour} from '@/domain/agenda.mjs';
import {ManualFields} from './prospect';
import {origins} from '@/domain/prospect.mjs';
import {ContactOptions,Follow} from '@/features/crm/follow';
import {RepeatNotice} from '@/features/crm/repeat-notice';
import {useState} from 'react';
import {CalendarClock,ChevronRight,Check,Phone,Users} from 'lucide-react';
import {agencies,channels,consent,groups,approaches,offerings,roles,localNow,canClose,contactKey,normalize,config,expired,currentProduct,total} from '@/domain/operation.mjs';
import {active,businessDay} from '@/domain/commercial.mjs';
export const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const fmt=d=>d?d.slice(0,10).split('-').reverse().join('/')+(d.length>10?' às '+d.slice(11,16):''):'Sem data';
const options=items=>items.map(s=><option key={s}>{s}</option>);
const team=members=>members.map(m=><option key={m.email} value={m.email}>{m.name} · {m.role}</option>);
export function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
export function Contact({d={},act,submit,deals,open,lead,members,createKey,done,save,settings,busy}){
 const creating=!d.id;
 const [source,setSource]=useState(d.source||'Prospecção');
 const [agency,setAgency]=useState(d.agency||agencies[0]);
 const [contact,setContact]=useState(d.contact||''),[permission,setPermission]=useState(d.consent||consent[0]);
 const matches=contactKey(contact).length>2?deals.filter(x=>x.id!==d.id&&(x.contactKey===contactKey(contact)||normalize(x.name).includes(normalize(contact))||normalize(x.company).includes(normalize(contact)))):[];
 const exists=matches.find(x=>x.contactKey===contactKey(contact)&&['Aberta','Repescagem'].includes(x.status));
 return <form onSubmit={e=>act(e,creating?'create':'contact',creating?{requestId:createKey.current,manual:true,originVersion:origins(settings).version}:{},done)}>
  {creating?<div className="pair"><Field label="Telefone ou e-mail"><input required autoFocus name="contact" value={contact} onChange={e=>setContact(e.target.value)} placeholder="Localize o contato antes de cadastrar"/></Field><Field label="Produto ou serviço de interesse"><input required name="product" placeholder="Ex.: identidade visual" list="oferta"/></Field></div>:<Field label="Telefone ou e-mail"><input required name="contact" value={contact} onChange={e=>setContact(e.target.value)} placeholder="Localize o contato antes de cadastrar"/></Field>}
  {matches.length>0&&<div className="notice"><strong>{exists?'Contato com atendimento em andamento':'Histórico encontrado'}</strong>{matches.slice(0,4).map(x=><button className="pathRow" type="button" key={x.id} onClick={()=>open(x)}>{x.name} · {x.status}<ChevronRight size={15}/></button>)}</div>}
  <div className="pair"><Field label="Nome do cliente ou empresa"><input required name="name" defaultValue={d.name}/></Field><Field label="Empresa"><input name="company" defaultValue={d.company}/></Field></div>
  <div className="pair"><Field label="Agência"><select name="agency" value={agency} onChange={e=>setAgency(e.target.value)}>{options(agencies)}</select></Field><Field label="Canal"><select name="source" value={source} onChange={e=>setSource(e.target.value)}>{options(channels)}</select></Field></div>
  {creating&&exists&&<RepeatNotice deal={exists} agency={agency} settings={settings} save={save} busy={busy}/>}
  {creating&&<ManualFields settings={settings}/>}
  <Field label="Permissão de contato"><select name="consent" value={permission} onChange={e=>setPermission(e.target.value)}>{options(consent)}</select></Field>
  {permission==='Autorizado'&&<div className="pair"><Field label="Origem da permissão"><input name="permissionSource" required defaultValue={d.consent==='Descadastrado'?'':d.permissionSource}/></Field><Field label="Data da permissão"><input name="permissionDate" type="date" max={businessDay()} required defaultValue={d.consent==='Descadastrado'?businessDay():d.permissionDate||businessDay()}/></Field></div>}
  {creating&&<details className="formDisclosure"><summary>Agendar próximo contato (opcional)</summary><div className="pair"><Field label="Próxima ação"><input name="next"/></Field><Field label="Data do retorno"><input type="date" name="due"/></Field></div></details>}
  <details className="formDisclosure"><summary>Indicação, histórico e campanha</summary><div className="stack">
   <Field label="Origem da indicação ou campanha"><input name="origin" defaultValue={d.origin}/></Field>
   <Field label="Histórico anterior"><textarea name="priorHistory" defaultValue={d.priorHistory}/></Field>
   <Field label="Última compra"><select name="group" defaultValue={d.group}><option value="">Sem classificação</option>{options(groups)}</select></Field>
   <Field label="Abordagem do piloto"><select name="approach" defaultValue={d.approach} disabled={permission!=='Autorizado'}><option value="">Fora do piloto</option>{options(approaches)}</select></Field>
   <p>Para o piloto, registre a autorização e a última compra.</p>
  </div></details>
  {!exists&&<div className="formFooter">{submit(creating?'Criar oportunidade':'Salvar dados')}</div>}
 </form>
}
export function Diagnose({d,act,submit,settings}){
 const playbook=JSON.parse(settings.playbook||'{}');
 return <form onSubmit={e=>act(e,'diagnose')}>
  <p>Pedido inicial · <b>{d.product}</b></p>
  <div className="pair"><Field label="Decisor"><input name="decider" defaultValue={d.decider}/></Field><Field label="Urgência"><input name="urgency" defaultValue={d.urgency}/></Field></div>
  <Field label="Necessidade"><input name="need" defaultValue={d.need}/></Field>
  <details><summary>Contexto comercial e roteiro SPIN</summary><div className="stack">
  <p>Como o cliente vende hoje? O que dificulta o crescimento? Qual o impacto? Qual resultado a solução precisa trazer?</p>
  {['Faturamento','Quantidade de clientes','Origem das vendas','Ticket médio'].map((x,i)=>{const key=['revenue','customers','acquisition','average'][i];return <Field key={x} label={x}><input name={key} defaultValue={d[key]}/></Field>})}
  {playbook.approved&&<p className="preserve">{playbook.content}</p>}</div></details>
  <Field label="Diagnóstico"><textarea name="diagnosis" required defaultValue={d.diagnosis} placeholder="Situação, problema, implicação e solução necessária"/></Field>
  <Field label="Assessoria apresentada"><textarea name="presented" defaultValue={d.presented} placeholder="Descreva a solução apresentada, mesmo para pedidos avulsos."/></Field>
  <Field label="Objeções"><input name="objection" defaultValue={d.objection}/></Field>
  <details open={!!d.fallback}><summary>Assessoria recusada · oferecer serviço avulso</summary><div className="stack">
  <Field label="Motivo da recusa"><input name="decline" defaultValue={d.decline}/></Field>
  <Field label="Serviço avulso apresentado"><input name="fallback" list="avulsos" defaultValue={d.fallback}/></Field></div></details>
  {submit('Salvar diagnóstico')}
 </form>
}
export function MeetingAlerts({deals,user,onOpen}){
 const items=reminders(deals,user.email,localNow());
 if(!items.length)return null;
 return <div className="turnWarn" role="status"><b>Minha agenda · {items.length}</b>
  {items.map(({d,label})=><button type="button" key={d.id} onClick={()=>onOpen(d)}>{label} · {d.name} · {fmt(d.meeting.at)}</button>)}
 </div>
}
export {Booking as Meetings} from './schedule';
export function Interactions({d,act,submit,settings}){

 return <><Follow d={d} act={act} submit={submit} settings={settings} can/><details><summary>Registrar mensagem, resposta ou descadastro</summary>
 <form onSubmit={e=>act(e,'interaction')}><ContactOptions d={d}/><Field label="Mensagem ou observação"><textarea required name="note"/></Field>{submit('Registrar no histórico')}</form></details>
 {d.consent==='Descadastrado'?<p className="notice">Descadastro registrado. Não contatar.</p>:null}</>
}
export function Agenda({deals,match,open,ownername,history=false}){
 const items=deals.filter(match).flatMap(d=>[...(d.meetings||[]),d.meeting].filter(m=>m&&(history?m.status!=='Agendada':m.status==='Agendada')).map(m=>({m,d}))).sort((a,b)=>(history?-1:1)*a.m.at.localeCompare(b.m.at));
 return <div className="rows">{items.length?items.map(({d,m},i)=><button key={i} onClick={()=>open(d)}><CalendarClock size={19}/><span><strong>{d.name}</strong><small>{m.objective} · {ownername(m.closer)}</small></span><span>{fmt(m.at)}<small>{m.status}{m.status==='Agendada'?(m.accepted?' · Passagem confirmada':' · A confirmar'):''}</small></span><ChevronRight size={16}/></button>):<div className="empty">Nenhuma reunião neste filtro</div>}</div>
}
export function Finance({d,can,act,submit,save,revision,user,members,busy}){
 const after=d.delivery||{};
 const {pending,gross,net,fees,balanced}=financialSummary(d);
 const history=d.history.filter(h=>['win','contract','collect','receive','month'].includes(h.event)||(!h.event&&/^(Venda ganha|Contrato anexado|Cobrança ·|Recebimento confirmado|Baixa de boleto|Nova mensalidade)/.test(h.text))).reverse();
 const when=stamp=>new Date(stamp).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
 const allowed=can||user.email===after.manager;
 return <><div className="numbers">{[['Contratado',d.amount],['A receber',pending],['Bruto recebido',gross],['Taxas',fees],['Líquido recebido',net]].map(([label,v])=><div key={label}><small>{label}</small><b>{money(v)}</b></div>)}</div>
 {!balanced&&<p className="notice" role="alert">Valores divergentes. Confira o total contratado, os créditos e as taxas das parcelas.</p>}
 <details><summary>Histórico financeiro · {history.length}</summary>{history.map((h,i)=><p key={i}><small>{when(h.stamp)} · {h.who}</small><br/>{h.text}</p>)}</details>
 {d.collection&&d.consent!=='Descadastrado'&&<p>Próxima cobrança · {fmt(d.collection.due)} · {d.collection.note}</p>}
 {can&&pending>0&&d.consent!=='Descadastrado'&&<details><summary>Registrar cobrança manual</summary><p>O próximo contato vale para todo o saldo desta venda. O registro não envia mensagens.</p><form onSubmit={e=>act(e,'collect',{},()=>{})}><Field label="Ação realizada"><textarea name="note" required/></Field><Field label="Próximo contato"><input name="due" type="date" required/></Field>{submit('Registrar cobrança')}</form></details>}
 {allowed&&<details><summary>Contrato e pós-venda · {after.status||'Aguardando repasse'}</summary><div className="stack">
 <strong>{d.name} · {d.sold} · {money(d.amount)}</strong>
 {!d.contract?<p>Sem contrato anexado.</p>:d.contractVersions.map((v,i)=><div key={i}>
  <a className="link" href={'/api/crm?contract='+encodeURIComponent(d.id)+'&version='+(i+1)}>Baixar PDF · Versão {i+1}{i===d.contractVersions.length-1?' (atual)':''}</a>
  {v.stamp&&<small> · {when(v.stamp)} · {v.by}</small>}</div>).reverse()}
 {can&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);f.set('id',d.id);f.set('revision',revision);const form=e.currentTarget;save(f,()=>form.reset())}}><Field label="Anexar contrato · PDF até 5 MB"><input required type="file" accept="application/pdf" name="file"/></Field>{submit(d.contract?'Adicionar nova versão':'Salvar contrato')}</form>}
 <form onSubmit={e=>act(e,'delivery',{},()=>{})}>
 <Field label="Responsável pelo pós-venda"><select required name="manager" defaultValue={after.manager||user.email}>{team(members)}</select></Field>
 <Field label="Escopo contratado"><textarea name="scope" required defaultValue={after.scope||d.sold}/></Field>
 <Field label="Cronograma"><textarea name="schedule" required defaultValue={after.schedule}/></Field>
 <Field label="Entregas realizadas"><textarea name="progress" defaultValue={after.progress}/></Field>
 <Field label="Situação"><select name="deliveryStatus" defaultValue={after.status}>{options(['Aguardando início','Em execução','Entregue','Cancelado'])}</select></Field><p>O início manual exige pelo menos um crédito confirmado. Valide a condição de início antes de liberar a produção.</p>{submit('Salvar pós-venda')}
 </form></div></details>}</>
}
export function ProductLists(){return <><datalist id="oferta">{options(offerings)}</datalist><datalist id="avulsos">{options(offerings.slice(1))}</datalist></>}
