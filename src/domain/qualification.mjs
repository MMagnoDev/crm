export const questions=[
 ['O que você quer resolver agora?', 'Uma entrega específica', 'Várias ações de comunicação', 'Ainda estou entendendo o problema'],
 ['Depois dessa entrega, com que frequência vai precisar de apoio?', 'Só desta vez', 'Com frequência', 'Ainda não sei'],
 ['Como prefere seguir?', 'Quero apenas um orçamento avulso', 'Quero entender o acompanhamento contínuo', 'Preciso entender melhor as opções']
];
export const examples=[
 ['Logo para inauguração',[0,0,0]],
 ['Conteúdo mensal e campanhas',[1,1,1]],
 ['Site com demandas futuras incertas',[0,2,2]]
];
export function simulate(answers){
 if(answers.length!==3||!answers.every(v=>[0,1,2].includes(v)))return null;
 const [need,frequency,choice]=answers;
 if(choice===0)return ['Serviços avulsos','O cliente pediu apenas um orçamento. Respeite essa escolha, mesmo que haja demandas recorrentes.','Qual entrega você quer priorizar e para quando precisa dela?'];
 if(choice===1&&frequency===1)return ['Assessoria','O cliente prevê demandas frequentes e quer conhecer o acompanhamento.','Quais atividades gostaria de delegar todos os meses?'];
 if(need===0&&frequency===0&&choice===2)return ['Serviços avulsos','Há uma entrega específica e nenhuma demanda recorrente identificada.','Faz sentido começarmos pelo orçamento dessa entrega?'];
 return ['Continuar a qualificação','Ainda falta esclarecer se o acompanhamento combina com a necessidade e a preferência do cliente.',frequency===1?'Você gostaria de comparar o acompanhamento mensal com a contratação por demanda?':'Depois da primeira entrega, quais outras ações você imagina para os próximos meses?'];
}
