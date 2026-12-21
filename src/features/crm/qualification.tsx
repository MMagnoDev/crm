'use client';
import {useState} from 'react';
import {questions,examples,simulate} from '@/domain/qualification.mjs';
import './qualification.css';

export default function Qualification(){
 const [answers,set]=useState<number[]>([-1,-1,-1]);
 const result=simulate(answers);
 return <details className="qual-test panel">
  <summary>Simular qualificação <small>Critérios pendentes</small></summary>
  <p>Teste uma conversa antes de escolher o funil. As respostas ficam apenas nesta tela. Nenhuma ficha será alterada.</p>
  <div className="qual-options">{examples.map(([label,values])=>
   <button type="button" key={label as string} onClick={()=>set([...(values as number[])])}>{label as string}</button>)}</div>
  {questions.map(([prompt,...options]:string[],i:number)=><fieldset key={prompt}>
   <legend>{i+1}. {prompt}</legend>
   <div className="qual-options">{options.map((text,j)=><button type="button" key={text}
    aria-pressed={answers[i]===j} onClick={()=>set(answers.map((v,k)=>k===i?j:v))}>{text}</button>)}</div>
  </fieldset>)}
  <div aria-live="polite" className="qual-result">{result?<><strong>Resultado do teste · {result[0]}</strong>
   <p>{result[1]}</p><b>Próxima pergunta</b><p>{result[2]}</p></>:<span>{answers.filter(v=>v>=0).length} de 3 respostas · Complete as perguntas ou escolha um exemplo.</span>}</div>
  <button type="button" className="link" onClick={()=>set([-1,-1,-1])}>Limpar simulação</button>
 </details>
}
