import {useState} from 'react';
import {LockKeyhole,ShieldCheck} from 'lucide-react';
import {TurnRules} from './turns';
import {Rules} from './commercial-tools';
const switches=[
 ['alerts','Alertar sobre contato nas duas agências','Mostra um aviso no cadastro e em Conversas ao identificar um atendimento ativo na outra agência.'],
 ['metrics','Contar contatos repetidos','A equipe confirma o contato na outra agência. Cada telefone ou e-mail conta uma única vez. Consultas não entram na contagem.']
];
export function ServiceRules(props:any){
 const {settings,save,busy,lead,total}=props;
 const current=settings.serviceRules||'{"alerts":false,"metrics":true,"version":0}';
 const [draft,set]=useState<any>(null);
 const [message,notify]=useState('');
 if(!lead)return null;
 const values=draft||JSON.parse(current);
 const stale=draft&&values.version!==JSON.parse(current).version;
 return <div className="serviceRules"><TurnRules {...props}/>
 <section className="panel"><div className="ruleHeading"><ShieldCheck size={22}/><h2>Proteção contra duplicidade</h2></div>
 <p>Um telefone ou e-mail pode ter apenas uma oportunidade aberta ou em repescagem em todo o CRM.</p>
 {['Bloquear duplicidade na mesma agência','Bloquear duplicidade entre Clean e Minimum','Permitir vendedores diferentes em atendimentos simultâneos do mesmo contato'].map((t,i)=>
 <div className="ruleLine" key={t}><strong>{t}</strong><span className="ruleFixed"><LockKeyhole size={14}/>{i===2?'Desativado':'Ativado'}</span></div>)}
 <p>Essas regras são fixas. Se o cliente procurar a outra agência, abra a ficha existente. Após o encerramento, uma nova oportunidade pode ser criada.</p></section>
 <section className="panel"><h2>Contatos nas duas agências</h2>
 {switches.map(([k,title,detail])=><button type="button" className="ruleLine" role="switch" aria-checked={values[k]} disabled={busy||!!stale} key={k}
 onClick={()=>{set({...values,[k]:!values[k]});notify('')}}><span><strong>{title}</strong><small>{detail}</small></span><span className="ruleValue">{values[k]?'Ativado':'Desativado'}<i/></span></button>)}
 <p><b>{total??0}</b> contatos únicos confirmados desde o início da contagem. Desativar a contagem preserva os registros anteriores.</p>
 {stale&&<p role="alert">Outra liderança alterou as regras. Descarte o rascunho para consultar os valores atuais.</p>}
 <div className="ruleActions"><button className="primary" disabled={!draft||busy||!!stale} onClick={()=>save({action:'serviceRules',...values},()=>{set(null);notify('Regras salvas.')})}>Salvar regras</button>
 {draft&&<button className="secondary" disabled={busy} onClick={()=>set(null)}>Descartar</button>}<span role="status">{message}</span></div></section>
 <section className="panel"><h2>Retornos e demais canais</h2><Rules key={settings.operation} {...props} done={()=>notify('Parâmetros salvos.')}/></section>
 </div>
}
