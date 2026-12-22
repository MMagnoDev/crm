// @ts-nocheck
'use client';
import {useState} from 'react';
import {agencies} from '@/domain/operation.mjs';
import {brands} from '@/domain/capture.mjs';
export function Answers({entry}){
 return <section className="inset"><h3>Respostas do formulário</h3>
 <p>{entry.agency} · {new Date(entry.at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</p>
 <p>{entry.name} · {entry.contact}{entry.company&&' · '+entry.company}</p>
 <p><b>{entry.product}</b>{entry.campaign&&' · Campanha '+entry.campaign}</p>
 {entry.revenueBand&&<dl>{[['Instagram',entry.instagram],['Segmento',entry.segment],['Tempo de mercado',entry.age],['Faturamento bruto médio mensal',entry.revenueBand],['Objetivo',entry.objective]].filter(([,v])=>v).map(([k,v])=><div key={k}><dt>{k}</dt><dd className="preserve">{v}</dd></div>)}</dl>}
 {!entry.revenueBand&&entry.message&&<p className="preserve">{entry.message}</p>}</section>
}
export function Forms({deals,rows}){
 const [campaign,set]=useState(''),[brand,filter]=useState(''),[status,show]=useState('');
 const entries=deals.filter(d=>d.capture&&(!brand||d.capture.agency===brand));
 return <><section className="panel supplemental"><h2>Links de captação</h2>
 <p>Captação pública protegida · Rate limit por IP/telefone, anti-bot (honeypot + tempo mínimo) e validação estrita no servidor. Cada novo pedido entra na fila compartilhada.</p>
 <label className="field"><span>Campanha opcional para os links</span><input maxLength={120} placeholder="Nome da campanha" value={campaign} onChange={e=>{set(e.target.value);show('')}}/></label>
 {agencies.map((agency,i)=>{
 const path='/captacao?agencia='+brands[i]+(campaign.trim()?'&utm_campaign='+encodeURIComponent(campaign.trim()):'');
 return <article key={agency}><div className="panelHead"><h3>{agency}</h3><div className="tools">
 <a href={path} target="_blank" rel="noopener" className="link">Abrir formulário</a>
 <button className="primary" onClick={async()=>{const url=location.origin+path;try{await navigator.clipboard.writeText(url);show('Link copiado · '+agency)}catch{show(url)}}}>Copiar link</button></div></div></article>})}
 <p role="status">{status}</p></section>
 <section className="panel"><div className="panelHead"><h2>Pedidos recebidos · {entries.length}</h2><select aria-label="Agência de entrada" value={brand} onChange={e=>filter(e.target.value)}><option value="">Todas as agências</option>{agencies.map(a=><option key={a}>{a}</option>)}</select></div>
 {rows(entries,'Nenhum pedido recebido por formulário.')}</section></>
}
