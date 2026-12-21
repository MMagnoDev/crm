'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {BookOpen, X} from 'lucide-react';

export function Sheet({title,aside,children,onClose,footer,wide=false}:{
  title:string;aside?:ReactNode;children:ReactNode;onClose:()=>void;footer?:ReactNode;wide?:boolean
}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    el.showModal();
    return ()=>{el.close();document.body.style.overflow=overflow};
  },[]);
  return <dialog ref={ref} className={'ip ip-sheet'+(wide?' ip-wide':'')} aria-label={title}
    onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===ref.current)onClose()}}>
    <div className="ip-frame">
      <div className="ip-head"><div>{aside}<h2>{title}</h2></div>
        <button type="button" className="ip-x" onClick={onClose} aria-label="Fechar janela"><X size={21}/></button></div>
      {children}
      {footer&&<div className="ip-foot">{footer}</div>}
    </div>
  </dialog>
}

export function Guide({compact=false}:{compact?:boolean}){
  const [open,setOpen]=useState(false);
  return <><button type="button" className={compact?'ip-inline':'primary ip-guide'} onClick={()=>setOpen(true)}>
    <BookOpen size={18}/>{compact?'Manual':'Como conduzir a implementação'}</button>
    {open&&<Sheet title="Como conduzir a implementação" aside={<small>Manual da liderança</small>} onClose={()=>setOpen(false)}>
      <div className="ip-scroll ip-guidebody">
        <h3>Como dividir o trabalho</h3>
        <ol>
          <li><b>Escolha a frente.</b> Em <b>Comercial e CRM</b>, aprovem regras, roteiros e treinamentos. Em <b>Implementação do CRM</b>, acompanhem alterações e testes no site. Abra os cartões relacionados para conferir a outra parte da entrega.</li>
          <li><b>Confira a autorização individual.</b> Em Gestão, a liderança registra a decisão e salva. Somente tarefas autorizadas e com dependências concluídas podem avançar. Leia o objetivo e o teste de aceite. Em Gestão, combinem quem executa, quem valida, o prazo e a próxima ação. Rafael responde pela política comercial e Raquel coordena a operação. Usem o filtro de responsável para dividir a fila.</li>
          <li><b>Registre o bloqueio.</b> Se faltar acesso, fornecedor ou decisão, marque Bloqueada, explique o motivo e atribua o desbloqueio. Pendências de outras tarefas aparecem automaticamente. Quando resolver, atualize a situação.</li>
          <li><b>Documente o teste.</b> Em Teste e aceite, informe ambiente, data, resultado esperado, resultado observado e uma evidência que outra pessoa possa conferir. Use caso fictício ou referência a uma captura sem dados de clientes. Nunca cole senhas ou chaves. Validar em teste e ativar em produção são decisões distintas.</li>
          <li><b>Encaminhe para validação.</b> Escolha quem valida, marque Em validação e salve. A outra líder repete o caso, conclui a tarefa ou registra a correção em nota. Para rever uma entrega concluída, use Reabrir tarefa e salve. O histórico conserva as decisões.</li>
        </ol>
        <p className="ip-callout">Na revisão, confiram as pendências das duas frentes. Encerrem a implementação após demonstrar as duas jornadas de venda e conferir as integrações contratadas. Salvar um cartão não conecta canais nem envia mensagens.</p>
        <h3>Da entrada ao pós-venda</h3>
        <p><b>Entrada única.</b> Procure o contato antes de cadastrar. Registre Clean ou Minimum, canal, pessoa ou empresa, interesse original, vendedor e próximo contato. O BDR documenta prospecção e contexto. O SDR confirma decisor, necessidade e urgência.</p>
        <p><b>Diagnóstico e assessoria.</b> Pergunte sobre situação, problema, implicação e necessidade de solução. Quando pertinente, aborde faturamento, clientes, origem das vendas e ticket médio. Apresente a assessoria a todos, inclusive a quem pede só branding, logo, site ou social media. Adapte a duração da conversa. A referência é R$ 60 mil em seis meses, equivalentes a R$ 10 mil mensais.</p>
        <p><b>Decisão.</b> Registre data, responsável e resultado da apresentação. Qualificação ou orçamento avulso, por si só, não comprovam a oferta. Se houver aderência, faça a proposta de assessoria. Se houver recusa ou falta de aderência, justifique e ofereça o avulso adequado. Separe pedido inicial, solução apresentada e serviço contratado. Registre sem resposta, perda prévia ou encerramento como ocorreram. Respeite o descadastro.</p>
        <p><b>Reunião e retorno.</b> Entregue ao closer resumo, objetivo, participantes, dia, hora, histórico e próximo compromisso. O closer confirma. Em caso de falta, o SDR reagenda. Qualquer negociação aberta admite pausa e retorno. Registre o motivo e respeite a data combinada acima da cadência padrão. Preserve histórico e permissão ao retomar.</p>
        <p><b>Fechamento e caixa.</b> O ganho gera recebível. Só o crédito confirmado entra na meta, uma vez, na data da entrada. Confira bruto, taxa, líquido e saldo. Se o cartão liquida integralmente, conte uma entrada mesmo com parcelamento para o comprador. Boleto parcelado exige produto elegível e autorização prévia da liderança. Confira cada baixa e identifique a competência da mensalidade.</p>
        <p><b>Pós-venda.</b> Repasse contrato, serviço, condição para iniciar, responsável e cronograma. Compare previsto e realizado. Prepare a pesquisa NPS sem identificação.</p>
        <div className="ip-callout"><b>Exemplo para repetir no piloto</b><p>Uma cliente da Minimum pede um logo pelo Direct. Registre identidade visual como interesse. Após o diagnóstico, apresente a assessoria. Ela prefere contratar só a identidade por enquanto. Na mesma oportunidade, confira o pedido original, a data e o resultado da apresentação, o motivo e o serviço contratado. A venda é avulsa e entra também na cobertura da assessoria.</p></div>
        <h3>Referências e limites</h3>
        <p>Pipedrive, RD Station e Kommo são referências comerciais. No catálogo Viver de IA, avaliem Flow CRM (53) para o funil, Playbook AI (49) para o manual, Nina (60) para o SDR e Disparo WhatsApp (25) para campanhas. Registrem a escolha efetiva em cada cartão técnico.</p>
        <p>Os cartões de origem preservam apenas seu escopo anterior. Os seis testes de homologação, as ampliações e as correções têm aceite próprio. Consulte o mapa no cartão de progresso geral para localizar os itens por ID.</p>
      </div>
    </Sheet>}
  </>
}
