// @ts-nocheck
'use client';
import {useState} from 'react';
import {central,meetings,penalties,initialScript} from '@/domain/reviews.mjs';
import './reviews.css';
const score=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
const text=(title,name,value='',max=3000,required=true)=><label className="field"><span>{title}</span><textarea name={name} required={required} maxLength={max} defaultValue={value}/></label>;
function Weights({month,period,info,save,submit}){
 const w=info.weights[month];
 const [quality,set]=useState(w?.quality??'');
 const [ok,saved]=useState(false);
 return <form onSubmit={e=>{e.preventDefault();save({action:'meetingWeights',month,version:w?.version||0,quality:+quality,conversion:100-quality},()=>saved(true))}}>
 <h3>Pesos do ranking · {period}</h3>
 <div className="pair"><label className="field">Avaliação (%)<input type="number" min="0" max="100" required value={quality} onChange={e=>{set(e.target.value);saved(false)}}/></label>
 <label className="field">Conversão (%)<input readOnly value={quality===''?'':100-quality}/></label></div>
 <p>A conversão completa os 100%. As alterações recalculam apenas este mês.</p>
 {submit('Salvar pesos do mês')}{ok&&<p role="status">Pesos salvos.</p>}</form>
}
function Script({info,save,submit}){
 const base=info.script||initialScript();
 const [items,set]=useState(base.items);
 const edit=(i,v)=>set(items.map((item,j)=>i===j?{...item,...v}:item));
 return <details><summary>Roteiro experimental · {base.version?'Versão '+base.version:'Modelo inicial'}</summary>
 <p>Defina as etapas obrigatórias. Nas flexíveis, considere abordagens equivalentes. Cada critério tem o mesmo peso. Salvar o rascunho não ativa a IA.</p>
 <form onSubmit={e=>{e.preventDefault();save({action:'meetingScript',version:base.version,items})}}>
 {items.map((item,i)=><div className="rv-step" key={i}>
 <label className="field">Etapa {i+1}<input required maxLength={160} value={item.label} onChange={e=>edit(i,{label:e.target.value})}/></label>
 <div className="tools"><label><input type="checkbox" checked={item.mandatory} onChange={e=>edit(i,{mandatory:e.target.checked})}/> Obrigatória</label>
 {item.mandatory&&<select aria-label={'Consequência da etapa '+(i+1)} value={item.penalty} onChange={e=>edit(i,{penalty:e.target.value})}>{Object.entries(penalties).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>}
 {items.length>1&&<button className="link" type="button" onClick={()=>set(items.filter((_,j)=>i!==j))}>Remover</button>}</div></div>)}
 <div className="tools">{items.length<30&&<button type="button" onClick={()=>set([...items,{label:'',mandatory:false,penalty:'zero'}])}>Adicionar etapa</button>}{submit('Salvar rascunho')}</div></form></details>
}
export function ReviewRules(props){
 const {info,month,period}=props;
 return <section className="panel supplemental rv"><h2>Reuniões e ranking</h2>
 <p>Simulação interna · Google Agenda, Meet e IA desconectados. O script comercial aguarda aprovação.</p>
 <Weights {...props} key={month+'-'+info.weights[month]?.version}/>
 <Script {...props} key={info.script?.version}/></section>
}
function Materials({item,info,submit,save}){
 const old=info.materials[item.key];
 return <details><summary>{old?'Editar materiais':'Vincular materiais de teste'}</summary>
 <p>Visível para toda a equipe comercial. Use apenas arquivos de teste. As permissões do Drive permanecem inalteradas.</p>
 <form onSubmit={e=>{e.preventDefault();save({action:'meetingMaterial',key:item.key,id:item.d.id,version:old?.version||0,...Object.fromEntries(new FormData(e.currentTarget))})}}>
 <label className="field">Gravação no Google Drive<input type="url" name="video" defaultValue={old?.video} placeholder="https://drive.google.com/…"/></label>
 <label className="field">Transcrição no Drive ou Documentos<input type="url" name="transcript" defaultValue={old?.transcript} placeholder="https://docs.google.com/…"/></label>
 {text('Resumo compartilhado','summary',old?.summary,4000,false)}{submit('Salvar materiais')}</form></details>
}
function Trial({item,info,submit,save}){
 const script=info.script;
 const [missed,set]=useState({});
 if(!script)return <p>Salve o roteiro experimental em Regras de atendimento para simular uma avaliação.</p>;
 return <details><summary>Simular avaliação manual · Roteiro {script.version}</summary>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);
 save({action:'meetingSimulation',key:item.key,id:item.d.id,version:0,scriptVersion:script.version,
 scores:script.items.map((_,i)=>({score:f.get('score'+i)===''?null:Number(f.get('score'+i)),missed:!!missed[i],evidence:f.get('evidence'+i)})),feedback:f.get('feedback')})}}>
 {script.items.map((it,i)=><div className="rv-step" key={i}>
 <strong>{it.label}</strong><p>{it.mandatory?'Obrigatória · '+penalties[it.penalty]:'Flexível · avaliar o objetivo'}</p>
 {it.mandatory&&<label><input type="checkbox" checked={!!missed[i]} onChange={e=>set({...missed,[i]:e.target.checked})}/> Etapa ignorada · zero</label>}
 {!missed[i]&&<label className="field">Nota de 0 a 10<input required name={'score'+i} type="number" min="0" max="10" step="0.1"/></label>}
 {text('Trecho da transcrição ou justificativa','evidence'+i,'',800)}</div>)}
 {text('Acertos e pontos de melhoria','feedback')}{submit('Registrar avaliação de teste')}</form></details>
}
function Session({item,...props}){
 const {info,ownername,open,lead}=props;
 const {m,d,key}=item,material=info.materials[key],review=info.reviews[key];
 return <details><summary>{m.at.slice(0,10).split('-').reverse().join('/')} · {m.at.slice(11)} · {d.name}
 <small>{ownername(m.closer)} · {m.status}{lead&&review?.alert?' · Alerta de roteiro':''}</small></summary>
 <p>{d.soldAgency||d.agency} · {m.objective}</p>
 <button className="link" onClick={()=>open(d)}>Abrir ficha</button>
 {m.status==='Agendada'&&<p>Organização prevista por {central}. Acesso do vendedor por {m.closer}. Link exclusivo do Meet, gravação e transcrição em português aguardam integração.</p>}
 {m.status==='Realizada'&&<>
 <h3>Materiais da equipe</h3>
 {material?<><div className="tools">{[['video','Gravação'],['transcript','Transcrição']].map(([k,t])=>material[k]&&<a key={k} className="link" target="_blank" rel="noopener noreferrer" href={material[k]}>{t}</a>)}</div><p className="preserve">{material.summary}</p></>:<p>Sem materiais vinculados.</p>}
 {lead&&<Materials {...props} item={item} key={material?.version}/>}
 {review?<article><h3>Avaliação privada de teste · {score(review.grade)}/10</h3>
 <p>Roteiro {review.scriptVersion} · {ownername(review.seller)}</p>
 {review.items.map(i=><div className="rv-step" key={i.label}><b>{i.label} · {score(i.score)}/10</b>
 {i.missed&&<p>Etapa obrigatória ignorada · {penalties[i.penalty]}</p>}<p className="preserve">{i.evidence}</p></div>)}
 <p className="preserve">{review.feedback}</p></article>:lead&&<Trial {...props} item={item} key={info.script?.version}/>}
 </>}</details>
}
export function MeetingsPanel(props){
 const {info,deals,month,ownername,period,lead}=props;
 const [filter,set]=useState('');
 const items=meetings(deals).filter(x=>x.m.at.startsWith(month)&&(!filter||x.m.status===filter)).sort((a,b)=>a.m.at.localeCompare(b.m.at));
 const w=info.weights[month],ranking=info.ranking[month]||[];
 return <><section className="panel supplemental rv">
 <h2>Ranking mensal · {period}</h2><p>Simulação interna · Avaliação automática desativada.</p>
 {w?<p>Avaliações {w.quality}% · Conversão {w.conversion}%</p>:<p>Pesos do mês ainda não definidos pela liderança.</p>}
 {ranking.map(row=><div className="rv-row" key={row.email}><b>{row.position}º</b> {ownername(row.email)}</div>)}
 {w&&!ranking.length&&<p>Dados insuficientes para classificar neste mês.</p>}
 <details><summary>Como funciona a classificação</summary>
 <p>A média das reuniões avaliadas no mês é combinada com a conversão em escala de 0 a 10. A conversão considera vendas ganhas entre as ganhas e perdidas no mês de encerramento.</p>
 <p>É preciso ter avaliação e, quando a conversão tiver peso, ao menos uma negociação encerrada. Empates compartilham a posição. A equipe vê apenas nome e posição.</p></details>
 </section><section className="panel supplemental rv"><div className="panelHead"><h2>Reuniões · {items.length}</h2>
 <select aria-label="Situação da reunião" value={filter} onChange={e=>set(e.target.value)}><option value="">Todas</option>{['Agendada','Realizada','Falta','Reagendada','Cancelada'].map(v=><option key={v}>{v}</option>)}</select></div>
 <p>Agenda interna · Sem sincronização com o Google. Nenhum convite ou aviso externo será enviado.</p>
 {items.map(item=><Session key={item.key} item={item} {...props}/>)}
 {!items.length&&<p>Nenhuma reunião neste período.</p>}</section></>
}
