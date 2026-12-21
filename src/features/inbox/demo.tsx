import {useState} from 'react';
import {threads} from './demo-data';
import './demo.css';
export function Demo({initial=0,clientOnly=false}){
 const [index,pick]=useState(initial),[client,toggle]=useState(clientOnly);
 const [filter,group]=useState('Todas');
 const [,title,name,brand,channel,owner,log]=threads[index];
 const available=threads.filter(t=>filter==='Todas'||filter===t[0]);
 return <section className="dm">
 <div className="dm-tabs">{['Todas','Comercial','Follow-up','Situações especiais'].map(f=><button key={f} type="button" aria-pressed={filter===f} onClick={()=>{group(f);pick(f==='Todas'?0:threads.findIndex(t=>t[0]===f))}}>{f}</button>)}</div>
 <div className="dm-grid">
 <nav aria-label="Conversas fictícias">{available.map(t=><button type="button" key={t[1]} aria-pressed={threads[index]===t} onClick={()=>pick(threads.indexOf(t))}><strong>{t[1]}</strong><small>{t[2]} · {t[3]}</small></button>)}</nav>
 <div className="dm-chat">
 <select aria-label="Escolher simulação" value={index} onChange={e=>pick(+e.target.value)}>{available.map(t=><option key={t[1]} value={threads.indexOf(t)}>{t[1]}</option>)}</select>
 <div className="dm-head"><div><strong>{name}</strong><small>{brand} · {channel} · {owner}</small></div>
 <div className="dm-tabs">{['Equipe','Cliente'].map((v,i)=><button key={v} type="button" aria-pressed={client===!!i} onClick={()=>toggle(!!i)}>{v}</button>)}</div></div>
 <div className="dm-stream" key={index+'-'+client} tabIndex={0} role="region" aria-label={title}>
 {log.split('\n').map((line,i)=>{
 const m=line.match(/^(\d\d:\d\d) (\S+) (.+)$/);
 if(!m)return <strong className="dm-day" key={i}>{line}</strong>;
 const [,at,from,body]=m;
 if(from==='CRM')return client?null:<div className="dm-note" key={i}><b>Interno · {at}</b> {body}</div>;
 return <div key={i} className={'dm-bubble '+((from==='Cliente')===client?'dm-out':'')}><b>{from==='Cliente'?name:from}</b>{body}<small>{at}</small></div>
 })}</div>
 </div></div></section>
}
