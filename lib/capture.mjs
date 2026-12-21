import {check,businessDay,str} from './commercial.mjs';
import {contactKey,agencies,offerings} from './operation.mjs';
export const interests=[...offerings,'Outro','Ainda não sei'];
export const brands=['clean','minimum'];
export const revenueBands=[
 'Empresa em abertura, ainda sem faturamento',
 'Abaixo de R$ 50 mil',
 'De R$ 50 mil a menos de R$ 100 mil',
 'De R$ 100 mil a menos de R$ 250 mil',
 'De R$ 250 mil a menos de R$ 500 mil',
 'De R$ 500 mil a menos de R$ 1 milhão',
 'R$ 1 milhão ou mais'
];
export const ages=['Em abertura','Menos de 1 ano','De 1 a menos de 3 anos','De 3 a menos de 5 anos','De 5 a menos de 10 anos','10 anos ou mais'];
export function capture(a){
 const agency=agencies[brands.indexOf(a.brand)];
 const contact=contactKey(a.phone);
 check(agency&&typeof a.name==='string'&&str(a.name).length>=2&&a.name.length<=120,'Confira o nome e a agência.');
 check(typeof a.phone==='string'&&/^[1-9]\d{9,10}$/.test(contact),'Informe o telefone com DDD.');
 check(interests.includes(a.product),'Selecione um serviço.');
 check(revenueBands.includes(a.revenueBand),'Selecione a faixa de faturamento mensal.');
 check(!a.age||ages.includes(a.age),'Confira o tempo de mercado.');
 check(a.allowed===true,'Autorize o contato para enviar.');
 for(const [value,max] of [[a.instagram,120],[a.segment,120],[a.company,120],[a.campaign,120],[a.message,1500]])check(value===undefined||typeof value==='string'&&value.length<=max,'Confira o tamanho das respostas.');
 return {action:'create',requestId:a.requestId,source:'Formulário',agency,name:str(a.name),contact:'+55'+contact,
  basic:{instagram:str(a.instagram),segment:str(a.segment),age:str(a.age),revenueBand:a.revenueBand,objective:str(a.message,1500)},
  origin:str(a.campaign),product:a.product,company:str(a.company),consent:'Autorizado',permissionDate:businessDay(),
  permissionSource:'Formulário ComuniClean · contato sobre este pedido',formMessage:str(a.message,1500)};
}
