import { useEffect, useState } from 'react';
import { BookOpen, Search, ArrowUpRight } from 'lucide-react';
import axios from 'axios';
import { useApp } from '../context/ThemeLangContext';
import { prepare, search, sectionFor } from './topicSearch.mjs';
import './HealthLibrary.css';

const endpoint = (import.meta.env.VITE_API_URL || 'http://localhost:8000')+'/library/topics';
const source='https://medlineplus.gov/healthtopics.html';
const labels={
  en:['Health library','Explore a health topic','Search','What causes asthma?','All topics','Prevention demo'],
  te:['ఆరోగ్య గ్రంథాలయం','ఆరోగ్య అంశం గురించి అడగండి','వెతకండి','మధుమేహం లక్షణాలు ఏమిటి?','అన్ని అంశాలు','నివారణ డెమో'],
  hi:['स्वास्थ्य पुस्तकालय','स्वास्थ्य विषय खोजें','खोजें','अस्थमा के लक्षण क्या हैं?','सभी विषय','रोकथाम डेमो']
};

export default function HealthLibrary({children}) {
  const {lang}=useApp();
  const [title,heading,go,example,all,demo]=labels[lang];
  const [mode,setMode]=useState('library');
  const [catalog,setCatalog]=useState(null);
  const [attempt,retry]=useState(0);
  const [query,type]=useState('');
  const [submitted,setSubmitted]=useState('');
  const [article,setArticle]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [selected,select]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    axios.get(endpoint,{signal:controller.signal,timeout:50000}).then(({data})=>{
      setCatalog({date:data.date,items:prepare(data.topics)});
    }).catch(()=>{if(!controller.signal.aborted) setError('The library could not load. Try again or open MedlinePlus.')});
    return ()=>controller.abort();
  },[attempt]);

  const matches=submitted && catalog ? search(catalog.items,submitted) : [];
  async function open(row,q) {
    setBusy(true);setError('');setArticle(null);
    try {
      const {data}=await axios.get(endpoint+'/'+row.id,{timeout:30000});
      select(sectionFor(q,data.sections));setArticle(data);
    } catch {setError('Could not load that topic. Try again.')}
    finally {setBusy(false)}
  }
  function run(raw) {
    if(!catalog || busy) return;
    const q=raw.trim();
    type(q);setSubmitted(q);setError('');setArticle(null);
    const found=search(catalog.items,q);
    if(found.length && (found.length===1 || found[0].score===1000 || (found[0].score>=500 && found[1].score<500))){
      open(found[0],q);
    }
  }
  const rows=catalog?.items || [];
  const [letter,setLetter]=useState('A');
  const section=article?.sections[selected];
  const directory=matches.length?matches:rows.filter(r=>letter==='#'?!/^[a-z]/i.test(r.title):r.title.toUpperCase().startsWith(letter));
  return <>
    <nav className="libraryTabs" aria-label="Health guidance">
      <button aria-pressed={mode==='library'} onClick={()=>setMode('library')}>{title}</button>
      <button aria-pressed={mode==='demo'} onClick={()=>setMode('demo')}>{demo}</button>
    </nav>
    {mode==='demo'?children:<div className="library">
      <section className="libraryHero">
        <span className="eyebrow"><BookOpen size={17}/>MedlinePlus.gov {catalog && ' · '+rows.length.toLocaleString('en-IN')+' topics'}</span>
        <h1>{heading}</h1>
        <form onSubmit={e=>{e.preventDefault();run(query)}}>
          <input maxLength={240} aria-label={heading} placeholder={example} value={query} onChange={e=>type(e.target.value)}/>
          <button className="btn-primary" disabled={busy||!catalog||!query.trim()}><Search size={18}/>{go}</button>
        </form>
        <div className="suggestions">{[example,'Diabetes symptoms','High blood pressure','Migraine','Anemia'].map(q=>
          <button key={q} disabled={!catalog||busy} onClick={()=>run(q)}>{q}</button>)}</div>
        <small>English sources · Search by condition or general question. Some Hindi and Telugu names are supported.
          The server receives the selected topic ID. Leave out personal details.</small>
      </section>
      <p className="libraryNote">General educational information only. For diagnosis or personal treatment, consult a clinician. For emergencies, contact local emergency services.</p>
      <div aria-live="polite">
        {!catalog&&!error&&<p>Loading the MedlinePlus catalogue…</p>}
        {error&&<p role="alert">{error} {!catalog&&<button className="btn-primary" onClick={()=>{setError('');retry(attempt+1)}}>Retry</button>}</p>}
        {busy&&<p>Opening topic…</p>}
        {submitted&&!matches.length&&<p className="panel">No matching source for “{submitted}”. Try an English topic name or browse the directory below.</p>}
        {article&&<article className="panel" lang="en">
          <span className="eyebrow">MedlinePlus · English excerpt</span>
          <h2>{article.title}</h2>
          {!section&&<p>No exact section matched your question. Choose a heading below or open the full article.</p>}
          <div className="suggestions">{article.sections.map((s,i)=>
            <button key={i} aria-pressed={selected===i} onClick={()=>select(i)}>{s.heading}</button>)}</div>
          {section&&<div className="excerpt"><h3>{section.heading}</h3>
            {section.lines.map((line,i)=><p key={i}>{line}</p>)}</div>}
          <a href={article.url} target="_blank" rel="noreferrer">Read the full MedlinePlus article ↗</a>
        </article>}
      </div>
      {catalog&&<section className="panel directory">
        <h2>{matches.length?'Matching topics · '+matches.length:all}</h2>
        {matches.length>0?<button onClick={()=>run('')} disabled={busy}>{all} ↗</button>:
        <div className="suggestions">{'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('').map(l=>
          <button key={l} aria-pressed={letter===l} onClick={()=>setLetter(l)}>{l}</button>)}</div>}
        {!directory.length&&<p>No titles in this group. Choose another letter.</p>}
        <div className="topicList">{directory
          .map(r=><button disabled={busy} key={r.id} onClick={()=>{if(!matches.length){type(r.title);setSubmitted(r.title);open(r,r.title)}else open(r,submitted);
            document.querySelector('.libraryNote')?.scrollIntoView({block:'start'});}}>{r.title}<ArrowUpRight size={15}/></button>)}</div>
      </section>}
      <small>Source · <a href={source} target="_blank" rel="noreferrer">MedlinePlus.gov</a> · US National Library of Medicine {catalog&&' · Catalogue '+catalog.date}</small>
    </div>}
  </>;
}
