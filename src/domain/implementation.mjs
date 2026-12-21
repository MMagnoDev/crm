import {catalog,fronts,priorities,statuses,stages} from './plan-catalog.mjs';
// Stable keys let new releases extend the plan while retaining leadership's decisions.
export const phases = [
  { title: 'CRM operacional e piloto manual', outcome: 'Um vendedor conduz o atendimento até a cobrança, e a liderança confere o valor recebido.', steps: [
    ['intake', 'Cadastrar e distribuir oportunidades', 'Implementação', 'Cadastro, responsável e carteira compartilhada disponíveis no CRM.', true],
    ['pipelines', 'Transferir a oportunidade do SDR com histórico', 'Implementação', 'Os funis permitem transferir uma oportunidade com resumo, responsável e próxima ação.', true],
    ['tasks', 'Organizar retornos e repescagem', 'Implementação', 'A agenda mostra retornos combinados, atrasos e oportunidades sem tarefa. A retomada preserva o histórico.', true],
    ['cash', 'Apurar a meta pelo dinheiro recebido', 'Implementação', 'À vista e cartão geram um recebível por venda. A confirmação do crédito considera data e taxa. Mensalidades podem ser lançadas separadamente.', true],
    ['exception', 'Controlar o boleto parcelado', 'Implementação', 'A regra de fechamento exige produto elegível e aprovação da liderança para os valores e vencimentos solicitados.', true],
    ['leadership', 'Disponibilizar o painel da liderança', 'Implementação', 'Estão disponíveis cadastro de acessos, meta mensal, conversão e alertas de retornos vencidos ou sem próxima ação.', true],
    ['pilot-check', 'Validar o fluxo com Rafael e Raquel', 'Rafael e Raquel', 'Confirmem o acesso de liderança. Percorram um serviço avulso e uma assessoria. Verifiquem o crédito único no cartão e o bloqueio e a aprovação do boleto parcelado. Usem casos de teste fora do caixa real; em produção, confirmem apenas créditos efetivos.'],
    ['manual-live', 'Acompanhar os primeiros atendimentos reais', 'Raquel e equipe de vendas', 'Um vendedor registra um novo contato, agenda o retorno e encaminha a oportunidade. Raquel confere o histórico, o responsável e a próxima ação.']
  ]},
  { title: 'Estratégia, manuais e capacitação', outcome: 'Equipe treinada e playbook aprovado, com as regras refletidas no CRM.', steps: [
    ['policy', 'Definir ofertas, público e alçadas', 'Rafael e Raquel', 'Documentem a esteira, o perfil de cliente, o objetivo de cada função e os limites de negociação.'],
    ['bdr', 'Elaborar o manual de BDR', 'Liderança comercial', 'Definir contas-alvo, canais permitidos, primeira abordagem e informações de passagem ao SDR.'],
    ['sdr', 'Elaborar o manual de SDR', 'Liderança comercial', 'Validar qualificação, apresentação da assessoria, registro da decisão e passagem ao closer.'],
    ['closer', 'Preparar o manual e o script de closer', 'Liderança comercial', 'Incluir diagnóstico com SPIN Selling, apresentação de proposta, objeções, negociação e compromisso final.'],
    ['training', 'Treinar e avaliar a equipe', 'Raquel e equipe de vendas', 'Simular mini site com desconto, assessoria com dois decisores e exceção de boleto. Registrar dificuldades e repetir os cenários necessários.'],
    ['rules', 'Aplicar o playbook aprovado ao CRM', 'Liderança e implementação', 'Publicar a versão do playbook e ajustar etapas, campos, motivos de perda, prazo padrão, cadências e alertas de risco.']
  ]},
  { title: 'WhatsApp oficial com atendimento humano', outcome: 'Um vendedor atende pelo número oficial e o histórico fica vinculado à oportunidade.', steps: [
    ['meta-assets', 'Identificar número e conta empresarial', 'Rafael ou administrador Meta', 'Durante a capacitação, conferir titularidade, acesso ao portfólio e possibilidade de coexistência ou migração do número.'],
    ['meta-choice', 'Escolher conexão e orçamento', 'Liderança e implementação', 'Comparar conexão direta e parceiro oficial. Registrar a escolha, os custos e quem administra o número.'],
    ['meta-test', 'Testar envio, recebimento e histórico', 'Implementação', 'Com número de teste, conferir mensagens, retorno de entrega e falha, vínculo com a oportunidade e prevenção de duplicatas.'],
    ['meta-live', 'Validar atendimento humano no canal oficial', 'Raquel e implementação', 'Confirmar permissões de contato, descadastro, modelos, janela de atendimento e transferência entre vendedores antes de abrir o piloto real.']
  ]},
  { title: 'SDR com IA em piloto', outcome: 'Triagem e agendamento validados pela liderança em um grupo pequeno de contatos.', steps: [
    ['ai-choice', 'Escolher e conectar a solução de SDR', 'Liderança e implementação', 'Avaliar a Nina do item 60 ou integração própria. Validar acesso ao playbook, contexto autorizado e uma única origem de envio.'],
    ['ai-drafts', 'Revisar sugestões com vendedores', 'Raquel e equipe de vendas', 'Avaliar rascunhos sobre avulsos, assessoria, recusa, dúvida fora do roteiro e pedido de atendimento humano.'],
    ['ai-handoff', 'Testar transferência para uma pessoa', 'Implementação e liderança', 'Verificar se o robô pausa ao transferir e se negociação, condições excepcionais e confirmação de caixa continuam com a equipe autorizada.'],
    ['ai-pilot', 'Avaliar o piloto de triagem e agendamento', 'Raquel', 'Acompanhar roteamento, agendamentos válidos, erros e tempo de transferência. Registrar a decisão sobre ampliação.']
  ]},
  { title: 'Campanhas e repescagem automatizada', outcome: 'A liderança conhece o custo e o resultado de uma campanha controlada antes de ampliar o público.', steps: [
    ['audience', 'Preparar público, modelos e orçamento', 'Liderança comercial', 'Definir finalidade e público elegível, conferir permissões, aprovar os modelos e dimensionar o lote pela capacidade de atendimento.'],
    ['suppression', 'Validar regras de parada e descadastro', 'Implementação e equipe de vendas', 'Suprimir duplicidades e descadastros. Confirmar que uma resposta interrompe a cadência e é encaminhada a um vendedor.'],
    ['campaign', 'Executar a primeira campanha controlada', 'Raquel e equipe de vendas', 'Rodar um lote autorizado e acompanhar entregas, respostas e oportunidades na fila de atendimento.'],
    ['scale', 'Decidir sobre ampliação', 'Rafael e Raquel', 'Avaliar custos, oportunidades e descadastros. Conferir o ciclo dos dois funis, retorno adiado, repescagem, cartão e exceção de boleto.']
  ]}
];

