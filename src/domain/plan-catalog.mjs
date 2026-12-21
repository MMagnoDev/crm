// Dependencies gate execution. Related work is navigable in either direction and never counted twice.
export const fronts = ['Comercial e CRM','Implementação do CRM'];
export const priorities = ['Alta','Média','Baixa'];
export const statuses = ['A fazer','Em andamento','Bloqueada','Em validação','Concluída'];
export const stages = ['Prevista','Configurada em teste','Validada em teste','Ativa em produção'];
export const environments = ['Simulação','Teste','Produção'];
export const catalog = [];
const ids = str => str ? str.split(' ') : [];
function group(front,phase,role) {
  return (id, title, goal, instructions, test, needs='', related='', priority=0, integration=false) => {
    catalog.push({id,front,phase,role,title,goal,instructions:instructions.join('\n'),test,
      needs:ids(needs),related:ids(related),priority:priorities[priority],integration,
      next:instructions[0],order:catalog.length});
  };
}
const offer = group(0,'Ofertas e alçadas','Rafael e liderança comercial');
offer('policy','Definir ofertas, público e alçadas',
  'Dar à equipe uma regra única para apresentar a assessoria e negociar serviços avulsos.',[
    'Descrever o perfil de cliente e as perguntas de diagnóstico.',
    'Registrar a oferta de referência de R$ 60 mil por seis meses e os limites de cada função. Apresentar a assessoria inclusive para quem pede apenas um logo.',
    'Definir quais campanhas admitem a proposta na mesa com 35% de desconto mediante uma indicação. Registrar elegibilidade, vigência e alçada.'
  ],'Duas pessoas explicam o que o cliente recebe, quando cabe indicar o avulso e em qual campanha podem conceder o desconto. Ambas chegam à mesma decisão.','','offer-order');
offer('catalog-table','Detalhar o catálogo de serviços',
  'Permitir que o closer ajuste o escopo e recalcule a proposta com preços aprovados.',[
    'Preencher escopo, responsável, entregas, frequência, duração e valor individual de cada serviço no catálogo.',
    'Incluir assessoria, identidade, naming, mini site, landing page, site, e-commerce, social media, consultoria e aplicativos. Registrar quando recomendar cada um.'
  ],'Duas pessoas montam a mesma proposta de identidade e recalculam um mini site sem extrapolar a alçada. O motivo da alternativa após a assessoria fica claro.','policy','rules');
const scripts = group(0,'Playbook e abordagem','Liderança comercial');
scripts('bdr','Escrever a primeira abordagem do BDR',
  'Entregar ao SDR o contexto da prospecção e o próximo contato.',[
    'Listar contas-alvo, origem, agência, canais permitidos e autorização de contato.',
    'Escrever a abertura por canal e registrar resposta, pedido original, responsável e condição de passagem. Identificar versão e autor.'
  ],'Simular uma prospecção. O SDR encontra o pedido original, o que já foi conversado e o próximo compromisso sem perguntar tudo de novo.','policy','qa-intake');
scripts('sdr','Roteirizar o diagnóstico e a apresentação da assessoria',
  'Qualificar no mesmo fluxo de entrada e apresentar a assessoria antes de decidir sobre um avulso.',[
    'Escrever perguntas sobre decisor, necessidade, urgência e objetivo do negócio. Usar SPIN com profundidade proporcional ao pedido.',
    'Criar uma fala curta para um pedido de logo. Exemplo sugerido — “Além do logo, podemos trabalhar sua marca e a captação de clientes durante seis meses. Posso mostrar como funciona?”',
    'Detalhar o que será entregue. Registrar data, responsável e resultado real da apresentação. Em caso de recusa, registrar o motivo e só então propor o serviço adequado. Definir a passagem ao closer, versão e autor.'
  ],'Encenar o Direct da Minimum. O cliente pede logo e escolhe identidade. O avaliador distingue interesse, oferta e contratação, e encontra o motivo e o próximo contato. Um orçamento isolado não conta como apresentação.','policy','offer-order coverage');
