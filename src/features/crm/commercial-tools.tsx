// @ts-nocheck
'use client';
import {useState} from 'react';
import {CadenceRules} from '@/features/crm/follow';
import {Field,money,fmt} from '@/features/crm/operation';
import {agencies,groups,approaches,offerings,config,expired,total} from '@/domain/operation.mjs';
import {businessDay} from '@/domain/commercial.mjs';
import {progress} from '@/domain/implementation.mjs';
const channelTasks=['human-e2e','direct','forms','sync-calendar','ai-schedule','campaign-engine','mp-check','delivery'];
const channels=[
 ['WhatsApp oficial','Registro humano de mensagens, resposta, permissão, descadastro e transferência.','Confirmar titular, portfólio empresarial, WABA, número, coexistência ou migração, conexão direta ou parceiro, credenciais e webhooks. Testar entrada, entrega, falha, duplicidade, janela de 24 h e modelos.'],
 ['Instagram','Stories e Direct no cadastro com agência e responsável.','Escolher a conexão, autorizar os perfis profissionais e as permissões de mensagens, configurar eventos e testar a associação ao contato.'],
 ['Formulários','Cadastro manual por origem e busca por contato.','Indicar os formulários, fornecedor, campos e permissões. Implementar e validar o recebimento automático.'],
 ['Agenda e lembretes','Horários internos, bloqueio de coincidência, confirmação de passagem, registro manual de lembretes, faltas e cancelamentos.','Escolher provedor, autorizar calendários e canal de aviso. Sincronização, disponibilidade externa e envio ainda pendentes.'],
 ['SDR com IA','Roteiro comercial e histórico para atendimento humano. Sem envio automático.','Avaliar Nina ou modelo por API, autorizar acesso limitado e aprovar o playbook. Implementar rascunhos, revisão humana, pausa e transferência. Definir um único remetente.'],
 ['Campanhas e repescagem','Segmentos, permissão, fila manual, cadências sugeridas e pausa por resposta ou descadastro.','Validar remetente, modelos, orçamento, lote e fila humana. Conectar o canal para envios e métricas de entrega e custo.'],
 ['Cobrança e caixa','Recebíveis, exceções, cartão, mensalidades e confirmação manual pela liderança.','Avaliar Mercado Pago ou outro provedor. Autorizar conta e notificações, conferir créditos e taxas antes da conciliação automática.'],
 ['Pós-venda e NPS','Contrato em PDF, repasse, cronograma e acompanhamento manual de entregas.','Definir condição de início, destino do repasse e ferramenta da pesquisa anônima. Integração e envio pendentes.']
];
const automations=[
 ['Entrada','Novo contato ou mensagem','Telefone ou e-mail, agência, canal e carteira','Localizar contato e atribuir tarefa inicial','Cadastro ativo ou descadastro','SDR','Entradas e tempo de resposta'],
 ['Reunião','Agendamento com resumo','Data, hora, objetivo, participantes e responsável','Transferir o histórico ao closer','Conflito, cancelamento ou falta','SDR e closer','Reuniões realizadas e faltas'],
 ['Retorno','Prazo combinado','Próxima ação, data e permissão','Listar na agenda e sugerir follow-up','Resposta, adiamento, perda ou descadastro','Vendedor','Retornos vencidos'],
 ['Cobrança','Venda ganha e crédito','Serviço, modalidade, valores, taxas e datas','Gerar recebíveis e confirmar crédito','Sem alçada, sem autorização ou crédito repetido','Liderança','Bruto, líquido e saldo'],
 ['Pós-venda','Repasse após fechamento','Contrato, escopo, cronograma e responsável','Registrar repasse e início manual','Cancelamento ou nenhum crédito','Liderança e responsável','Entregas realizadas']
];
const template=`BDR · Prospecção
Registrar origem, contexto, canal permitido e pessoa responsável. “Posso te fazer uma pergunta rápida?”
SDR · WhatsApp e Direct
“O que você gostaria que sua marca ajudasse a vender?” Identificar necessidade, decisor, urgência e prazo. Em Stories, continuar pelo Direct com permissão.
Diagnóstico · SPIN
Como as vendas chegam hoje? O que dificulta a conversão? O que isso custa ao negócio? Que resultado justificaria a mudança?
Passagem
Marcar data e horário com participantes, objetivo e resumo. O closer confirma. Se houver falta, o SDR reagenda.
Closer · Reunião
Apresentar primeiro a assessoria de seis meses. Registrar a solução e a resposta. Após recusa, detalhar briefing e orçamento avulso.
Objeções
Preço · Qual parte do investimento pesa mais? Prazo · Qual data precisa ser respeitada? Comparação · Quais entregas está comparando? Vou pensar · Qual informação falta para decidir?
Follow-up e repescagem
Combinar próximo passo e data. Registrar pausa e motivo. Interromper a sequência na resposta ou descadastro.
Perda
Registrar motivo, possibilidade de retomada e permissão de contato.`;
export function SetupTools({settings,lead,act,submit}){
 const play=JSON.parse(settings.playbook||'{}');
 const {byId}=progress(settings);
 return <>
 <section className="panel supplemental"><div className="panelHead"><div><h2>Conexões e testes</h2><p>Consulte o estado registrado em cada cartão técnico. O acompanhamento do plano não ativa canais externos.</p></div></div>
 <details><summary>Validação interna <small>Dados fictícios</small></summary>
 <p>Cadastro sem duplicidade, permissão por carteira, diagnóstico, passagem ao closer, conflito de agenda, falta e reagendamento conferidos em base de teste.</p>
 <p>Cartão de R$ 3.000 em 3× com um crédito, taxa de R$ 150 e líquido de R$ 2.850. Boleto bloqueado, recusado e aprovado, crédito parcial e tentativa de confirmação repetida testados.</p>
 <p>Registro da versão anterior. Consulte as homologações nos cartões para ver os aceites desta cópia.</p></details>
 {channels.map(([title,available,required],index)=><details key={title}><summary>{title}<small>{byId[channelTasks[index]].stage}</small></summary><p><b>Disponível</b> · {available}</p><p><b>Próximos passos</b> · {required}</p><p>Cartão de referência · {byId[channelTasks[index]].title}</p></details>)}</section>
 <section className="panel supplemental"><h2>Playbook e capacitação</h2>
 <details><summary>Manual de atendimento <small>{play.approved?'Aprovado':'Rascunho para validar'}</small></summary>
 {lead?<form key={play.date||'draft'} onSubmit={e=>act(e,'playbook',{},()=>{})}>
 <div className="pair"><Field label="Versão"><input name="version" required defaultValue={play.version||'1.0'}/></Field><Field label="Responsável"><input name="author" required defaultValue={play.author||'Raquel'}/></Field></div>
 <Field label="Roteiro por função e canal"><textarea className="long" name="content" maxLength={30000} required defaultValue={play.content||template}/></Field>
 <label className="tick"><input type="checkbox" name="approved" defaultChecked={play.approved}/>Aprovado pela liderança</label>{submit('Salvar versão')}</form>:<p className="preserve">{play.approved?play.content:'Aguardando aprovação da liderança.'}</p>}
 {play.by&&<small>Última edição por {play.by} · {fmt(play.date.slice(0,10))}</small>}</details>
 <details><summary>Simulações com Raquel</summary><p>Ensaiar mini site com desconto, assessoria com dois decisores e boleto excepcional. Avaliar escuta, diagnóstico, apresentação, alçada e próximo compromisso.</p><p>A condição “proposta na mesa” de 35% com indicação exige definição de ofertas e vigência. Não há aplicação automática de desconto.</p>
 <Evidence kind="Capacitação" {...{settings,lead,act,submit}}/></details>
 <details><summary>Automações e evidências</summary>{automations.map(([kind,when,fields,action,stop,who,kpi])=><article key={kind}><h3>{kind}</h3><p>Gatilho · {when}</p><p>Dados · {fields}</p><p>Ação · {action}</p><p>Parada · {stop}</p><p>Responsável · {who}</p><p>Indicador · {kpi}</p><p>Histórico na ficha da oportunidade.</p><Evidence {...{kind,settings,lead,act,submit}}/></article>)}</details>
 <details><summary>Implantação para clientes da assessoria</summary><p>Raquel · 1 h de planejamento, 2 h de adaptação e 2 h de implantação, capacitação e repasse. Importação só após validação. Homologar pelo menos 15 cenários e revisar diariamente na primeira semana.</p><p>Assistido · até 2 h mensais por seis meses, incluindo a reunião de 1 h. Continuidade prevista de R$ 997/mês ou Essencial por R$ 497/mês. Licenças, usuários, consumo e suporte pendentes de definição.</p></details>
 </section></>
}
function Evidence({kind,settings,lead,act,submit}){
 const row=JSON.parse(settings['test.'+kind]||'{}');
 return <>{row.by&&<p className="preserve">{row.by} · {fmt(row.date.slice(0,10))} · {row.text}</p>}{lead&&<form onSubmit={e=>act(e,'evidence',{kind},()=>{})}><Field label="Validação e evidência de teste"><textarea name="note" defaultValue={row.text} required/></Field>{submit('Salvar avaliação')}</form>}</>
}
export function Rules({settings,act,submit,done,save,busy}){
 const c=config(settings);
 return <><CadenceRules settings={settings} save={save} busy={busy}/><hr/><h3>Distribuição fora da fila única</h3><form onSubmit={e=>act(e,'operation',{sdr:c.sdr,closing:c.closing},done)}>
 <Field label="Outros canais · prazo sem resposta em minutos"><input type="number" name="minutes" min="1" max="1440" required defaultValue={c.minutes}/></Field>
 {Object.entries({rotate:'Rodízio de entradas fora da fila única',skip:'Pular vendedor com reunião na hora atual',redistribute:'Redistribuir uma vez após o prazo'}).map(([k,label])=><label className="tick" key={k}><input type="checkbox" name={k} defaultChecked={c[k]}/>{label}</label>)}
 <p>Estes controles de rodízio e prazo se aplicam a entradas fora da fila única. Redistribuição verificada a cada atualização com o CRM aberto. As sugestões de retorno respeitam a data combinada e não enviam mensagens.</p>
 {submit('Salvar parâmetros')}</form></>
}
export function Catalog({settings,lead,act,submit}){
 const [item,choose]=useState(offerings[0]),[selected,pick]=useState([]);
 const entry=s=>JSON.parse(settings['catalog.'+s]||(s==='Assessoria'?JSON.stringify({price:6000000,duration:'6 meses',frequency:'R$ 10.000/mês',scope:'Implementação comercial, branding, presença digital e posicionamento'}):'{}'));
 const data=entry(item);
 return <details className="panel supplemental"><summary>Produtos e composição da proposta</summary><p>Selecione serviços com valor definido para recalcular o orçamento.</p>
 {offerings.map(name=>{const v=entry(name);return <label className="tick catalog" key={name}><input type="checkbox" disabled={!v.price} checked={selected.includes(name)} onChange={e=>pick(e.target.checked?[...selected,name]:selected.filter(x=>x!==name))}/><span>{name}<small>{[v.scope,v.manager,v.deliverables,v.frequency,v.duration].filter(Boolean).join(' · ')}</small></span><b>{v.price?money(v.price):'A definir'}</b></label>})}
 <h3>Proposta · {money(total(selected,s=>entry(s).price||0))}</h3>
 {lead&&<details><summary>Configurar serviço</summary><form key={item} onSubmit={e=>act(e,'catalog',{item},()=>{})}>
 <Field label="Serviço"><select value={item} onChange={e=>choose(e.target.value)}>{offerings.map(n=><option key={n}>{n}</option>)}</select></Field>
 {Object.entries({scope:'Escopo',manager:'Responsável',deliverables:'Entregáveis',frequency:'Frequência',duration:'Duração'}).map(([k,label])=><Field label={label} key={k}><input name={k} required={k==='scope'} defaultValue={data[k]}/></Field>)}
 <Field label="Valor individual (R$)"><input name="price" type="number" min="0" step=".01" required defaultValue={data.price/100||''}/></Field>{submit('Salvar produto')}</form></details>}</details>
}
export function Analytics({deals,month,settings,ownername,rows}){
 const entries=deals.filter(x=>x.created.startsWith(month)),responses=entries.filter(x=>x.responseAt),meet=deals.flatMap(d=>[...(d.meetings||[]),d.meeting].filter(m=>m?.at.startsWith(month)).map(m=>({m,d})));
 const pilot=deals.filter(x=>x.consent==='Autorizado'&&x.group&&x.approach);
 const distinct=pilot.filter((d,i)=>pilot.findIndex(x=>x.contactKey===d.contactKey)===i);
 const pending=deals.filter(x=>expired(x,config(settings)));
 return <><section className="panel supplemental"><div className="panelHead"><div><h2>Desempenho comercial</h2><p>Entradas do mês e reuniões pela data da agenda</p></div></div>
 {Object.entries({owner:'Vendedor',agency:'Agência',source:'Canal',stage:'Etapa'}).map(([k,title])=><details key={k}><summary>{title}<small>{entries.length} {entries.length===1?'lead':'leads'}</small></summary>
 {Array.from(new Set(entries.map(x=>x[k]))).map(v=>{const ds=entries.filter(x=>x[k]===v);return <article key={v}><h3>{k==='owner'?ownername(v):v} · {ds.length}</h3>{rows(ds,'')}</article>})}{!entries.length&&<p>Sem entradas no mês.</p>}</details>)}
 <details><summary>Primeiro contato <small>{responses.length?Math.round(total(responses,x=>Date.parse(x.responseAt)-Date.parse(x.history[0].stamp))/responses.length/60000)+' min em média':'Sem medição'}</small></summary>{rows(responses,'Nenhum contato realizado no período.')}</details>
 {['Agendada','Realizada','Falta','Cancelada','Reagendada'].map(s=>{const items=meet.filter(x=>x.m.status===s);return <details key={s}><summary>Reuniões · {s}<small>{items.length}</small></summary>{rows([...new Set(items.map(x=>x.d))],'Nenhuma reunião nesta situação.')}</details>})}
 <details><summary>Sem resposta no prazo de teste <small>{pending.length}</small></summary>{rows(pending,'Nenhum alerta.')}</details>
 </section>
 <details className="panel supplemental"><summary>Piloto de reativação <small>{distinct.length} de 40 contatos</small></summary>
 <p>Selecionar manualmente 40 de cerca de 200 contatos, começando pelos mais recentes. A meta é testar 10 por mensagem. Em Stories, convidar para cinco diagnósticos gratuitos e seguir pelo Direct.</p>
 {[...approaches,...groups].map(k=>{const ds=distinct.filter(x=>x.group===k||x.approach===k);return <details key={k}><summary>{k}<small>{ds.length}</small></summary><p>Respostas · {ds.filter(x=>x.reply).length} | Qualificados · {ds.filter(x=>x.diagnosis).length} | Agendados · {ds.filter(x=>x.meeting).length} | Compareceram · {ds.filter(x=>[...x.meetings,x.meeting].some(m=>m?.status==='Realizada')).length} | Vendas · {ds.filter(x=>x.sold).length} | Objeções · {ds.filter(x=>x.objection).length}</p>{rows(ds,'Nenhum contato neste grupo.')}</details>})}</details></>
}
