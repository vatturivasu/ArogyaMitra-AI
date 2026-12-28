import {useState} from 'react';
import {useApp} from '../context/ThemeLangContext';
import {saved,words,labels} from '../portal';
export default function Analytics(){
  const {lang}=useApp(),w=words(lang);
  const [rows,set]=useState(()=>saved('activity'));
  const success=rows.filter(r=>r.success).length;
  const stats=[[w('Requests','అభ్యర్థనలు','अनुरोध'),rows.length],[w('Succeeded','విజయవంతం','सफल'),success],[w('Failed or stopped','విఫలమైనవి లేదా ఆగినవి','असफल'),rows.length-success],[w('Reported tokens','నమోదైన టోకెన్లు','टोकन'),rows.reduce((n,r)=>n+r.tokens,0)],[w('Average time','సగటు సమయం','औसत समय'),rows.length?Math.round(rows.reduce((n,r)=>n+r.ms,0)/rows.length)+' ms':'—'],[w('Hybrid searches','మిశ్రమ శోధనలు','मिश्रित खोज'),rows.filter(r=>r.retrieval?.includes('embeddings +')).length]];
  return <><h1 className="heading">{labels[lang][4]}</h1>
    <p>{w('Last 100 Assistant and Document Lab requests in this tab, including local searches. Tokens exclude embeddings and translations.','ఈ ట్యాబ్‌లో చివరి 100 ఏఐ, పత్ర అభ్యర్థనలు. స్థానిక శోధనలు కూడా ఉన్నాయి. ఎంబెడింగ్, అనువాద టోకెన్లు మినహాయించబడ్డాయి.')}</p>
    <div className="hub">{stats.map(([k,v])=><section className="panel" key={k}><small>{k}</small><h2>{v}</h2></section>)}</div>
    <button className="btn-primary" onClick={()=>{sessionStorage.removeItem('activity');set([])}}>{w('Clear metrics','గణాంకాలు తొలగించండి','हटाएँ')}</button></>;
}