scripts('closer','Preparar o roteiro de reunião do closer',
  'Transformar o diagnóstico em proposta, negociação e compromisso documentado.',[
    'Definir confirmação da passagem com resumo, participantes, objetivo, data e hora. Se houver falta, devolver ao SDR.',
    'Escrever perguntas de situação, problema, implicação e necessidade de solução. Trabalhar preço, prazo, comparação e “vou pensar”.',
    'Documentar autor, versão, alçadas, quem decide e próximo compromisso.'
  ],'Simular uma assessoria com dois decisores e um mini site com desconto. O closer revela o histórico, explica a alçada e combina responsável e data de retorno.','policy','qa-pipelines calendar');
scripts('playbook-approve','Aprovar a versão conjunta do playbook',
  'Unificar os três roteiros e os critérios de passagem entre funções.',[
    'Combinar os textos no manual de atendimento em Playbook e capacitação. Registrar versão, autor e decisão da liderança.',
    'Ensaiar pedido de logo, assessoria com dois decisores e pedido de desconto em mini site. Ajustar falhas e documentar a versão aprovada.'
  ],'Nos três casos, uma segunda pessoa localiza quem assumiu cada etapa, qual regra foi usada e o próximo compromisso. O catálogo corresponde ao texto aprovado.','bdr sdr closer catalog-table','rules ai-choice');
const rhythm = group(0,'Retornos e fechamento','Raquel e operação');
rhythm('cadence','Definir retornos, perda e repescagem',
  'Aprovar cadências e distribuição sem perder a data acordada com o cliente.',[
    'Distinguir pausa com data e motivo, sem resposta, desqualificação, perda e descadastro. Interromper a sequência na resposta ou no descadastro.',
    'Conferir os dias 1, 3, 7 e 10 em todos os cenários. Se houver compromisso, contar as tentativas a partir dele. Confirmar a mensagem de encerramento antes de registrar a perda.',
    'Conferir separadamente o prazo de primeiro contato da fila única e a tolerância de segunda-feira. Anotar limites de risco, prazos aprovados e regras de parada. Os valores são ajustáveis.'
  ],'Simular atraso, resposta, descadastro e adiamento. A equipe identifica quando retomar, interromper ou redistribuir. Registrar os parâmetros aceitos.','','qa-tasks calendar rules',1);
group(0,'Retornos e fechamento','Liderança e financeiro')('closing-policy','Aprovar a política de fechamento e cobrança',
  'Separar valor contratado, previsto e efetivamente recebido.',[
    'Definir quem solicita exceção de boleto, quem aprova produtos, valores e vencimentos antes do fechamento e quem confirma crédito.',
    'Validar cartão de liquidação única e competência das mensalidades. Anotar pendências sobre produtos elegíveis, comissão de recorrência de referência de 2,5% e ranking da TV.'
  ],'Simular cartão integral, boleto aprovado, boleto recusado e mensalidade. Conferir bruto, taxa, líquido, saldo e data em que cada crédito afeta a meta.','policy','qa-cash qa-exception contract');
const human = group(0,'Canais e atendimento','Liderança de atendimento');
human('channel-roster','Mapear os canais e a escala humana',
  'Dar a cada conversa da Clean e da Minimum um responsável e uma cobertura.',[
    'Listar contas, números, perfis de Direct, titulares, responsáveis e autorização de uso por agência. Não registrar senhas ou chaves.',
    'Definir horários, substituições, textos de acolhimento e transferência. Combinar quem assume conversas pendentes e a fila dos formulários.'
  ],'Distribuir quatro contatos fictícios, um de WhatsApp e um de Direct por agência. Identificar atendente e substituto para cada um e ensaiar uma transferência.','','meta-assets direct forms',1);
human('meta-choice','Escolher o provedor do WhatsApp e o orçamento',
  'Registrar a decisão comercial antes de preparar a conexão oficial.',[
    'Comparar Cloud API direta e parceiro oficial, custos, suporte e administração do número.',
    'Registrar escolha, orçamento, titular e autorização necessária para coexistência ou migração.'
  ],'Uma segunda líder identifica fornecedor, custo, autorização e responsável por cada número. A escolha não altera o atendimento atual.','meta-assets','meta-setup',1);
