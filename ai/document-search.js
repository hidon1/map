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

const fields=['id','name','kind','date','number','amount','customer','supplier','filename','mime','storagePath','extractedText'];
export function buildDocumentIndex(docs,previous=[],now=new Date().toISOString()){
 const old=new Map(previous.map(d=>[d.id,d]));
 return (docs||[]).filter(d=>d.id).map(d=>{
  const row=Object.fromEntries(fields.filter(k=>d[k]!=null).map(k=>[k,d[k]]));
  const before=old.get(d.id);
  const changed=!before||fields.some(k=>before[k]!==row[k]);
  return {...row,uploadedAt:before?.uploadedAt||d.uploadedAt||null,updatedAt:changed?now:before.updatedAt||null,indexedAt:before?.indexedAt||now};
 });
}
export function indexedDocuments(state){
 return buildDocumentIndex(state.docs||[],state.documentIndex||[]);
}
export function findIndexedDocuments(state,p){
 const norm=normalize,has=(v,q)=>!q||norm(v).includes(norm(q));
 const index=indexedDocuments(state);
 const rows=index.filter(d=>has(d.supplier,p.supplier)&&has(d.customer,p.customer)&&has(d.kind,p.kind)&&(!p.query||has([d.name,d.number,d.filename,d.supplier,d.customer,d.extractedText].join(' '),p.query))&&(!p.from||d.date>=p.from)&&(!p.to||d.date<=p.to)&&(!p.uploadedFrom||d.uploadedAt&&d.uploadedAt.slice(0,10)>=p.uploadedFrom)&&(!p.uploadedTo||d.uploadedAt&&d.uploadedAt.slice(0,10)<=p.uploadedTo)&&(!p.updatedFrom||d.updatedAt&&d.updatedAt.slice(0,10)>=p.updatedFrom)&&(!p.updatedTo||d.updatedAt&&d.updatedAt.slice(0,10)<=p.updatedTo)&&(p.min==null||d.amount!=null&&d.amount!==''&&Number(d.amount)>=Number(p.min))&&(p.max==null||d.amount!=null&&d.amount!==''&&Number(d.amount)<=Number(p.max)));
 const originals=new Map((state.docs||[]).map(d=>[d.id,d]));
 return rows.map(d=>({...originals.get(d.id),...d}));
}
