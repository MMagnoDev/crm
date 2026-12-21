import {active,stages} from './commercial.mjs';

export function pipelineView(deals,members,path,owner,match){
 const visible=deals.filter(d=>(!owner||owner===d.owner)&&match(d));
 const list=visible.filter(d=>active(d)&&d.path===path);
 const lanes=stages[path].map(stage=>({stage,items:list.filter(d=>d.stage===stage)}));
 const groups=new Map(members.filter(m=>!owner||owner===m.email).map(m=>[m.email,{...m,items:[]}]));
 for(const d of visible){
  if(!groups.has(d.owner))groups.set(d.owner,{email:d.owner,name:d.owner||'Aguardando vendedor',items:[]});
  groups.get(d.owner).items.push(d);
 }
 return {list,lanes,wallets:[...groups.values()],closed:visible.filter(d=>d.path===path&&!active(d))};
}
