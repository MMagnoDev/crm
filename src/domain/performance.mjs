import {cash} from './operation.mjs';
export const goalKey=(month,email='')=>email?'personal-goal-'+month+':'+email:'goal-'+month;
export function performanceFor(deals,settings,month,today,email=''){
 const pool=email?deals.filter(d=>d.owner===email):deals;
 const won=pool.filter(d=>d.closed?.startsWith(month));
 const lost=pool.filter(d=>d.status==='Perdida'&&d.lostAt?.startsWith(month));
 const decisions=won.length+lost.length;
 const ledger=cash(pool,month);
 const goal=Number(settings[goalKey(month,email)]||0);
 const pending=ledger.payments.filter(p=>!p.paid).sort((a,b)=>a.due.localeCompare(b.due));
 const open=pool.filter(d=>['Aberta','Repescagem'].includes(d.status)&&d.consent!=='Descadastrado');
 return {goal,won,lost,conversion:decisions?Math.round(100*won.length/decisions):null,
  progress:goal?Math.round(100*ledger.gross/goal):null,gross:ledger.gross,paid:ledger.paid,
  overdue:pending.filter(p=>p.due<today),due:pending.filter(p=>p.due.startsWith(month)),
  late:open.filter(d=>d.due&&d.due<today),missing:open.filter(d=>!d.action&&!d.prospect)};
}