const pilot=group(0,'Treino e piloto','Raquel e equipe de vendas');
pilot('training','Treinar BDR, SDR e closer',
  'Avaliar escuta, diagnóstico, oferta, negociação e registro de cada passagem.',[
    'Simular pedido de logo, mini site com desconto, assessoria com dois decisores e boleto excepcional.',
    'Ensaiar falta à reunião, retorno adiado e repasse ao pós-venda. Registrar dificuldades e atribuir correções antes de repetir.'
  ],'Uma pessoa conduz cada caso da entrada à próxima ação. Raquel confere alçadas, oferta e histórico e registra os ajustes com responsável.','playbook-approve cadence closing-policy','rules');
pilot('pilot-check','Validar o fluxo com Rafael e Raquel',
  'Conferir o piloto interno em ambiente de teste, sem movimentar o caixa real.',[
    'Verificar os dois acessos de liderança. Percorrer assessoria e avulso após apresentação, da entrada ao recebimento.',
    'Demonstrar crédito único no cartão, boleto bloqueado, aprovado e recusado. Conferir quem assumiu e o próximo compromisso.'
  ],'Rafael e Raquel reproduzem os casos fictícios e conferem o histórico e a meta. Cada divergência tem responsável e próxima ação.','training qa-intake qa-pipelines qa-cash qa-exception qa-tasks offer-order','qa-leadership');
pilot('manual-live','Acompanhar os primeiros atendimentos manuais',
  'Revisar o roteiro à luz das primeiras reuniões.',[
    'Acompanhar um vendedor cadastrando, apresentando a assessoria, agendando retorno e repassando o caso ao pós-venda.',
    'Após as primeiras 5 a 10 reuniões, revisar objeções e dificuldades. Atribuir correções, atualizar versão e registrar aprovação do manual.'
  ],'A liderança encontra responsável, histórico, próxima ação, casos demonstrados e versão aprovada após a revisão.','pilot-check','delivery',1);
const ai=group(0,'IA assistida','Raquel e equipe de vendas');
ai('ai-drafts','Revisar rascunhos com os vendedores',
  'Delimitar o que a IA pode sugerir com revisão humana.',[
    'Conferir catálogo e playbook aprovados. Pedir rascunhos para logo, assessoria, recusa, dúvida fora do roteiro, boleto e pedido de humano.',
    'Comparar com o roteiro, registrar erros e limites. Reservar negociação e confirmação de crédito a pessoas autorizadas.'
  ],'O vendedor aceita, corrige ou rejeita cada sugestão. Casos especiais indicam passagem humana e nenhum rascunho é enviado sozinho.','ai-choice playbook-approve','ai-handoff',1);
ai('ai-pilot','Avaliar o piloto de triagem e agenda',
  'Decidir se a IA pode avançar após demonstrar o atendimento humano.',[
    'Selecionar um grupo pequeno e autorizado. Revisar triagem, transferência e agendamento com a equipe.',
    'Medir qualidade, erros, roteamento, agendamentos válidos e tempo até a pessoa assumir. Registrar a decisão da liderança.'
  ],'Reproduzir pedido de humano, recusa e agendamento. A passagem conserva contexto, a IA pausa e a decisão de ampliar ou corrigir tem evidência.','ai-schedule human-e2e','ai-handoff',2);
const campaigns=group(0,'Campanhas','Liderança comercial e operação');
campaigns('audience','Planejar público, mensagens e orçamento',
  'Definir um piloto de reativação autorizado e compatível com a fila humana.',[
    'Selecionar 40 de cerca de 200 contatos elegíveis, dos mais recentes em diante. Separar última compra em até 3 meses, mais de 3 a 6, mais de 6 a 12 e mais de 12 meses.',
    'Propor 10 contatos por mensagem. Variar resultado no digital, “Você tem cinco minutos?”, “Posso te fazer uma pergunta rápida?” e convite ao aulão com Rafael, “O que mais te trava no digital?”.',
    'Conferir agência, permissão, exclusões, vendedor, capacidade, modelos e orçamento. Documentar autorização da liderança antes de qualquer envio.'
  ],'Conferir amostra sem duplicados nem descadastrados. Quatro grupos de dez na proposta, com recência e custo estimado por abordagem. Registrar aprovação ou ajustes.','channel-roster','campaign-engine',2);
