import {useState} from 'react';
import {origins,byEntry} from '@/domain/prospect.mjs';
import './prospect.css';

export function ManualFields({settings}:any){
 const list=origins(settings);
 return <div className="pr-fields">
  <strong>Prospecção própria</strong>
  <p>O contato fica na sua carteira, sem rodízio ou prazo para a primeira resposta. Para distribuir uma mensagem recebida, use Conversas → Nova conversa.</p>
  <label className="field"><span>Origem da prospecção *</span><select required name="originId" key={list.version} defaultValue="">
   <option value="" disabled>Selecione a origem</option>
   {list.items.filter((t:any)=>t.active).map((t:any)=><option key={t.id} value={t.id}>{t.label}</option>)}
  </select></label>
  <label className="field"><span>Detalhes da origem (opcional)</span><textarea maxLength={500} name="detail" placeholder="Nome do evento, indicação ou contexto do contato"/></label>
 </div>
}
export function OriginManager({settings,save,busy}:any){
 const {items,version}=origins(settings);
 const [notice,set]=useState('');
 const [editing,edit]=useState<any>(null);
 function update(key:string|null,label:string,active:boolean,v:number,done?:()=>void){
  set('');
  save({action:'prospectOrigins',key,label,active,version:v},()=>{set('Origens atualizadas.');done?.()});
 }
 return <section className="panel supplemental">
 <h2>Origens da prospecção própria</h2>
 <p>Alterações valem para novos cadastros. As fichas existentes mantêm o nome registrado na captação.</p>
 <form className="pr-form" onSubmit={e=>{
   e.preventDefault();const form=e.currentTarget;
   update(null,String(new FormData(form).get('label')),true,version,()=>form.reset());
 }}><input aria-label="Nova origem" name="label" maxLength={80} required placeholder="Nova origem"/><button className="primary" disabled={busy}>Adicionar</button></form>
 <small role="status">{notice}</small>
 <details><summary>Gerenciar categorias · {items.filter((t:any)=>t.active).length} ativas</summary>
 {items.map((t:any)=>editing?.id===t.id?<form key={t.id} className="pr-form" onSubmit={e=>{
   e.preventDefault();update(t.id,String(new FormData(e.currentTarget).get('label')),t.active,editing.version,()=>edit(null))
 }}><input required aria-label="Editar origem" name="label" maxLength={80} defaultValue={editing.label}/>
 <button className="secondary" disabled={busy}>Salvar</button><button type="button" onClick={()=>edit(null)}>Cancelar</button></form>:
 <div className="pr-form" key={t.id}><span>{t.label}{!t.active&&' · Inativa'}</span>
 <button type="button" className="link" disabled={busy} onClick={()=>{set('');edit({...t,version})}}>Editar</button>
 <button type="button" className="secondary" disabled={busy} onClick={()=>update(t.id,t.label,!t.active,version)}>{t.active?'Desativar':'Reativar'}</button></div>)}
 </details></section>
}
export function EntryMetrics({deals,month,email}:any){
 const data=byEntry(deals,month,email);
 return <div className="pr-stats"><h3>Desempenho por origem</h3>
 <p>Por vendedor que captou o contato ou recebeu a primeira distribuição, mesmo após uma transferência. Entradas usam a data de cadastro. Vendas, perdas e valor vendido usam o mês de fechamento.</p>
 <div className="pr-grid">{data.map((r:any)=><div className="pr-card" key={r.label}>
 <strong>{r.label}</strong><b>{(r.amount/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b>
 <span>Entradas <b>{r.leads}</b></span><span>Vendas <b>{r.wins}</b></span><span>Perdas <b>{r.losses}</b></span><span>Conversão <b>{r.rate}</b></span>
 </div>)}</div>
 {data.length===4&&<p>Sem classificação inclui registros sem identificação de prospecção ou fila. Eles entram no consolidado pelo responsável atual.</p>}
 </div>
}
