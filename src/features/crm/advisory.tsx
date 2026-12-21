// @ts-nocheck
'use client';
import {useState} from 'react';
import {advisory} from '@/domain/advisory.mjs';
import './advisory.css';

const indicators=[
 ['entries','Oportunidades'],['shown','Apresentações'],['proposals','Propostas enviadas'],
 ['won','Assessorias vendidas'],['converted','Conversão'],['singles','Passagens para avulsos'],
 ['declines','Recusas com motivo'],['pending','Apresentação pendente'],
 ['early','Saídas sem apresentação registrada'],['unknown','Histórico insuficiente']
];
export function Advisory({deals,month,period,rows,ownername}){
 const [owner,setOwner]=useState(''),[source,setSource]=useState('');
 const [choice,select]=useState(null);
 const {groups,owners,sources}=advisory(deals,month,owner,source);
 const data=choice&&groups[choice.index][1];
 const label=choice&&indicators.find(([key])=>key===choice.key)[1];
 return <section className="panel supplemental advisory">
  <h2>Indicadores de assessoria</h2>
  <p>Oportunidades abertas em {period}, acompanhadas até hoje. Cada ficha conta uma vez por indicador, pela agência de entrada e pelo responsável atual.</p>
  <div className="pair">
   <label className="field"><span>Responsável</span><select value={owner} onChange={e=>setOwner(e.target.value)}>
    <option value="">Toda a equipe</option>{owners.map(email=><option key={email} value={email}>{ownername(email)}</option>)}</select></label>
   <label className="field"><span>Origem</span><select value={source} onChange={e=>setSource(e.target.value)}>
    <option value="">Todos os canais</option>{sources.map(v=><option key={v}>{v}</option>)}</select></label>
  </div>
  <p><b>Qualificados · A definir</b> · Critérios pendentes. A simulação não classifica clientes.</p>
  <p>Selecione um número para consultar as fichas.</p>
  <div className="adv-scroll"><table>
   <thead><tr><th>Indicador</th>{groups.map(([name])=><th key={name}>{name.replace(' Design','')}</th>)}</tr></thead>
   <tbody>{indicators.map(([key,title])=><tr key={key}><th scope="row">{title}</th>{groups.map(([name,g],index)=>{
    const active=choice?.index===index&&choice?.key===key;
    return <td key={name}><button type="button" aria-pressed={active} aria-label={title+' · '+name+' · '+g[key].length+' fichas'} onClick={()=>select(active?null:{index,key})}>
     {key==='converted'?g.conversion:key==='shown'?g.coverage:g[key].length}
     {key==='converted'&&<small>{g.converted.length} de {g.shown.length}</small>}
     {key==='shown'&&<small>{g.shown.length} de {g.known}</small>}
    </button></td>
   })}</tr>)}</tbody>
  </table></div>
  {choice&&<article>
   <div className="panelHead"><h3>{label} · {groups[choice.index][0]} · {data[choice.key].length}</h3>
    <button className="link" onClick={()=>select(null)}>Fechar lista</button></div>
   {choice.key==='declines'&&data.reasons.length?data.reasons.map(r=><details key={r.label}><summary>{r.label}<small>{r.items.length}</small></summary>{rows(r.items,'')}</details>):rows(data[choice.key],'Nenhuma ficha neste recorte.')}
  </article>}
  <details><summary>Como os indicadores são calculados</summary>
   <p>Apresentações mostra a cobertura entre as oportunidades com histórico suficiente. A etapa de qualificação e um orçamento isolado não confirmam a apresentação.</p>
   <p>A conversão divide as vendas de assessoria com apresentação registrada pelas oportunidades com apresentação registrada. Sem base para o cálculo, aparece um traço.</p>
   <p>Propostas e passagens para avulsos consideram as etapas registradas, inclusive as anteriores. As recusas são agrupadas pelo motivo informado no diagnóstico.</p>
   <p>Fichas sem apresentação e sem histórico de criação, ou já ganhas sem esse registro, ficam em histórico insuficiente.</p>
  </details>
 </section>
}