campaigns('campaign','Conduzir o lote piloto autorizado',
  'Avaliar a reativação em escala limitada após os testes técnicos.',[
    'Reconfirmar remetente, autorização, modelos, limite do lote e fila de retorno antes da execução futura.',
    'Separar métricas por abordagem, agência e recência. Contar contatos, entregas, respostas, qualificados, reuniões, comparecimentos, vendas, objeções, descadastros e custo.'
  ],'Conferir totais do lote com as oportunidades e os custos. Uma resposta interrompe a sequência e chega a uma pessoa.','audience suppression campaign-engine','human-e2e',2);
campaigns('scale','Decidir sobre a ampliação da campanha',
  'Autorizar, ajustar ou interromper com base no resultado do piloto.',[
    'Comparar custo, respostas, comparecimento, vendas e descadastros por mensagem e recência.',
    'Rever os ciclos de assessoria e avulso, retorno adiado, repescagem, cartão e exceção de boleto. Registrar decisão e limites com Rafael e Raquel.'
  ],'Uma segunda líder consegue reproduzir os indicadores e explicar a decisão de escala e o próximo limite de lote.','campaign','campaign-engine',2);
group(0,'Pós-venda','Liderança e pós-venda')('after-policy','Definir entregas e pesquisa de satisfação',
  'Deixar claro quem recebe a venda e quando o trabalho começa.',[
    'Descrever passagem após contrato, condição de início, escopo, responsável, cronograma e agenda de devolutivas.',
    'Definir como acompanhar entrega prevista, realizada e atrasada e quando solicitar NPS sem identificação.'
  ],'O pós-venda identifica o escopo correto, classifica três entregas e demonstra como receber uma resposta anônima.','closing-policy','delivery',1);

const base=group(1,'Base instalada','Implementação');
base('intake','Cadastrar e distribuir oportunidades','Manter o cadastro e a carteira compartilhada do roteiro original.',[
  'Localizar o contato e abrir uma oportunidade com agência, canal, responsável e próxima ação.',
  'Conferir a atribuição na carteira compartilhada.'
],'O contato aparece com o responsável correto. O teste ampliado de permissões tem cartão próprio.','','qa-intake');
base('pipelines','Transferir a oportunidade do SDR com histórico','Conservar a passagem de responsável no funil de entrada.',[
  'Recuperar necessidade, diagnóstico e histórico do atendimento.',
  'Transferir ao responsável seguinte com resumo e próxima ação sem apagar o pedido original.'
],'A pessoa que recebe localiza o resumo e o próximo compromisso. A sequência da oferta é verificada no cartão específico.','','qa-pipelines offer-order');
base('tasks','Organizar retornos e repescagem','Manter as opções de acompanhamento da agenda interna.',[
  'Abrir a agenda e consultar retornos combinados, atrasados e oportunidades sem tarefa.',
  'Retomar uma negociação no mesmo histórico.'
],'Um retorno com data é localizado na agenda e a retomada mantém o histórico.','','qa-tasks');
base('cash','Apurar a meta pelo dinheiro recebido','Manter o cálculo de crédito recebido do roteiro original.',[
  'Conferir recebível único à vista e no cartão com liquidação integral.',
  'Revisar data, taxa e registro separado de mensalidades.'
],'A venda cria o previsto e o crédito confirmado entra na data correta. O teste de duplicidade é independente.','','qa-cash');
base('exception','Controlar o boleto parcelado','Manter a exigência de produto elegível e aprovação prévia.',[
  'Conferir o produto e solicitar aprovação dos valores e vencimentos.',
  'Checar a autorização da liderança antes de concluir.'
],'O boleto excepcional só permite as condições aprovadas.','','qa-exception');
base('leadership','Disponibilizar o painel da liderança','Preservar os recursos de gestão já previstos.',[
  'Consultar equipe, meta mensal, conversão e alertas.',
  'Localizar retornos atrasados e oportunidades sem próxima ação.'
],'A liderança acessa os indicadores e identifica atrasos. A cobertura de assessoria tem aceite separado.','','qa-leadership coverage');

