'use client';
import {useState,useEffect} from 'react';
import {ChevronRight,CheckCircle2,RotateCcw,LockKeyhole,PencilLine,BookOpenCheck,Clock3} from 'lucide-react';
import {approvals} from '@/domain/plan-support.mjs';
import {fields,doneStatus} from '@/domain/implementation.mjs';
import {fronts,priorities,statuses,stages,environments} from '@/domain/plan-catalog.mjs';
import {businessDay} from '@/domain/commercial.mjs';
import {Guide,Sheet} from './implementation-guide';
import {memberName,type Member,type Task} from '@/features/implementation/implementation';
type Props={
  task:Task;cards:Task[];members:Member[];editable:boolean;onOpen:(id:string)=>void;onClose:()=>void;
  refresh:()=>Promise<void>;onSaved:()=>void;
};
type Entry={by:string;at:string;note:string;revision:number;changes:Record<string,[string|string[],string|string[]]>};
const labels=fields as Record<string,string>;
const pages=['Tarefa','Gestão','Teste e aceite','Histórico'];
function History({task,members,cards}:{task:Task;members:Member[];cards:Task[]}){
  const [events,load]=useState<Entry[]|null>(null);
  const [failed,fail]=useState(false);
  useEffect(()=>{
    if(!task.revision){load([]);return}
    let live=true;
    fetch('/api/crm?planHistory='+encodeURIComponent(task.id),{cache:'no-store'}).then(async r=>{
      if(!r.ok)throw Error();
      const entries=await r.json() as Entry[];
      if(live)load(entries)
    }).catch(()=>{if(live)fail(true)});
    return ()=>{live=false};
  },[task.id,task.revision]);
  function display(k:string,v:string|string[]){
    if(Array.isArray(v))return v.map(id=>cards.find(t=>t.id===id)?.title||id).join(', ')||'Nenhuma';
    if(!v)return 'Em branco';
    if(['executor','reviewer','resolver'].includes(k))return members.find(m=>m.email===v)?.name||v;
    return ['due','tested'].includes(k)?v.split('-').reverse().join('/'):v;
  }
  return <><h3>Histórico de alterações</h3>
    {failed?<p role="alert">Não foi possível carregar. Reabra o histórico para tentar de novo.</p>:!events?<p>Carregando…</p>:events.map(entry=>
      <article className="ip-event" key={entry.revision}><strong>{entry.by}</strong>
        <small>{new Date(entry.at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} · Horário de Brasília</small>
        {entry.note&&<p className="ip-callout">{entry.note}</p>}
        {Object.entries(entry.changes).map(([k,[from,to]])=><div key={k}><b>{labels[k]}</b>
          <p><s>{display(k,from)}</s></p><p>{display(k,to)}</p></div>)}
      </article>)}
    <article className="ip-event"><strong>{task.baseline?.source||'Nova tarefa'}</strong>
      {task.baseline?<><p>{task.baseline.title} · {task.id}</p><p>{task.baseline.checked?'Marcada como concluída':'Desmarcada'} na origem. O registro anterior cobre somente o escopo original.</p></>:<p>Adicionada na reorganização do plano, sem marcação anterior.</p>}</article></>
}
export default function TaskEditor({task,cards,members,editable,onOpen,onClose,refresh,onSaved}:Props){
  const [base,setBase]=useState(task);
  const [draft,setDraft]=useState(task);
  const [page,tab]=useState(0);
  const [edit,editText]=useState(false);
  const [note,setNote]=useState('');
  const [error,warn]=useState('');
  const [busy,setBusy]=useState(false);
  const [conflict,flag]=useState(false);
  const [discard,confirmDiscard]=useState<null|string>(null);
  const leaders=members.filter(person=>person.role==='Liderança');
  const byId=Object.fromEntries(cards.map(t=>[t.id,t]));
  const who=(v:string)=>memberName(members,v);
  const fixed=base.needs.filter(id=>!base.extra.includes(id));
  const needs=[...fixed,...draft.extra];
  const pending=needs.filter(id=>byId[id].status!==doneStatus);
  const related=base.related.filter(id=>!needs.includes(id));
  const changes=Object.fromEntries(Object.keys(fields).filter(key=>JSON.stringify(draft[key as keyof Task])!==JSON.stringify(base[key as keyof Task])).map(key=>[key,draft[key as keyof Task]]));
  const dirty=!!Object.keys(changes).length||!!note.trim();
  const stale=task.revision!==base.revision||conflict;
  function leave(id=''){
    if(busy)return;
    if(dirty){confirmDiscard(id);return}
    if(id)onOpen(id);else onClose();
  }
  function go(n:number){tab(n);warn('')}
  function set(key:keyof Task,value:string|string[]){
    warn('');
    setDraft(prev=>({...prev,[key]:value}));
  }
  const shared=(key:keyof Task)=>({value:String(draft[key]),disabled:!editable||busy,onChange:(e:{target:{value:string}})=>set(key,e.target.value)});
  const textField=(key:keyof Task,label:string,rows=2,max=1500,placeholder='')=><label className="field">
    <span>{label}</span><textarea {...shared(key)} placeholder={placeholder} maxLength={max} rows={rows}/></label>;
  const list=(key:keyof Task,label:string,items:string[],empty?:string)=><label className="field"><span>{label}</span>
    <select {...shared(key)}>{empty&&<option value="">{empty}</option>}{items.map(v=><option key={v}>{v}</option>)}</select></label>;
  const leader=(key:'executor'|'reviewer'|'resolver',label:string)=><label className="field"><span>{label}</span><select {...shared(key)}>
    <option value="">A definir</option>{draft[key]&&!leaders.some(m=>m.email===draft[key])&&<option disabled value={draft[key]}>Reatribuir acesso</option>}
    {leaders.map(m=><option key={m.email} value={m.email}>{who(m.email)}</option>)}</select></label>;
  const linked=(id:string)=>{const t=byId[id];return <button type="button" key={id} className="ip-related" onClick={()=>leave(id)}>
    {t.status===doneStatus?<CheckCircle2 size={17} color="#087554"/>:t.blocked?<LockKeyhole size={17}/>:<Clock3 size={17}/>}
    <span><b>{t.title}</b><small>{fronts[t.front]} · {t.status} · {who(t.assignee)}</small></span><ChevronRight size={17}/></button>};
  async function save(){
    if(busy||!editable||!dirty||stale)return;
    setBusy(true);warn('');
    try{
      const response=await fetch('/api/crm',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'plan',step:base.id,revision:base.revision,changes,note})});
      const data=await response.json() as {error?:string};
      if(!response.ok){
        if(response.status===409){flag(true);await refresh()}
        throw Error(data.error||'Não foi possível salvar.');
      }
      await refresh();onSaved();
    }catch(e){warn(e instanceof Error?e.message:'Falha na comunicação. Tente de novo.')}
    finally{setBusy(false)}
  }
  return <Sheet title={base.title} wide onClose={()=>leave()} aside={<small>{fronts[base.front]} · {base.phase} · {base.id}</small>}
    footer={<>
      {discard!==null?<div className="ip-actions"><b>Descartar as alterações locais?</b><button className="secondary" onClick={()=>confirmDiscard(null)}>Continuar editando</button><button className="primary" onClick={()=>discard?onOpen(discard):onClose()}>Descartar</button></div>:<>
        {stale&&<div className="ip-conflict" role="alert">A versão compartilhada mudou. Seus campos continuam abertos para consulta.
          <button className="ip-inline" onClick={async()=>{await refresh();setBase(task);setDraft(task);setNote('');warn('');flag(false);go(0)}}>Descartar rascunho e ler versão atual</button></div>}
        {error&&!stale&&<p role="alert" className="ip-danger">{error}</p>}
        <div className="ip-actions">
          <Guide compact/>
          {editable&&base.status===doneStatus&&draft.status===doneStatus&&<button className="ip-inline" disabled={busy} onClick={()=>{set('status',statuses[0]);go(1)}}><RotateCcw size={16}/>Reabrir tarefa</button>}
          {!editable&&<small>Somente leitura</small>}
          {editable&&page===0&&!dirty&&<button className="primary" onClick={()=>go(1)}>Gerenciar tarefa</button>}
          {editable&&(page!==0||dirty)&&<button className="primary" disabled={busy||!dirty||stale} onClick={save}>{busy?'Salvando…':'Salvar alterações'}</button>}
        </div>
      </>}
    </>}>
    <div className="ip-sections" role="group" aria-label="Seções da tarefa">{pages.map((label,n)=>
      <button key={label} aria-pressed={page===n} onClick={()=>go(n)}>{label}</button>)}</div>
    <div className="ip-scroll" key={page}>
      {page===0&&<>
        <div className="ip-badges"><span>{draft.status}</span><span>Prioridade {draft.priority.toLowerCase()}</span>
          <span>{base.baseline?'Roteiro original':'Nova tarefa'}</span>{draft.integration&&<span>{draft.stage}</span>}</div>
        <div className="ip-callout ip-brief">
          <b>{draft.kind} · {draft.status===doneStatus?'Concluída':draft.approval}</b>
          <h3>O que posso fazer</h3><p>{draft.work}</p>
          <h3>O que falta</h3><p>{draft.input}</p>
          {draft.status!==doneStatus&&editable&&<button className="ip-inline" onClick={()=>go(1)}>Gerenciar autorização <ChevronRight size={15}/></button>}
        </div>
        <div className="ip-people"><div><small>Responsável</small>{who(draft.executor)}</div><div><small>Quem valida</small>{who(draft.reviewer)}</div><div><small>Prazo</small>{draft.due?draft.due.split('-').reverse().join('/'):'A combinar'}</div></div>
        {draft.status===statuses[2]&&<div className="ip-callout ip-stop">{draft.reason} · Desbloqueio com {who(draft.resolver)}</div>}
        {!!needs.length&&<div className={'ip-callout'+(pending.length&&draft.status!==doneStatus?' ip-stop':'')}>
          <b>{pending.length&&draft.status!==doneStatus?'Dependências pendentes':'Dependências'}</b>
          {needs.slice().sort((a,b)=>Number(pending.includes(b))-Number(pending.includes(a))).map(linked)}
        </div>}
        {editable&&<button className="ip-inline ip-edit" onClick={()=>editText(!edit)}><PencilLine size={16}/>{edit?'Visualizar roteiro':'Editar roteiro'}</button>}
        {edit?<div className="ip-fields">
          <label className="field"><span>Título</span><input {...shared('title')} maxLength={180}/></label>
          {textField('goal','Objetivo',3)}{textField('instructions','Passo a passo · uma instrução por linha',7,6500)}{textField('test','Teste e critério de aceite',5,3500)}
        </div>:<>
          <h3>Objetivo</h3><p>{draft.goal}</p>
          <h3>Passo a passo</h3><ol>{draft.instructions.split('\n').filter(Boolean).map((step,i)=><li key={i}>{step}</li>)}</ol>
          <div className="ip-callout"><b><BookOpenCheck size={18}/>Teste e critério de aceite</b><p>{draft.test}</p>
            <button className="ip-inline" onClick={()=>go(2)}>{editable?'Registrar teste':'Consultar teste'}</button></div>
          {draft.status!==doneStatus&&<><h3>Próximo passo</h3><p>{draft.next||'A definir'}</p></>}
        </>}
        {!needs.length&&<><h3>Dependências</h3><p>Nenhuma dependência.</p></>}
        {!!related.length&&<><h3>Cartões relacionados</h3>{related.map(linked)}</>}
      </>}
      {page===1&&<div className="ip-fields">
        <div className="ip-callout">
          {base.status===doneStatus?<p>A reabertura exige uma nova autorização para executar.</p>:list('approval','Autorização para executar esta tarefa',approvals)}
          <p>Salvar a decisão registra a autoria e a data no histórico. Nenhuma ação é iniciada automaticamente.</p>
        </div>
        <p>Função responsável · {base.role}</p>
        <div className="ip-pair">{leader('executor','Responsável pela execução')}{leader('reviewer','Quem valida')}</div>
        <div className="ip-pair">{list('priority','Prioridade',priorities)}<label className="field"><span>Prazo combinado</span><input type="date" {...shared('due')}/></label></div>
        {list('status','Situação',statuses)}
        {draft.status===statuses[2]&&<div className="ip-fields ip-callout ip-stop">{textField('reason','Motivo do bloqueio')}{leader('resolver','Quem pode desbloquear')}</div>}
        {!!pending.length&&<p className="ip-danger">Dependências pendentes · {pending.map(id=>byId[id].title).join(' · ')}</p>}
        {textField('next','Próximo passo')}
        {draft.front===1&&textField('choice','Escolha técnica e pendências',2,2000,'Solução, custo ou permissão a confirmar')}
        <label className="field"><span>Nota para o histórico</span><textarea value={note} onChange={e=>setNote(e.target.value)} disabled={!editable||busy} maxLength={3000} rows={3} placeholder="Registre uma decisão, dúvida ou ajuste para a outra líder."/></label>
        <details><summary>Outras dependências · {draft.extra.length}</summary>
          <p>As dependências do roteiro ficam em Tarefa. Selecione aqui outros pré-requisitos para esta entrega.</p>
          {cards.filter(t=>t.id!==base.id&&!fixed.includes(t.id)).map(t=><label className="ip-check" key={t.id}>
            <input type="checkbox" disabled={!editable||busy} checked={draft.extra.includes(t.id)} onChange={e=>set('extra',e.target.checked?[...draft.extra,t.id]:draft.extra.filter(id=>id!==t.id))}/>
            {t.title}</label>)}</details>
      </div>}
      {page===2&&<div className="ip-fields">
        <div className="ip-callout"><b>Critério de aceite</b><p>{draft.test}</p></div>
        {draft.integration&&<>{list('stage','Estado da integração',stages)}<p>Registre apenas o ambiente demonstrado. Esta alteração não ativa a integração.</p></>}
        <div className="ip-pair">{list('environment','Ambiente',environments,'Selecione')}<label className="field"><span>Data do teste</span><input type="date" max={businessDay()} {...shared('tested')}/></label></div>
        {textField('expected','Resultado esperado',3,3500)}{textField('observed','Resultado observado',3,3500)}
        {textField('evidence','Evidência',2,2500,'ID de caso fictício ou referência a uma captura sem dados de clientes ou chaves.')}
        <div className="ip-pair">{leader('reviewer','Quem valida')}{list('status','Situação',statuses)}</div>
        <p>Preencha o registro do teste para encaminhar à validação ou concluir. Se houver ajuste, registre uma nota em Gestão.</p>
      </div>}
      {page===3&&<History task={task} cards={cards} members={members}/>}
    </div>
  </Sheet>
}