export const steps = phases.flatMap(phase => phase.steps);

export const planKey = id => 'plano.v2.' + id;
export const checkKey = id => 'implantacao.' + id;
export const historyKey = id => 'plano.log.' + id + '.';
import {approvals,support} from './plan-support.mjs';
export const fields = {
  approval:'Autorização para executar',
  title:'Título',goal:'Objetivo',instructions:'Passo a passo',test:'Teste de aceite',priority:'Prioridade',
  executor:'Responsável',reviewer:'Quem valida',due:'Prazo',status:'Situação',next:'Próximo passo',
  reason:'Motivo do bloqueio',resolver:'Quem desbloqueia',stage:'Integração',choice:'Escolha técnica',
  environment:'Ambiente',tested:'Data do teste',expected:'Resultado esperado',observed:'Resultado observado',
  evidence:'Evidência',extra:'Outras dependências'
};
const original = new Map(steps.map(step=>[step[0],step]));
export const doneStatus = statuses[4];
export function progress(settings={},members=[]) {
  const leaders=members.filter(person=>person.role==='Liderança');
  const cards=catalog.map(task=>{
    const {id}=task;
    const legacy=original.get(id);
    const raw=settings[checkKey(id)];
    const state=JSON.parse(settings[planKey(id)]||'{}');
    const baseline=state.baseline??(legacy ? {
      title:legacy[1],checked:raw===undefined?!!legacy[4]:raw==='1',
      source:raw===undefined?'Roteiro original':raw==='0'||raw==='1'?'Decisão salva':'Conferir com a liderança'
    }:null);
    const founder=id==='policy'?2:task.role.startsWith('Raquel')?3:0;
    const initial=founder&&leaders.find(x=>x.founder===founder);
    const card={...task,...support(id),approval:approvals[0],baseline,revision:state.revision||0,
      status:baseline?.checked?doneStatus:statuses[0],executor:initial?.email||'',reviewer:'',due:'',
      reason:'',resolver:'',stage:task.integration?stages[0]:'',choice:'',environment:'',tested:'',expected:task.test,
      observed:'',evidence:'',extra:[],...state.values};
    if(!Object.hasOwn(state.values||{},'expected'))card.expected=card.test;
    card.needs=[...task.needs,...card.extra];
    card.related=[...new Set([...task.related,...catalog.filter(t=>t.related.includes(id)).map(t=>t.id)])];
    return card;
  });
  const byId = Object.fromEntries(cards.map(task=>[task.id,task]));
  const done=new Set(cards.filter(t=>t.status===doneStatus).map(t=>t.id));
  const rank=(a,b)=>priorities.indexOf(a.priority)-priorities.indexOf(b.priority)||a.order-b.order;
  // Kahn's algorithm orders outstanding work across both fronts. Completed items
  // remain historical facts, even where prerequisites were introduced later.
  const queue=cards.filter(t=>!done.has(t.id));
  const ordered=[],seen=new Set(done);
  for (const t of cards) {
    t.pending=done.has(t.id)?[]:t.needs.filter(id=>!done.has(id));
    t.blocked=t.status===statuses[2];
    t.ready=!done.has(t.id)&&!t.blocked&&!t.pending.length;
    t.assignee=t.status===statuses[3]?t.reviewer:t.executor;
  }
  while(queue.length) {
    const layer=queue.filter(t=>t.needs.every(id=>seen.has(id)));
    if(!layer.length)throw new Error('As dependências formam um ciclo.');
    layer.sort((a,b)=>Number(a.blocked)-Number(b.blocked)||rank(a,b));
    for (const t of layer){ordered.push(t);seen.add(t.id);queue.splice(queue.indexOf(t),1)}
  }
  ordered.push(...cards.filter(t=>done.has(t.id)));
  const count=list=>({count:list.filter(t=>done.has(t.id)).length,total:list.length});
  return {cards:ordered,byId,done,total:cards.length,next:ordered.find(t=>t.ready),
    summary:fronts.map((_,i)=>count(cards.filter(t=>t.front===i))),
    blocked:ordered.filter(t=>t.blocked),waiting:ordered.filter(t=>t.pending.length&&!t.blocked)};
}
