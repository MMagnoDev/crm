// @ts-nocheck
import {useState} from 'react';
import {EntryMetrics} from './prospect';
import {goalKey,performanceFor} from '@/domain/performance.mjs';
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const date=d=>d.split('-').reverse().join('/');
export function PersonalGoal({members,settings,month,period,act,submit,done}){
 const [email,set]=useState('');
 return <form onSubmit={e=>act(e,'goal',{month,email},done)}>
  <h3>Meta individual · {period}</h3>
  <label className="field"><span>Responsável</span><select required value={email} onChange={e=>set(e.target.value)}>
   <option value="">Selecione uma pessoa</option>{members.map(m=><option key={m.email} value={m.email}>{m.name} · {m.role}</option>)}
  </select></label>
  {email&&<><label className="field"><span>Meta de recebimentos (R$)</span><input key={goalKey(month,email)} name="value" required type="number" min="0" step=".01" defaultValue={Number(settings[goalKey(month,email)]||0)/100}/></label>
  <p>Use zero para remover a meta individual. A meta geral é independente.</p>{submit('Salvar meta individual')}</>}
 </form>
}
export function Performance({deals,settings,lead,user,members,month,period,today,rows,open,configure}){
 const [selected,set]=useState('');
 const email=lead?selected:user.email;
 const m=performanceFor(deals,settings,month,today,email);
 function payments(title,items,paid=false){
  return <details><summary>{title}<small>{items.length} · {money(items.reduce((s,p)=>s+p.value,0))}</small></summary>
   {items.length?<div className="rows">{items.map(p=><button key={p.id} onClick={()=>open(p.deal)}>
    <span><strong>{p.deal.name}</strong><small>{p.deal.method} · {date(paid?p.paid.day:p.due)}</small></span><b>{money(p.value)}</b>
   </button>)}</div>:<p>Nenhum lançamento.</p>}</details>
 }
 return <section className="panel supplemental">
  <div className="panelHead"><div><h2>{lead?'Resultados por responsável':'Meus resultados'}</h2><p>{period} · Valores brutos por data de recebimento</p></div>
   {lead&&<button className="link" onClick={configure}>Configurar metas</button>}</div>
  {lead&&<label className="field"><span>Responsável</span><select value={selected} onChange={e=>set(e.target.value)}>
   <option value="">Toda a equipe</option>{members.map(x=><option key={x.email} value={x.email}>{x.name} · {x.role}</option>)}
  </select></label>}
  <div className="numbers">{[[email?'Meta individual':'Meta geral',m.goal?money(m.goal):'Sem meta'],['Recebido',money(m.gross)],['Atingimento',m.progress===null?'—':m.progress+'%'],['Conversão',m.conversion===null?'—':m.conversion+'%']].map(([title,value])=><div key={title}><small>{title}</small><b>{value}</b></div>)}</div>
  <p>Conversão = vendas ganhas ÷ negociações encerradas como ganhas ou perdidas no mês.</p>
  <EntryMetrics deals={deals} month={month} email={email}/>
  {payments('Recebimentos do mês',m.paid,true)}
  {payments('Em aberto com vencimento no mês',m.due)}
  {payments('Em atraso até ontem · todos os meses',m.overdue)}
  {[['Ganhas no mês',m.won],['Perdidas no mês',m.lost],['Retornos atrasados hoje',m.late],['Sem próxima ação hoje',m.missing]].map(([title,list])=><details key={title}><summary>{title}<small>{list.length}</small></summary>{rows(list,'Nenhuma oportunidade.')}</details>)}
 </section>
}
