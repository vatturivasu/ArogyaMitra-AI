import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Search, Mic, MicOff, Volume2, FileSearch, MapPin, Landmark, X } from 'lucide-react';
import axios from 'axios';
import { useApp } from '../context/ThemeLangContext';
import { prepare, search, sectionFor } from './topicSearch.mjs';
import './HealthLibrary.css';

const endpoint=(import.meta.env.VITE_API_URL || 'http://localhost:8000')+'/library/topics';
const labels={
  en:['Search the health library','Ask a question','Search','Browse by name','Explore topics','Tools & services'],
  te:['ఆరోగ్య గ్రంథాలయం','వ్యాధి పేరు లేదా ప్రశ్న రాయండి','వెతకండి','పేరు ప్రకారం','ఆరోగ్య అంశాలు','సేవలు'],
  hi:['स्वास्थ्य पुस्तकालय','बीमारी का नाम या सवाल लिखें','खोजें','नाम से खोजें','स्वास्थ्य विषय','सेवाएँ']
};
const featured=['Allergy','Anemia','Arthritis','Asthma','Diabetes','Heart Diseases','High Blood Pressure','Mental Health','Migraine','Nutrition','Sleep Disorders','Skin Conditions'];

export default function HealthLibrary({home=false}) {
  const {lang,t}=useApp();
  const [title,hint,go,byName,explore,tools]=labels[lang];
  const [catalog,setCatalog]=useState(null);
  const [attempt,retry]=useState(0);
  const [query,type]=useState('');
  const [submitted,submit]=useState('');
  const [article,setArticle]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [selected,select]=useState(0);
  const [letter,setLetter]=useState(home?'':'A');
  const [listening,listen]=useState(false);
  const [speechError,warn]=useState('');
  const [reading,read]=useState(false);
  const input=useRef(null);
  const mic=useRef(null);
  const output=useRef(null);
  const Voice=window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(()=>{
    const controller=new AbortController();
    axios.get(endpoint,{signal:controller.signal,timeout:50000}).then(({data})=>{
      setCatalog({date:data.date,items:prepare(data.topics)});
    }).catch(()=>{if(!controller.signal.aborted)setError('Library unavailable. Retry or visit MedlinePlus below.')});
    return ()=>controller.abort();
  },[attempt]);
  useEffect(()=>()=>{mic.current?.abort();window.speechSynthesis?.cancel()},[]);
  function dictate(){
    if(listening){mic.current?.stop();return}
    const voice=new Voice();
    mic.current=voice;
    voice.lang=lang+'-IN';
    voice.onresult=e=>type(e.results[0][0].transcript);
    voice.onerror=()=>warn('Voice input unavailable. Type your question instead.');
    voice.onend=()=>listen(false);
    warn('');listen(true);voice.start();
  }
  function stop(){window.speechSynthesis?.cancel();read(false)}
  function speak(){
    if(reading){stop();return}
    const speech=new SpeechSynthesisUtterance(section.lines.join(' '));
    speech.lang='en-US';speech.onend=()=>read(false);
    speech.onerror=()=>read(false);read(true);window.speechSynthesis.speak(speech);
  }
  const rows=catalog?.items || [];
  const matches=submitted?search(rows,submitted):[];
  const suggestions=query.trim().length>1 && query!==submitted && !busy
    ? search(rows,query).slice(0,5):[];
  const section=article?.sections[selected];
  const directory=matches.length?matches:letter?rows.filter(r=>letter==='#'?!/^[a-z]/i.test(r.title):r.title.toUpperCase().startsWith(letter)):rows.filter(r=>featured.includes(r.title));
  function clear(){
    stop();setArticle(null);submit('');type('');setError('');
  }
  async function open(row,q=row.title){
    stop();type(q);submit(q);setBusy(true);setError('');setArticle(null);
    try{
      const {data}=await axios.get(endpoint+'/'+row.id,{timeout:30000});
      select(sectionFor(q,data.sections));setArticle(data);
    }catch{setError('Could not load that article. Please try again.')}
    finally{setBusy(false);requestAnimationFrame(()=>output.current?.scrollIntoView({block:'nearest'}))}
  }
  function run(raw){
    const q=raw.trim();
    if(!catalog||busy||!q)return;
    const found=search(rows,q);
    if(found.length && (found.length===1||found[0].score===1000||(found[0].score>=500&&found[1].score<500))){
      open(found[0],q);return;
    }
    clear();type(q);submit(q);
  }
  return <div className="library">
    <header className="lib-head">
      <div className="lib-source">MedlinePlus.gov <span> / </span> {catalog?rows.length.toLocaleString('en-IN')+' topics':error?'Unavailable':'Loading catalogue…'}</div>
      <h1>{title}</h1>
      <form className="finder" onSubmit={e=>{e.preventDefault();run(query)}}>
        <Search size={21}/>
        <input ref={input} type="text" maxLength={240} placeholder={listening?t('listening'):hint} aria-label={hint}
          value={query} onChange={e=>type(e.target.value)} disabled={busy} onKeyDown={e=>{if(e.key==='Escape')clear()}}/>
        {query&&<button type="button" className="icon-btn" disabled={busy} aria-label="Clear" onClick={()=>{clear();input.current.focus()}}><X size={17}/></button>}
        {Voice&&<button type="button" className="icon-btn" aria-label={t('voicePrompt')} aria-pressed={listening} onClick={dictate} disabled={busy}>{listening?<MicOff size={19}/>:<Mic size={19}/>}</button>}
        <button className="btn-primary" disabled={!catalog||busy||!query.trim()}>{go}</button>
      </form>
      {suggestions.length>0&&<div className="predictions">{suggestions.map(r=>
        <button key={r.id} onClick={()=>open(r,query)}>{r.title}<ArrowRight size={15}/></button>)}</div>}
      {speechError&&<p>{speechError}</p>}
      <div className="examples">{['What causes asthma?','Diabetes symptoms','Migraine','Anemia','Sleep disorders'].map(q=>
        <button disabled={busy||!catalog} onClick={()=>run(q)} key={q}>{q}</button>)}</div>
    </header>
    <div className="lib-grid">
      <div className="lib-body">
        <div aria-live="polite" ref={output} className="result">
          {error&&<p role="alert">{error} {!catalog&&<button onClick={()=>{setError('');retry(attempt+1)}}>Retry</button>}</p>}
          {busy&&<p>Opening topic…</p>}
          {submitted&&!matches.length&&!article&&!busy&&<p>No match for “{submitted}”. Try a condition name in English or browse below.</p>}
          {article&&<article lang="en">
            <div className="article-top"><h2>{article.title}</h2><button onClick={clear}>Close ×</button></div>
            {!section&&<p>No matching section. Choose a heading or open the full article.</p>}
            <div className="sections">{article.sections.map((s,i)=>
              <button key={i} aria-pressed={selected===i} onClick={()=>{stop();select(i)}}>{s.heading}</button>)}</div>
            {section&&<div className="excerpt">
              <h3>{section.heading}</h3>
              {window.speechSynthesis&&<button className="reader" onClick={speak}><Volume2 size={16}/>{reading?'Stop':'Listen'}</button>}
              {section.lines.map((line,i)=><p key={i}>{line}</p>)}</div>}
            <a href={article.url} target="_blank" rel="noreferrer">Full article on MedlinePlus ↗</a>
          </article>}
        </div>
        {catalog&&<section className="directory">
          <div className="article-top"><h2>{matches.length?'Matching topics':letter?byName:explore}</h2>
            {matches.length>0&&<button disabled={busy} onClick={clear}>All topics</button>}</div>
          {!matches.length&&<div className="letters">
            {['★',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'].map(l=>
              <button key={l} aria-label={l==='★'?explore:l} aria-pressed={letter===(l==='★'?'':l)}
                onClick={()=>{clear();setLetter(l==='★'?'':l)}} disabled={busy}>{l}</button>)}
          </div>}
          {!directory.length&&<p>No entries in this group. Choose another letter.</p>}
          <div className="topicList">{directory.map(r=><button key={r.id} disabled={busy} onClick={()=>open(r,matches.length?submitted:r.title)}>{r.title}<ArrowUpRight size={15}/></button>)}</div>
        </section>}
      </div>
      <aside>
        <h2>{tools}</h2>
        {[[FileSearch,'documents','Document Lab','Ask a question about a public file'],[Landmark,'schemes',t('schemes'),'Explore sample eligibility rules'],[MapPin,'centers',t('centers'),'Find local hospitals and clinics']].map(([Icon,url,name,desc])=>
          <Link key={url} to={'/'+url}><Icon size={20}/><span>{name}<small>{desc}</small></span><ArrowRight size={16}/></Link>)}
        <section><h3>About this library</h3>
          <p>English excerpts from <a href="https://medlineplus.gov/healthtopics.html" target="_blank" rel="noreferrer">MedlinePlus</a>, US National Library of Medicine. Some Hindi and Telugu search terms are supported.</p>
          {catalog&&<small>Catalogue · {catalog.date}</small>}
        </section>
      </aside>
    </div>
    <small className="lib-note">For education only. Avoid personal details. Voice services may process audio externally. For emergencies, contact local emergency services.</small>
  </div>;
}
