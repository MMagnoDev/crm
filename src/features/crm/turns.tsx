// @ts-nocheck
import {useState,useEffect} from 'react';
import {ArrowUp,ArrowDown,Clock3} from 'lucide-react';
import {age,firstLimit,minute,rules,rotation,roster,states,duration,presence} from '@/domain/turns.mjs';
import {canStart} from '@/domain/operation.mjs';
const labels={idle:'Marcar ausência após 20 minutos sem movimento',skipMeeting:'Pular quem está em reunião agendada',alert:'Avisar aos 15 minutos do primeiro contato',redistribute:'Redistribuir após 20 minutos sem resposta, com tolerância até 10h na abertura de segunda',temporary:'Permitir cobertura de recorrentes durante a ausência',compensate:'Priorizar quem recebeu menos leads ao voltar',business:'Contar prazos de segunda a sexta-feira, das 9h às 19h'};
export function TurnBar({user,members,deals,settings,save,busy,open,lead}){
 const now=Date.now(),r=rules(settings),seller=canStart(user);
 const status=roster(members,deals,settings,now).find(x=>x.email===user.email)?.status;
 const enabled=seller&&presence(settings,user.email).status==='Ativo';
 useEffect(()=>{
  if(!enabled)return;
  let last=0;
  const movement=()=>{
   if(document.hidden||Date.now()-last<10000)return;
   last=Date.now();
   fetch('/api/crm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'movement'})}).catch(()=>{last=0});
  };
  const events=['pointerdown','pointermove','keydown','scroll','touchstart'];
  events.forEach(e=>window.addEventListener(e,movement,{passive:true}));
  return()=>events.forEach(e=>window.removeEventListener(e,movement));
 },[enabled,user.email]);
 const warnings=deals.filter(d=>r.alert&&(lead||d.owner===user.email)&&age(d,now,r)>=15);
 return <>{seller&&<div className="turnBar"><label>Minha disponibilidade <select disabled={busy} value={status||'Offline'} onChange={e=>save({action:'presence',status:e.target.value})}>{states.map(s=><option key={s}>{s}</option>)}</select></label><small>{status==='Ativo'?'Disponível para a fila':'Sem novas distribuições'}</small></div>}
 {warnings.length>0&&<div role="alert" className="turnWarn"><strong>Primeiro contato pendente</strong>{warnings.map(d=><button key={d.id} onClick={()=>open(d)}>{d.name} · {Math.floor(age(d,now,r))} de {Math.ceil(firstLimit(d.turn.attempts.at(-1).at,r))} min · {d.agency}</button>)}</div>}</>
}
export function TurnRules({members,deals,settings,busy,save}){
 const q=rotation(members,deals,settings,Date.now()),[draft,set]=useState(null),[msg,notify]=useState('');
 const config=draft||{...q.r,order:q.list.map(m=>m.email)};
 const stale=config.version!==q.r.version||config.order.length!==q.list.length||q.list.some(m=>!config.order.includes(m.email));
 function edit(values){set({...config,...values});notify('')}
 function move(i,n){const order=config.order.slice();order.splice(i+n,0,...order.splice(i,1));edit({order})}
 return <section className="panel"><div className="ruleHeading"><Clock3/><h2>Fila única de atendimento</h2></div>
 <p>Clean e Minimum · WhatsApp, Instagram Direct e formulários · Horário de Brasília</p>
 <p>Somente vendedores ativos entram na sequência. A vez continua no próximo dia. Sem vendedor disponível, o lead aguarda na fila.</p>
 {config.order.map((email,i)=>{
  const m=q.list.find(x=>x.email===email);if(!m)return null;
  return <div className="turnMember" key={email}><b>{i+1}. {m.name}{q.next()===email&&!draft?' · Próximo':''}</b>
   <select aria-label={'Disponibilidade de '+m.name} value={m.status} disabled={busy} onChange={e=>save({action:'presence',email,status:e.target.value})}>{states.map(s=><option key={s}>{s}</option>)}</select>
   <button aria-label={'Subir '+m.name} disabled={busy||!i} onClick={()=>move(i,-1)}><ArrowUp size={17}/></button>
   <button aria-label={'Descer '+m.name} disabled={busy||i===config.order.length-1} onClick={()=>move(i,1)}><ArrowDown size={17}/></button></div>
 })}
 {!q.list.length&&<p>Sem vendedores cadastrados. A fila usa os perfis Vendas, SDR e BDR da área Liderança.</p>}
 <p>O status é salvo ao selecionar. As setas alteram a ordem após salvar. Reuniões agendadas reservam uma hora a partir do início. O status manual “Em reunião” permanece até ser alterado.</p>
 {Object.entries(labels).map(([k,label])=><button className="ruleLine" role="switch" aria-checked={config[k]} key={k} onClick={()=>edit({[k]:!config[k]})} disabled={busy}><strong>{label}</strong><span className="ruleValue">{config[k]?'Ativado':'Desativado'}<i/></span></button>)}
 <p>Na segunda, das 9h às 10h, a fila do fim de semana tem até 10h para o primeiro atendimento. Novos leads têm pelo menos 20 minutos. A partir das 10h, vale o prazo normal de 20 minutos. Com o expediente desativado, o prazo é de 20 minutos corridos.</p><p>Alertas internos e redistribuição são verificados com o CRM aberto e na retomada. Após a primeira resposta, o tempo de espera entra nas métricas sem retirar o atendimento do vendedor.</p>
 {stale&&<p role="alert">A fila mudou. Descarte o rascunho e confira a ordem atual.</p>}
 <div className="ruleActions"><button className="primary" disabled={busy||!draft||stale} onClick={()=>save({...config,action:'turnRules'},()=>{set(null);notify('Fila salva.')})}>Salvar fila</button>{draft&&<button className="secondary" onClick={()=>set(null)}>Descartar</button>}<span role="status">{msg}</span></div></section>
}
const fmt=n=>n==null?'—':Math.floor(n/minute)+' min '+Math.floor(n%minute/1000)+' s';
const avg=values=>values.length?fmt(values.reduce((n,x)=>n+x,0)/values.length):'—';
export function TurnMetrics({members,deals,settings,preference}){
 const r=rules(settings),now=Date.now();
 const attempts=deals.flatMap(d=>d.turn?.attempts||[]),replies=deals.flatMap(d=>d.turn?.replies||[]);
 return <section className="panel turnStats"><h2>Atendimento por vendedor</h2><p>Acumulado da fila · O primeiro contato usa o prazo de atendimento. O tempo em reunião considera o status manual. As demais respostas contam o tempo ativo desde a primeira mensagem pendente.</p>
 <div className="turnTable"><table><thead><tr>{['Vendedor','Distribuições','1ª resposta','Respostas seguintes','Acima de 20 min','Alertas','Vezes perdidas','Ativo','Em reunião'].map(t=><th key={t}>{t}</th>)}</tr></thead>
 <tbody>{members.filter(m=>canStart(m)||attempts.some(x=>x.email===m.email)).map(m=>{
  const a=attempts.filter(x=>x.email===m.email),times=replies.filter(x=>x.email===m.email).map(x=>x.ms),p=presence(settings,m.email);
  return <tr key={m.email}><th>{m.name}</th><td>{a.length}</td><td>{avg(a.filter(x=>x.first!=null).map(x=>x.first))}</td><td>{avg(times)}</td><td>{times.filter(t=>t>20*minute).length}</td><td>{a.filter(x=>x.warned).length}</td><td>{a.filter(x=>x.lost).length}</td><td>{fmt(duration(p,'Ativo',0,now,r))}</td><td>{fmt(duration(p,'Em reunião',0,now,r))}</td></tr>
 })}</tbody></table></div>
 {preference&&<><h2>Preferência entre agências</h2><p>Contatos únicos identificados nas duas marcas pelo mesmo telefone, e-mail ou perfil. A empresa contratada vem da venda ganha.</p>
 <div className="prefCards"><article><strong>{preference.total}</strong>Procuraram ambas<small>{preference.none} sem contratação · {preference.both} contrataram ambas</small></article>
 {preference.agencies.map(a=><article key={a.name}><strong>{a.won}</strong>Contrataram {a.name}<small>{a.first} procuraram primeiro · {preference.total?(100*a.won/preference.total).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%':'—'} de conversão</small></article>)}</div>
 <p>Conversão sobre os clientes que procuraram ambas. Quem contratou as duas entra nos dois índices.</p></>}</section>
}