const verify=group(1,'Homologação da base','Implementação e liderança');
verify('qa-intake','Homologar cadastros, usuários e histórico','Validar acesso por perfil e evitar duplicidade de clientes.',[
  'Conferir Rafael, Raquel e novas lideranças. Entrar como vendedor e como líder. Separar agência de canal e buscar o cliente antes de cadastrar.',
  'Vincular nova oportunidade ao histórico correto. Consultar outra carteira, tentar editar como vendedor e transferir pela liderança.'
],'A consulta é compartilhada, o vendedor respeita a alçada e a reatribuição preserva o histórico. Uma nova oportunidade do mesmo cliente recupera a anterior.','intake','bdr');
verify('qa-pipelines','Homologar carteira e passagem no funil','Conferir a troca de responsável sem perder contexto em quadro, lista ou ficha.',[
  'Comparar painel do dia, quadro, lista e filtro por responsável para a mesma oportunidade.',
  'Agendar a passagem ao closer com objetivo, resumo, participantes, data e hora. Confirmar o recebimento e transferir a reunião.'
],'A ficha e a carteira mostram o novo responsável, o histórico, a etapa e o próximo compromisso nos dois modos. O interesse original permanece.','pipelines qa-intake','closer');
verify('qa-tasks','Homologar retornos e repescagem','Conferir atrasos e novas tentativas sem lembretes indevidos.',[
  'Criar um retorno vencido, outro sem tarefa e um adiamento com data e motivo. Comparar painel, agenda e ficha.',
  'Simular pausa, retomada permitida, resposta e descadastro. Respeitar a data negociada.'
],'Atrasos e ausências aparecem nos filtros. O adiamento substitui o lembrete anterior, a retomada conserva o histórico e o descadastro interrompe o contato.','tasks','cadence calendar',1);
verify('qa-cash','Homologar cartão, taxas e mensalidades','Validar a liquidação única e a competência sem afetar o caixa real.',[
  'Simular R$ 3.000 em 3× no cartão com liquidação integral. Conferir o previsto, confirmar uma vez com taxa de R$ 150 e repetir a confirmação.',
  'Verificar data, bruto, taxa, líquido, saldo e meta. Lançar duas competências de assessoria e tentar repetir uma.'
],'Há apenas um crédito bruto de R$ 3.000 no dia recebido e R$ 2.850 líquidos. A repetição não soma de novo e as competências permanecem separadas.','cash','closing-policy contract');
verify('qa-exception','Homologar exceção e baixa de boleto','Reproduzir bloqueio, aprovação e recusa antes do fechamento.',[
  'Tentar boleto em produto inelegível. Em um elegível, solicitar com justificativa, parcelas e vencimentos.',
  'Recusar e tentar fechar. Repetir com autorização prévia, testar alteração das condições e baixar uma única parcela.'
],'Sem alçada ou com dados divergentes, o fechamento fica bloqueado. Só a parcela recebida entra na meta e o saldo permanece em aberto.','exception','closing-policy',1);
verify('qa-leadership','Homologar o painel de liderança','Verificar os indicadores existentes e a visibilidade por perfil.',[
  'Conferir acessos, meta, conversão, vencimentos e oportunidades sem próxima ação no período de teste.',
  'Abrir as listas de origem dos indicadores e comparar com as fichas. Repetir com perfil de vendedor.'
],'Os totais correspondem às fichas, o período está certo e o vendedor não altera configurações de liderança. Registrar lacunas de detalhamento.','leadership','rules coverage',1);

