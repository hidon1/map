// Pure search helpers; caller must supply only records authorized for the active account.
export function normalize(value){return String(value??'').normalize('NFKC').toLowerCase().replace(/[\u0591-\u05c7]/g,'').trim();}
export function searchDocuments(docs,{query='',from='',to='',min=null,max=null,kind='',offset=0,limit=50}={}){
 const terms=normalize(query).split(/\s+/).filter(Boolean);
 const matches=[];let unindexed=0;
 for(const doc of docs||[]){
  if(!doc.extractedText)unindexed++;
  if(from&&(!doc.date||doc.date<from)||to&&(!doc.date||doc.date>to)||min!=null&&(doc.amount==null||Number(doc.amount)<min)||max!=null&&(doc.amount==null||Number(doc.amount)>max)||kind&&!normalize(doc.kind).includes(normalize(kind)))continue;
  const hay=normalize([doc.name,doc.number,doc.filename,doc.supplier,doc.customer,doc.kind,doc.extractedText].join(' '));
  if(terms.every(t=>hay.includes(t)))matches.push(doc);
 }
 const start=Math.max(0,Math.floor(Number(offset)||0)),size=Math.min(200,Math.max(1,Math.floor(Number(limit)||50)));
 return {total:matches.length,unindexed,rows:matches.slice(start,start+size),nextOffset:start+size<matches.length?start+size:null};
}
export async function contentHash(bytes){const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');}
