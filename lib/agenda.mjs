// All timestamps are minute-precision Brasília wall times.
export const shiftHour=(at,step=1)=>new Date(Date.parse(at+'Z')+step*3600000).toISOString().slice(0,16);
export const inMeeting=(m,now)=>m?.status==='Agendada'&&m.at<=now&&now<shiftHour(m.at);
export const overlaps=(m,other)=>other?.status==='Agendada'&&other.closer===m.closer&&other.at<shiftHour(m.at)&&m.at<shiftHour(other.at);
export function reminders(deals,email,now){
 const items=[];
 for(const d of deals){
  const m=d.meeting;
  if(d.status!=='Aberta'||d.consent==='Descadastrado'||m?.status!=='Agendada'||m.closer!==email)continue;
  let label='';
  if(!m.accepted)label='Confirmar passagem';
  else if(now>=shiftHour(m.at))label='Registrar resultado';
  else if(now>=m.at)label='Horário da reunião';
  else if(m.at.slice(0,10)===now.slice(0,10))label=m['Lembrete enviado']?'Reunião de hoje':'Verificar lembrete de hoje';
  if(label)items.push({d,label});
 }
 return items.sort((a,b)=>a.d.meeting.at.localeCompare(b.d.meeting.at));
}