const core=group(1,'Base e correções','Implementação e operação');
core('offer-order','Qualificação para assessoria e serviços avulsos','Critérios pendentes de definição pela liderança. O simulador serve apenas para testar conversas.',[
  'Em Implementações, abra Simular qualificação e compare os três exemplos.',
  'Teste uma necessidade pontual, uma demanda recorrente e um caso em que faltam informações.',
  'Aguarde a definição dos critérios e nova autorização antes de aplicar o fluxo às fichas.'
],'A simulação permite rever respostas e comparar encaminhamentos sem alterar fichas, registrar apresentações ou movimentar os funis.','pipelines policy','sdr coverage');
core('calendar','Revisar agenda, distribuição e lembretes','Aplicar decisões aprovadas à carteira, à agenda interna e ao painel do dia.',[
  'Parametrizar rodízio, indisponibilidade, redistribuição e cadências após aprovação. Conferir agendamento e confirmação pelo closer.',
  'Tratar conflito, cancelamento, falta, devolução ao SDR, reagendamento e transferência. Invalidar lembretes antigos ao mudar um compromisso.'
],'Reagendar uma falta, adiar um retorno e transferir uma reunião. O histórico permanece, o prazo combinado prevalece e só há lembrete válido para a nova tentativa.','cadence qa-pipelines qa-tasks','sync-calendar');
core('contract','Conferir contrato, cobrança e recebíveis','Vincular o contrato à venda e conciliar o fluxo de caixa aprovado.',[
  'Anexar e recuperar um contrato de teste com acesso autorizado. Conferir venda ganha, modalidade, vencimentos, cobranças, taxas e competência.',
  'Comparar contratado, previsto, recebido e saldo. Se houver divergência, registrar correção e repetir os testes de cartão e boleto.'
],'O arquivo corresponde à venda, o crédito integral é único e a baixa de um boleto não quita os demais. Mensalidade não aparece como parcela de venda já contabilizada.','closing-policy qa-cash qa-exception','after-policy');
core('mp-check','Avaliar recorrência via Mercado Pago','Decidir se a cobrança recorrente é viável e estimar o custo antes de contratar.',[
  'Comparar custo, permissões, notificações, taxas e conciliação por competência com o processo manual.',
  'Registrar fornecedor recomendado, limitações e decisão. Manter a integração prevista se não houver teste autorizado.'
],'Simular no papel um mês pago e um pendente, incluindo evento repetido. A liderança consegue justificar custo e decisão sem cobrança real.','closing-policy','contract',2,true);
const manage=group(1,'Gestão e indicadores','Liderança e implementação');
manage('rules','Aplicar o playbook aprovado ao CRM','Associar regras comerciais aos campos, etapas e alertas.',[
  'Vincular a versão aprovada a etapas, diagnósticos, passagem, motivos de perda e prazos.',
  'Conferir riscos configuráveis, cadências e etiquetas de origem e responsável. Comparar alertas com o roteiro.'
],'Percorrer pedido de logo e reunião com dois decisores. Roteiro e campos coincidem e o ajuste dos limites altera os alertas esperados.','playbook-approve cadence','training coverage',1);
manage('coverage','Filtrar cobertura da assessoria e conferir indicadores','Mostrar quem está pendente, recebeu a apresentação ou seguiu para avulso na mesma carteira.',[
  'Criar visões filtradas a partir das oportunidades. Distinguir saída anterior à apresentação e cadastro antigo sem informação.',
  'Exibir numerador, denominador e critérios de cobertura. Não contar qualificação ou orçamento isolado como apresentação.',
  'Cruzar entradas, origem, vendedor, tempo de resposta, reuniões, comparecimento, conversão, atrasos, a receber e recebido. Permitir abrir a lista por trás de cada total.'
],'Conferir lista e ficha de cada caso. O Direct da Minimum aparece na cobertura e na venda avulsa, uma única vez em cada indicador. Conferir pendentes e saídas prévias separadamente.','offer-order qa-leadership','sdr');
const channels=group(1,'Canais e agenda externa','Implementação e administração de canais');
channels('meta-assets','Inventariar contas e números do WhatsApp','Identificar os ativos das duas agências em paralelo ao piloto manual.',[
  'Mapear titular, portfólio Meta, conta empresarial, número, acessos e custo para Clean e Minimum.',
  'Verificar condições de coexistência ou migração antes de qualquer mudança no número de atendimento.'
],'Conferir inventário com os titulares. Registrar por agência o que falta, sem expor credenciais ou alterar números.','','channel-roster meta-choice',1);
channels('meta-setup','Preparar a conexão oficial do WhatsApp','Montar o ambiente de teste somente após a escolha do titular e do provedor.',[
  'Conferir conta empresarial, custo e autorização. Preparar credenciais exclusivamente no servidor e confirmar coexistência ou migração.',
  'Configurar em teste eventos, notificações de entrega e modelos de mensagem. Identificar o que ainda depende de produção.'
],'Demonstrar a autorização e o recebimento de um evento no ambiente correto. Registrar referência da evidência sem chaves e pendências para produção.','meta-choice channel-roster','meta-test',1,true);
channels('meta-test','Testar mensagens e histórico do WhatsApp','Vincular a conversa ao contato e à oportunidade e acompanhar cada evento.',[
  'Em ambiente autorizado, enviar do telefone de teste, receber no CRM e responder pelo CRM. Conferir agente, horários, entrega e falha.',
  'Repetir o mesmo evento, simular falha seguida de retorno e transferir a conversa.'
],'A resposta chega ao telefone de teste. O evento repetido aparece uma só vez, com agente, horário e situação corretos mesmo após transferência.','meta-setup','meta-live',1,true);
channels('meta-live','Validar atendimento humano no WhatsApp','Conferir permissão, janela de atendimento, modelos e transferência antes de qualquer piloto real.',[
  'Testar permissões de contato, sua origem e data. Conferir regras vigentes da conta para mensagens livres e modelos aprovados.',
  'Transferir entre vendedores, registrar descadastro e testar a supressão de campanha.'
],'A transferência preserva a conversa, o modelo adequado é exigido e o descadastro impede nova abordagem. Indicar o ambiente de fato verificado.','meta-test','channel-roster',1,true);
channels('human-e2e','Homologar o WhatsApp de ponta a ponta','Exigir uma demonstração atual de atendimento humano antes de IA ou campanhas.',[
  'Reproduzir entrada, resposta pelo CRM e recepção no telefone de teste. Trocar de atendente e conferir contato, oportunidade, agente e horários.',
  'Repetir evento, simular falha, retomada e descadastro. Registrar prova do canal humano e limitações restantes.'
],'Outra líder reproduz a troca em teste, encontra uma mensagem por evento, histórico completo e bloqueio de campanha após descadastro. Validação em teste e ativação em produção ficam separadas.','meta-live meta-setup qa-intake','ai-pilot campaign',1,true);
channels('direct','Integrar Instagram Direct da Clean e da Minimum','Separar corretamente os perfis destinatários e manter a continuidade da conversa.',[
  'Mapear perfis profissionais, acessos e eventos. Planejar autorização por conta para Direct e resposta a Stories quando suportada.',
  'Identificar agência, perfil destinatário, canal, conversa e atendente. Associar contato existente apenas com identificação confiável.',
  'Ler e responder pelo perfil correto. Transferir com histórico e especificar qualquer bloqueio de permissão por perfil.'
],'Com perfis de teste, enviar um Direct para cada agência e responder a um Story elegível. Conferir no Instagram qual perfil respondeu, uma conversa por perfil e histórico após transferência.','channel-roster','qa-intake',1,true);
channels('forms','Integrar formulários e fila humana','Criar ou atualizar contatos com tarefa inicial e origem confiável.',[
  'Mapear formulários, campos, permissões, agência e origem. Distinguir WhatsApp, Direct e formulário na fila.',
  'Buscar antes de cadastrar, vincular oportunidade e atribuir tarefa inicial ao vendedor correto.'
],'Enviar o mesmo formulário duas vezes em teste. Há uma entrada válida, sem duplicidade de contato ou tarefa, com agência, canal e responsável.','channel-roster qa-intake','bdr',1,true);
channels('sync-calendar','Integrar agenda externa e lembretes','Sincronizar compromissos após aprovação do calendário e do canal de aviso.',[
  'Registrar decisão de provedor, calendário, permissões e canal de lembretes.',
  'Consultar disponibilidade e sincronizar criação, alteração e cancelamento. Tratar faltas sem duplicar compromissos.'
],'Marcar, reagendar e cancelar uma reunião de teste. Conferir agenda, responsável e cancelamento do lembrete antigo no provedor.','calendar channel-roster','cadence',1,true);

