'use client';
import {useState} from 'react';
import {BriefcaseBusiness,Check,ChevronRight,CircleCheck,CircleDashed,Clock3,CodeXml,Hourglass,ListChecks,LockKeyhole,Search,ShieldCheck,SlidersHorizontal,UserRound,BookOpen,Layers3,ListFilter} from 'lucide-react';
import {approvals} from '@/domain/plan-support.mjs';
import {progress} from '@/domain/implementation.mjs';
import {fronts,priorities,statuses} from '@/domain/plan-catalog.mjs';
import {Guide,Sheet} from './implementation-guide';
import TaskEditor from './implementation-task';
import './implementation.css';
export {Guide};

export type Member={email:string;name:string;role:string;founder?:number};
type Source={title:string;checked:boolean;source:string};
export type Task={
  order:number;kind:string;work:string;input:string;approval:string;
  id:string;title:string;front:number;phase:string;role:string;priority:string;goal:string;test:string;instructions:string;
  next:string;status:string;executor:string;reviewer:string;assignee:string;due:string;reason:string;resolver:string;
  stage:string;choice:string;environment:string;tested:string;expected:string;observed:string;evidence:string;
  integration:boolean;baseline:Source|null;revision:number;related:string[];needs:string[];extra:string[];pending:string[];ready:boolean;blocked:boolean;
};
type Plan={cards:Task[];next?:Task;done:Set<string>;total:number;summary:{count:number;total:number}[];byId:Record<string,Task>;blocked:Task[];waiting:Task[]};
type Data={settings:Record<string,string>;members:Member[]};
type Props=Data&{editable:boolean;initialTask?:string;refresh:()=>Promise<void>;initialFront:number;onFront:(f:number)=>void};
export function memberName(members:Member[],email:string){
  if(!email)return 'A definir';
  const person=members.find(m=>m.email===email&&m.role==='Liderança');
  if(!person)return 'Reatribuir acesso';
  return members.some(m=>m.email!==email&&m.name===person.name)?person.name+' · '+email:person.name;
}
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function ImplementationSummary({settings,members,onOpen}:Data&{onOpen:(id?:string)=>void}){
  const {done,next,total}:Plan=progress(settings,members);
  return <button className="implementationLink" onClick={()=>onOpen()}>
    <ListChecks size={21}/><span><b>Implementações</b>
      <small>{next?'Ver tarefas e autorizações':done.size===total?'Plano concluído':'Conferir bloqueios'}</small>
    </span><span className="planCount">{done.size}/{total}</span><ChevronRight size={18}/>
  </button>;
}
function State({task}:{task:Task}){
  const index=statuses.indexOf(task.status);
  const Icon=[CircleDashed,Clock3,LockKeyhole,ShieldCheck,CircleCheck][index];
  return <span className={'ip-status ip-s'+index}><Icon size={15}/>{task.status}</span>
}
const blanks={approval:'',focus:'',phase:'',executor:'',reviewer:'',priority:'',status:'',query:'',origin:''};
export default function Implementation({settings,members,editable,initialTask,refresh,initialFront,onFront}:Props){
  const {cards,byId,next,done,total,summary,blocked,waiting}:Plan=progress(settings,members);
  const [front,setFront]=useState(initialFront);
  const [selected,select]=useState(initialTask||'');
  const [panel,setPanel]=useState('');
  const [filters,filter]=useState(blanks);
  const [more,toggleMore]=useState(false);
  const [saved,setSaved]=useState('');
  const leaders=members.filter(m=>m.role==='Liderança');
  const tasks=cards.filter(t=>front===2||t.front===front).sort((a,b)=>a.order-b.order);
  const focuses=[
    {name:'Posso desenvolver',test:(t:Task)=>t.kind==='Execução técnica'},
    {name:'Preciso de você',test:(t:Task)=>t.kind==='Decisão comercial'},
    {name:'API do WhatsApp',test:(t:Task)=>['meta-assets','meta-choice','meta-setup','meta-test','meta-live','human-e2e'].includes(t.id)}
  ];
  const who=(id:string)=>memberName(members,id);
  function pick(n:number){setFront(n);onFront(n);filter(blanks);setSaved('')}
  function open(id:string){if(front!==2&&byId[id].front!==front)pick(byId[id].front);setPanel('');setSaved('');select(id)}
  const active=Object.values(filters).filter(Boolean).length;
  const subset=tasks.filter(t=>(!filters.focus||focuses.some(f=>f.name===filters.focus&&f.test(t)))
    &&(!filters.approval||(t.status!==statuses[4]&&t.approval===filters.approval))
    &&(!filters.phase||t.phase===filters.phase)&&(!filters.priority||t.priority===filters.priority)
    &&(!filters.executor||(filters.executor==='none'?!t.executor:filters.executor===t.executor))
    &&(!filters.reviewer||(filters.reviewer==='none'?!t.reviewer:filters.reviewer===t.reviewer))
    &&(!filters.status||(filters.status==='ready'?t.ready:filters.status==='waiting'?t.pending.length>0:filters.status===t.status))
    &&(!filters.origin||(filters.origin==='old'?t.baseline:!t.baseline))
    &&clean([String(t.order+1).padStart(2,'0'),t.kind,t.work,t.input,t.id,t.title,t.goal,t.instructions,t.test,t.phase,who(t.executor),who(t.reviewer)].join(' ')).includes(clean(filters.query.trim())));
  const menus=[
    ['approval','Autorização pendente ou decidida','Todas',approvals],
    ['phase','Fase','Todas',[...new Set(tasks.map(t=>t.phase))]],
    ['executor','Responsável','Todos',['none',...leaders.map(m=>m.email)]],
    ['reviewer','Quem valida','Todos',['none',...leaders.map(m=>m.email)]],
    ['priority','Prioridade','Todas',priorities],
    ['status','Situação','Todas',['ready','waiting',...statuses]],
    ['origin','Origem','Todos',['old','new']]
  ] as const;
  const menuNames:Record<string,string>={none:'A definir',ready:'Sem dependências pendentes',waiting:'Com dependências',old:'Originais',new:'Adicionadas'};
  const stats=[{count:done.size,total},...summary];
  const blockText=(t:Task)=>[t.blocked?t.reason+' · '+who(t.resolver):'',t.pending.length?'Aguarda '+t.pending.map(id=>byId[id].title).join(' e '):''].filter(Boolean).join(' · ');
  return <div className="ip ip-board">
    <div className="ip-stats">
      {stats.map(({count,total},i)=>{
        const Icon=[Layers3,BriefcaseBusiness,CodeXml][i];
        const pct=Math.round(count*100/total);
        return <button key={i} className={'ip-stat ip-c'+i} onClick={()=>i?pick(i-1):setPanel('map')}>
          <span><Icon size={19}/>{['Progresso geral',...fronts][i]}</span>
          <strong>{count}<span> de {total}</span><em>{pct}%</em></strong>
          <span className="ip-track"><i style={{width:pct+'%'}}/></span>
          <small>{i===0?'Ver mapa das tarefas':count===1?'1 tarefa concluída':count+' tarefas concluídas'}{i===0&&<ChevronRight size={15}/>}</small>
        </button>
      })}
    </div>
    <div className="ip-focus" role="group" aria-label="Foco das implementações">
      {focuses.map((f,i)=><button key={f.name} aria-pressed={filters.focus===f.name} onClick={()=>{pick(2);filter({...blanks,focus:filters.focus===f.name?'':f.name})}}>
       <i className={'ip-dot dot'+i}/><span>{f.name}</span><strong>{cards.filter(f.test).length}</strong>
      </button>)}
    </div>
    {filters.focus===focuses[2].name&&<div className="ip-wa"><strong>Solicitação da API do WhatsApp</strong>
      <p>O inventário reúne os dados da Clean e da Minimum. A aprovação de um cartão não envia solicitações à Meta nem altera o número em uso.</p>
      <button className="ip-inline" onClick={()=>open('meta-assets')}>Consultar dados necessários <ChevronRight size={16}/></button></div>}
    <section className="panel ip-now">
      <button onClick={()=>next?open(next.id):setPanel(done.size===total?'map':'blocks')}>
        <i className="ip-icon"><ListChecks size={22}/></i>
        <span><small>{next?'Primeira tarefa sem dependências':done.size===total?'Plano concluído':'Nenhuma tarefa liberada'}</small>
          <b>{next?.title||(done.size===total?'Revisar entregas':'Resolver bloqueios')}</b>
          {next&&<span>{fronts[next.front]} · {next.status===statuses[3]?'Validação de ':''}{who(next.assignee)}</span>}
        </span><ChevronRight size={19}/></button>
      <button onClick={()=>setPanel('blocks')}>
        <i className="ip-icon ip-warning"><LockKeyhole size={19}/></i>
        <span><small>Bloqueios</small><b>{blocked.length?blocked.length+(blocked.length===1?' tarefa bloqueada':' tarefas bloqueadas'):'Sem bloqueios manuais'}</b>
          <span>{waiting.length} {waiting.length===1?'aguarda outra tarefa':'aguardam outras tarefas'}</span></span><ChevronRight size={19}/></button>
    </section>
    <div className="ip-toolbar">
      <div className="seg ip-tabs" role="group" aria-label="Filtrar por frente">{[2,0,1].map(n=>{const label=fronts[n]||"Todas";return (
        <button key={label} aria-pressed={front===n} className={front===n?'on':''} onClick={()=>pick(n)}>{label}</button>)})}</div>
      <button type="button" className="ip-inline" onClick={()=>document.getElementById('ip-support')?.scrollIntoView({behavior:'smooth'})}><BookOpen size={17}/>Playbook e registros</button>
    </div>
    <section className="panel ip-table">
      <div className="ip-listhead"><div><h2>{subset.length} {subset.length===1?'tarefa':'tarefas'}</h2>
        <p>{front===2?'Todas as frentes · cada tarefa exige autorização individual':front===0?'Decisões, roteiros e treinamento da equipe':'Ajustes, integrações e testes no site'}{!editable?' · Somente leitura':''}</p></div>
        <div className="ip-listtools"><label className="ip-search"><Search size={18}/><input type="search" aria-label="Buscar tarefa" placeholder="Buscar tarefa" value={filters.query} onChange={e=>filter({...filters,query:e.target.value})}/></label>
        <button className={'ip-filterbtn'+(more||active?' ip-blue':'')} aria-expanded={more} onClick={()=>toggleMore(!more)}><SlidersHorizontal size={16}/>Filtros{active?' ('+active+')':''}</button></div>
      </div>
      {more&&<div className="ip-filters">{menus.map(([key,label,all,options])=><label className="field" key={key}><span>{label}</span>
        <select value={filters[key]} onChange={e=>filter({...filters,[key]:e.target.value})}><option value="">{all}</option>{options.map(v=><option key={v} value={v}>{menuNames[v]||(key==='executor'||key==='reviewer'?who(v):v)}</option>)}</select>
      </label>)}</div>}
      {(!!active||!!saved)&&<div className="ip-notices">{saved&&<span role="status"><Check size={16}/>{saved}</span>}{!!active&&<button className="ip-inline" onClick={()=>filter(blanks)}>Limpar filtros</button>}</div>}
      <div className="ip-line ip-columns"><span>Tarefa e fase</span><span>Responsável</span><span>Prioridade</span><span>Situação</span><span/></div>
      {!subset.length&&<div className="empty"><ListFilter/>Nenhuma tarefa com esses filtros.<button className="ip-inline" onClick={()=>filter(blanks)}>Mostrar todas</button></div>}
      {subset.map(t=><button className="ip-line ip-row" key={t.id} onClick={()=>open(t.id)}>
        <span className="ip-taskname"><b>{String(t.order+1).padStart(2,'0')} · {t.title}</b><small>{t.kind}{t.status!==statuses[4]?' · '+t.approval:''}</small><small>{t.phase}{t.integration?' · '+t.stage:''}</small>
          {(t.blocked||t.pending.length>0)&&<small className={t.blocked?'ip-danger':'ip-wait'}><Hourglass size={13}/>{blockText(t)}</small>}</span>
        <span className="ip-person"><UserRound size={16}/><span>{who(t.executor)}{t.due&&<small>Até {t.due.split('-').reverse().join('/')}</small>}{t.status===statuses[3]&&<small>Valida · {who(t.reviewer)}</small>}</span></span>
        <span className={'ip-priority ip-p'+priorities.indexOf(t.priority)}><i/>{t.priority}</span>
        <State task={t}/><ChevronRight size={16}/>
      </button>)}
    </section>
    {panel&&<Sheet title={panel==='map'?'Mapa das tarefas':'Bloqueios e dependências'} aside={<small>As duas frentes</small>} onClose={()=>setPanel('')}>
      <div className="ip-scroll">
        {panel==='map'?<>
          <p className="ip-callout">Os checks originais cobrem o escopo anterior. Cada nova homologação tem seu próprio aceite. Abra uma tarefa para consultar o histórico.</p>
          <details className="ip-release"><summary>Telas e arquivos alterados</summary>
            <p><b>Visão geral e Implementações.</b> O menu e o atalho inicial abrem o plano compartilhado. As duas frentes, o manual, os cartões e os registros ficam na mesma área.</p>
            <p>Interface</p>
            <ul>{['app/crm.tsx','app/implementation.tsx','app/implementation-guide.tsx','app/implementation-task.tsx','app/implementation.css','app/commercial-tools.tsx'].map(file=><li key={file}><code>{file}</code></li>)}</ul>
            <p>Roteiro, progresso, permissões e histórico</p>
            <ul>{['lib/implementation.mjs','lib/plan-catalog.mjs','lib/plan-store.mjs','lib/team.mjs','app/api/crm/route.ts'].map(file=><li key={file}><code>{file}</code></li>)}</ul>
            <p>Testes do painel</p>
            <ul><li><code>tests/acceptance.mjs</code></li><li><code>tests/implementation.mjs</code></li></ul>
            <p>As regras de venda e os cadastros operacionais permanecem na versão anterior. Alterações operacionais e conexões externas são tarefas do plano.</p>
          </details>
          {[true,false].map(old=>{
            const group=cards.filter(t=>!!t.baseline===old);
            return <section key={String(old)} className="ip-group"><h3>{old?'Roteiro original':'Tarefas adicionadas'} · {group.length}</h3>
              {group.map(t=><button key={t.id} className="ip-related" onClick={()=>open(t.id)}>
                <span><small>{t.id} · {fronts[t.front]}</small><b>{t.title}</b>
                  {t.baseline&&<small>{t.baseline.source} · {t.baseline.checked?'Marcada na origem':'Desmarcada na origem'}</small>}</span>
                <ChevronRight size={17}/></button>)}</section>
          })}
        </>:<>
          {[blocked,waiting].map((group,i)=><section className="ip-group" key={i}><h3>{i?'Aguardando dependências':'Bloqueadas pela liderança'} · {group.length}</h3>
            {!group.length&&<p>Nenhuma tarefa nesta situação.</p>}
            {group.map(t=><button key={t.id} className="ip-related" onClick={()=>open(t.id)}><span>
              <small>{fronts[t.front]}</small><b>{t.title}</b><small>{blockText(t)}</small></span><ChevronRight size={17}/></button>)}</section>)}
        </>}
      </div>
    </Sheet>}
    {selected&&byId[selected]&&<TaskEditor key={selected} task={byId[selected]} cards={cards} members={members} editable={editable}
      onOpen={open} onClose={()=>select('')} refresh={refresh} onSaved={()=>{select('');setSaved('Alterações salvas no plano compartilhado.')}}/>}
  </div>
}
