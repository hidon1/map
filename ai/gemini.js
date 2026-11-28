import {instructions} from './instructions.js';
import {execute} from './skills.js';
let session=null,history=[];
export async function ask(app,q,s,today,sessionId,prior=[]){
 session=sessionId;history=prior.slice(-30);
 const {getAI,getGenerativeModel,GoogleAIBackend}=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js');
 const model=getGenerativeModel(getAI(app,{backend:new GoogleAIBackend()}),{model:'gemini-3.5-flash-lite',systemInstruction:instructions,generationConfig:{responseMimeType:'application/json',temperature:0.3}});
 const pick=(a,keys)=> (a||[]).slice(-500).map(x=>Object.fromEntries(keys.filter(k=>x[k]!=null).map(k=>[k,typeof x[k]==='string'?x[k].slice(0,300):x[k]])));
 const snapshot={documents:pick(s.docs,['name','number','kind','date','supplier','customer','amount']),ledger:pick(s.ledger,['name','type','amount','date','category']),items:pick(s.items,['id','name','unit','type','min']),moves:pick(s.moves,['item','kind','qty','date']),metrics:pick(s.metrics,['id','name','unit','mode']),values:pick(s.values,['metric','date','value']),budgets:pick(s.budgets,['month','amount']),note:'Each collection contains at most its last 500 records; exact local tools can access all records.'};
 const result=await model.generateContent(JSON.stringify({today,history,request:q,businessSnapshot:snapshot}));
 let plan;try{plan=JSON.parse(result.response.text())}catch{ return {text:'התקבלה תשובה בפורמט לא תקין מ-Gemini (JSON). לא בוצעה פעולה ולא מדובר בהכרח במגבלת שימוש. אפשר לנסות שוב.'} }if(!plan||typeof plan!=='object'||Array.isArray(plan))return {text:'התקבלה תשובה לא תקינה. לא בוצעה פעולה.'};const out=execute(plan,s,today);
 if(session===sessionId){history.push({user:q.slice(0,4000),assistant:out.docs?{text:out.text,count:out.docs.length,documents:pick(out.docs,['name','customer','supplier','kind','date','amount']).slice(-20)}:out});history=history.slice(-12)}
 return out;
}