const automation=group(1,'Automação','Implementação e liderança');
automation('ai-choice','Avaliar Nina ou modelo por API','Escolher o SDR assistido com o histórico confiável e o playbook aprovado.',[
  'Comparar Nina (60) e modelo por API para contexto permitido, catálogo, transferência e pausa. Definir emissor único por canal.',
  'Preparar somente sugestões revisadas pelo vendedor. Restringir acesso ao histórico autorizado e validar ações no servidor.'
],'Usar pedido de logo e pergunta fora do roteiro. Confirmar contexto permitido, revisão humana obrigatória e ausência de duplicidade. Registrar escolha e limites.','human-e2e playbook-approve qa-intake','ai-drafts',2,true);
automation('ai-handoff','Testar pausa da IA e passagem humana','Impedir mensagens paralelas e decisões fora da alçada.',[
  'Simular recusa, dúvida fora do roteiro, pedido de humano e negociação especial de boleto.',
  'Transferir a conversa com histórico e pausar a IA. Manter negociação, exceções e confirmação financeira com pessoas autorizadas.'
],'O humano recebe o contexto e a IA deixa de enviar. O servidor recusa ação sem permissão e nenhum segundo emissor interfere.','ai-drafts ai-choice','ai-pilot',2,true);
automation('ai-schedule','Testar qualificação e agendamento assistidos','Verificar a triagem em grupo controlado após a etapa de rascunhos.',[
  'Simular pedido de logo, identificar decisor e urgência e propor horário com contexto autorizado. Validar ações e disponibilidade no servidor.',
  'Forçar conflito de agenda, recusa, transferência e exceção de boleto. Medir qualidade, erros, agendamentos válidos e tempo até a passagem.'
],'Apenas o horário válido é registrado. A recusa interrompe a ação, o pedido de humano pausa o emissor e a conversa conserva o histórico.','human-e2e ai-handoff calendar playbook-approve','ai-pilot',2,true);
automation('campaign-engine','Preparar campanhas e repescagem','Controlar segmentação, autorização, limite de lote e orçamento.',[
  'Confirmar atendimento humano demonstrado e aprovação explícita da liderança. Exigir permissão de contato e validar modelos e remetente.',
  'Segmentar por agência e recência. Definir limite, orçamento, custo, deduplicação e fila humana. Avaliar Disparo WhatsApp (25) e registrar escolha.'
],'Em lote fictício, bloquear contato sem permissão ou duplicado e limitar o orçamento. Comparar entregas, respostas, oportunidades, custo e descadastros com a fila.','human-e2e audience','campaign',2,true);
automation('suppression','Validar parada e descadastro','Interromper a repescagem quando a pessoa responde ou pede encerramento.',[
  'Preparar lote de teste com duplicidade, resposta, pausa, contato sem autorização e descadastro.',
  'Executar a simulação, verificar supressão e encaminhamento ao vendedor. Comparar o histórico e o custo.'
],'Uma resposta interrompe a sequência, a fila recebe um único retorno e nenhum descadastrado é selecionado. Conferir métricas antes de discutir escala.','campaign-engine','scale',2,true);
const finish=group(1,'Operação completa','Implementação e pós-venda');
finish('delivery','Validar pós-venda, entregas e NPS','Vincular a venda ao responsável e separar entregas previstas e realizadas.',[
  'Vincular contrato, escopo, condição de início, responsável de pós-venda e cronograma de devolutivas.',
  'Comparar previsto, realizado e atraso. Simular pendência de pagamento e cancelamento. Preparar NPS sem identificação.'
],'O pós-venda recebe o escopo certo. Pendência ou cancelamento respeitam a condição de início, e a pesquisa de teste não revela quem respondeu.','after-policy contract','manual-live',1,true);
finish('final','Conferir as duas jornadas e as cinco automações','Decidir sobre o aceite final da operação e das integrações efetivamente contratadas.',[
  'Percorrer uma assessoria e um avulso após apresentação, da entrada ao pós-venda. Simular pagamento pendente e cancelamento.',
  'Demonstrar entrada e distribuição, qualificação e agenda, follow-up e repescagem, cobrança e confirmação, pós-venda.',
  'Para cada automação, registrar gatilho, dados usados, ação, parada, responsável, indicador e evidência. Conferir o ambiente de cada integração contratada e registrar as demais como fora do escopo atual.'
],'A segunda líder reproduz as duas jornadas e encontra as cinco provas, sem crédito duplicado ou entrega antecipada. Conferir individualmente cada integração contratada e registrar a decisão de aceite.','delivery calendar coverage rules pilot-check manual-live','human-e2e direct forms sync-calendar ai-schedule campaign-engine',2);
