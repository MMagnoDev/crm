// @ts-nocheck
import {Demo} from '@/features/inbox/demo';
import {ContactOptions} from '@/features/crm/follow';
import {RepeatNotice} from '@/features/crm/repeat-notice';
import {useState,useRef} from 'react';
import {age,firstLimit,rules} from '@/domain/turns.mjs';
import {channels,sources,inboxView,lastMessage,groups,category} from '@/domain/inbox.mjs';
import {contactKey,agencies} from '@/domain/operation.mjs';
export function Inbox({deals,open,save,busy,user,lead,ownername,settings}){
 const [agency,setAgency]=useState(agencies[0]);
 const [key,select]=useState(''),[search,find]=useState(''),[phone,setPhone]=useState('');
 const request=useRef('');
 const [group,setGroup]=useState('Ativas');
 const [channel,setChannel]=useState('Todas');
 const {counts,list,results,source}=inboxView(deals,channel,search,group);
 function switchChannel(next){
  if(next===channel||busy)return;
  if(key==='new'&&phone&&!window.confirm('Descartar esta nova conversa e trocar de aba?'))return;
  if(!inboxView(deals,next,search,group).list.some(x=>x.id===key))select('');
  setChannel(next);
 }
 const d=list.find(x=>x.id===key);
 const same=deals.find(x=>['Aberta','Repescagem'].includes(x.status)&&x.contactKey===contactKey(phone));
 function start(){setGroup('Ativas');request.current=crypto.randomUUID();select('new');setPhone('');setAgency(agencies[0])}
 function submit(e){
  e.preventDefault();
  const form=e.currentTarget,vals=Object.fromEntries(new FormData(form));
  if(d)save({...vals,action:'interaction',id:d.id,revision:d.revision},()=>form.reset());
  else if(!same)save({...vals,action:'create',requestId:request.current,conversation:true},j=>{find('');select(j.id)});
 }
 const [demo,setDemo]=useState(false);
 const intro=<div className="dm-wrap"><div className="dm-entry"><div><strong>Simulações de conversas</strong><small>9 casos fictícios · Sem envios ou alterações no CRM</small></div><button type="button" onClick={()=>setDemo(!demo)}>{demo?'Voltar às conversas':'Ver simulações'}</button></div>{demo&&<Demo/>}</div>;
 return <>{intro}<div hidden={demo}><div className="ccChannels" role="group" aria-label="Filtrar conversas por canal">
 {channels.map((name,i)=><button type="button" key={name} disabled={busy} aria-pressed={channel===name} onClick={()=>switchChannel(name)}>
 <span>{name}</span><b>{counts[i]}</b></button>)}</div>
 <div className="arrivalFilters" role="group" aria-label="Etapa de atendimento">{groups.map(g=><button type="button" key={g} aria-pressed={group===g} onClick={()=>{if(key==='new'&&phone&&!window.confirm('Descartar a nova conversa?'))return;select('');setGroup(g)}}>{g} · {inboxView(deals,channel,search,g).results.length}</button>)}</div>
 <div className="ccInbox"><section className="panel">
 <button className="primary" onClick={start}>Nova conversa</button>
 <label className="field"><span>Buscar contato</span><input type="search" value={search} onChange={e=>find(e.target.value)} placeholder="Nome, telefone ou perfil"/></label>
 {results.map(x=><button className="dealCard" aria-pressed={x===d} key={x.id} onClick={()=>select(x.id)}>
 <span className="ccChannelLabel"><b>{x.source}</b>{lastMessage(x)&&<time dateTime={lastMessage(x)}>{new Date(lastMessage(x)).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})}</time>}</span>
 <strong>{x.name}</strong><small>{x.agency} · {ownername(x.owner)}</small><span>{category(x)==='Finalizados'?x.status:x.stage}</span>
 {age(x,Date.now(),rules(settings))>=0&&<small>{Math.floor(age(x,Date.now(),rules(settings)))} de {Math.ceil(firstLimit(x.turn.attempts.at(-1).at,rules(settings)))} min de espera</small>}
 {x.turn?.recurring&&!x.responseAt&&<small>Retorno de cliente</small>}</button>)}
 {!results.length&&<p>{search.trim()?'Nenhum contato encontrado nesta aba.':'Nenhuma conversa ativa neste canal.'}</p>}</section>
 <section className="panel" key={key}>{d?<><div className="panelHead"><div><h2>{d.name}</h2><p>{d.source} · {d.contact}</p><p>{d.agency} · {ownername(d.owner)} · {d.stage}</p></div><button className="secondary" onClick={()=>open(d)}>Abrir ficha</button></div>
 {d.follow&&<button type="button" className="secondary" onClick={()=>open(d)}>{d.action} · {d.due.split('-').reverse().join('/')} · Abrir acompanhamento</button>}
 <div className="ccLog">{d.history.slice().reverse().map((h,i)=><article key={i}><small>{h.who} · {new Date(h.stamp).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</small><p>{h.text}</p></article>)}</div>
 {category(d)==='Finalizados'?<p>Atendimento encerrado.</p>:!d.owner?<p>Aguardando vendedor ativo.</p>:(lead||d.owner===user.email)?<form key={d.revision} onSubmit={submit}><ContactOptions d={d} inbox/><textarea required name="note" aria-label="Mensagem ou nota" maxLength={2000} placeholder="Transcreva a mensagem ou escreva uma nota interna"/><button className="primary" disabled={busy}>Salvar registro</button></form>:<p>Responsável pelo atendimento · {ownername(d.owner)}</p>}</>:key==='new'?<form onSubmit={submit}>
 <h2>Nova conversa</h2>
 <label className="field"><span>Telefone com DDD ou perfil</span><input required value={phone} name="contact" onChange={e=>setPhone(e.target.value)}/></label>
 <label className="field"><span>Agência</span><select name="agency" value={agency} onChange={e=>setAgency(e.target.value)}>{agencies.map(x=><option key={x}>{x}</option>)}</select></label>
 {same?<><RepeatNotice deal={same} agency={agency} settings={settings} save={save} busy={busy}/><p>Já existe uma oportunidade para {same.name}.</p><button type="button" className="secondary" onClick={()=>list.includes(same)?select(same.id):open(same)}>Abrir atendimento existente</button></>:<>
 <div className="pair"><label className="field"><span>Nome</span><input required name="name"/></label><label className="field"><span>Interesse</span><input required name="product" defaultValue="A identificar"/></label></div>
 <div><label className="field"><span>Canal</span><select name="source">{(source?[source]:sources).map(s=><option key={s}>{s}</option>)}</select></label></div>
 <label className="field"><span>Primeira mensagem do cliente</span><textarea required name="note" maxLength={2000}/></label>
 <label className="field"><span>Entrada em pré-vendas</span><select name="initial"><option value="new">Lead novo · aguardando resposta</option><option value="started">Em atendimento · equipe já respondeu</option></select></label>
 <button disabled={busy} className="primary">Registrar conversa e criar lead</button></>}</form>:<><h2>Histórico de atendimento</h2><p>Escolha um contato ou registre uma nova conversa para criar o lead no pré-vendas. Os registros são manuais e não enviam mensagens.</p></>}</section></div></div></>
}
export function WhatsApp({lead}){
 const [status,set]=useState(''),[busy,B]=useState(false);
 async function verify(){
 B(true);
 try{const r=await fetch('/api/crm?whatsapp=1',{cache:'no-store'}),v=await r.json();set(v.message||v.error||'Acesso indisponível.')}catch{set('Não foi possível consultar a conexão. Tente novamente.')}finally{B(false)}
 }
 return <section className="panel ccConnect"><h2>Conectar WhatsApp Business</h2>
 <p>Valide o acesso ao número comercial na plataforma da Meta. A sincronização de mensagens depende da configuração de um webhook.</p>
 {lead?<><p>Nas configurações privadas do servidor, cadastre o identificador do número em <b>WA_PHONE_ID</b> e o token de acesso em <b>WA_TOKEN</b>. Mantenha o token fora das conversas.</p>
 <button className="primary" disabled={busy} onClick={verify}>{busy?'Verificando…':'Verificar conexão'}</button><p role="status">{status}</p></>:<p>A liderança gerencia a conexão.</p>}
 <a className="secondary" target="_blank" rel="noreferrer" href="https://web.whatsapp.com/">Abrir WhatsApp Web ↗</a></section>
}
