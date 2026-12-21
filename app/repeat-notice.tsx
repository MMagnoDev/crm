import {useState} from 'react';
export function RepeatNotice({deal,agency,settings,save,busy}:any){
 const [saved,confirm]=useState('');
 const {alerts,metrics}=JSON.parse(settings.serviceRules||'{"metrics":true}');
 if(!deal||deal.agency===agency||(!alerts&&!metrics))return null;
 return <div className="repeatNotice">
  {alerts&&<p role="alert"><strong>Contato nas duas agências</strong><br/>Já existe um atendimento em {deal.agency}. A ficha e o responsável serão mantidos.</p>}
  {metrics&&(saved===deal.contactKey?<p role="status">Contato incluído na contagem única.</p>:<button type="button" className="secondary" disabled={busy}
    onClick={()=>save({action:'registerRepeat',agency,id:deal.id,contactKey:deal.contactKey},()=>confirm(deal.contactKey))}>Confirmar contato também em {agency}</button>)}
 </div>
}
