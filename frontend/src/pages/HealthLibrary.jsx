import {teluguGuides} from './teluguGuides';
import { useEffect, useRef, useState } from 'react';
import Listen from '../components/Listen';
import {useTranslation} from './useTranslation';
import {words,saved,remember,labels as nav} from '../portal';
import { Link,useLocation } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Search, Mic, MicOff, FileSearch, MapPin, Landmark, X } from 'lucide-react';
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

export default function HealthLibrary({diagnosis=false}) {
  const {lang,t}=useApp();
  const [title,defaultHint,go,byName,explore,tools]=labels[lang];
  const hint=diagnosis?words(lang)('Condition name','వ్యాధి పేరు','बीमारी का नाम'):defaultHint;
  const [catalog,setCatalog]=useState(null);
  const [attempt,retry]=useState(0);
  const {state}=useLocation();
  const question=state?.question||'';
  const [query,type]=useState(question);
  const [submitted,submit]=useState('');
  const [article,setArticle]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [selected,select]=useState(0);
  const [browse,setBrowse]=useState(false);
  const [letter,setLetter]=useState(state?.letter||'');
  const [listening,listen]=useState(false);
  const [speechError,warn]=useState('');
  const w=words(lang);
  const [source,showSource]=useState(false);
  const [marks,mark]=useState(()=>saved('bookmarks'));
  const [topic,setTopic]=useState(null);
  const [initial]=useState(()=>new URLSearchParams(window.location.search).get('topic'));
  const input=useRef(null);
  const mic=useRef(null);
  const output=useRef(null);
  const Voice=window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(()=>{
    const controller=new AbortController();
    axios.get(endpoint,{signal:controller.signal,timeout:50000}).then(({data})=>{
      const items=prepare(data.topics);
      setCatalog({date:data.date,items});
      const match=items.find(r=>r.id===initial);
      const preset=diagnosis&&state?.condition&&items.find(r=>r.title===state.condition);
      if(match)open(match);
      else if(preset)open(preset,question);
      else if(question)run(question,diagnosis?items.filter(r=>r.diagnosis!==false):items);
    }).catch(()=>{if(!controller.signal.aborted)setError(w('Library unavailable. Retry or visit MedlinePlus below.','గ్రంథాలయం అందుబాటులో లేదు. మళ్లీ ప్రయత్నించండి.'))});
    return ()=>controller.abort();
  },[attempt]);
  useEffect(()=>()=>{mic.current?.abort();window.speechSynthesis?.cancel()},[]);
  function dictate(){
    if(listening){mic.current?.stop();return}
    const voice=new Voice();
    mic.current=voice;
    voice.lang=lang+'-IN';
    voice.onresult=e=>type(e.results[0][0].transcript);
    voice.onerror=()=>warn(w('Voice input unavailable. Type your question instead.','మైక్రోఫోన్ అందుబాటులో లేదు. ప్రశ్న టైప్ చేయండి.'));
    voice.onend=()=>listen(false);
    warn('');listen(true);voice.start();
  }
  const all=catalog?.items || [];
  const rows=diagnosis?all.filter(r=>r.diagnosis!==false):all;
  const matches=submitted?search(rows,submitted):[];
  const suggestions=lang==="en"&&query.trim().length>1 && query!==submitted && !busy
    ? search(rows,query).slice(0,5):[];
  
  const directory=matches.length?matches:diagnosis&&(!browse||submitted)?[]:letter?rows.filter(r=>letter==='#'?!/^[a-z]/i.test(r.title):r.title.toUpperCase().startsWith(letter)):rows.filter(r=>featured.includes(r.title));
  const titles=useTranslation(lang,article||busy?[]:directory.map(r=>r.id));
  const translated=useTranslation(source?'en':lang,topic&&selected>=0?[topic]:[],Math.max(0,selected));
  const strings=translated.lines;
  const active=article && strings ? {...article,title:strings[0],sections:article.sections.map((s,i)=>({
    heading:strings[i+1],lines:i===selected?strings.slice(1+article.sections.length):s.lines
  }))}:article;
  const guide=diagnosis&&lang==='te'&&!source&&selected>=0&&article
    ?teluguGuides.get(article.url.split('/').pop().replace(/\.html$/,'')):null;
  const section=active?.sections[selected];
  const marked=marks.some(r=>r.id===topic);
  useEffect(()=>{
    if(topic&&(strings||guide))remember({id:topic,en:article.title,[lang]:strings?.[0]||guide[0]});
  },[topic,strings,article,lang,guide]);
  function bookmark(){
    const next=marked?marks.filter(r=>r.id!==topic):[{id:topic,en:article.title,[lang]:guide?.[0]||active.title},...marks];
    sessionStorage.setItem('bookmarks',JSON.stringify(next));mark(next);
  }
  useEffect(()=>showSource(false),[lang]);
  function clear(){
    showSource(false);setTopic(null);setArticle(null);submit('');type('');setError('');
  }
  async function open(row,q=row.title){
    showSource(false);setTopic(null);type(q===row.title&&lang!=='en'?'':q);submit(q);setBusy(true);setError('');setArticle(null);
    try{
      const {data}=await axios.get(endpoint+'/'+row.id,{timeout:30000});
      select(sectionFor(diagnosis?'diagnosis':q,data.sections));setArticle(data);setTopic(row.id);
      remember({id:row.id,en:row.title});
    }catch{setError(w('Could not load that article. Please try again.','వ్యాసం తెరవలేదు. మళ్లీ ప్రయత్నించండి.'))}
    finally{setBusy(false);requestAnimationFrame(()=>output.current?.scrollIntoView({block:'nearest'}))}
  }
  function run(raw,items=rows){
    const q=raw.trim();
    if(!items.length||busy||!q)return;
    const localIndex=titles.lines?.findIndex(v=>v.trim()===q);
    if(localIndex>=0&&directory[localIndex]){open(directory[localIndex],q);return}
    const found=search(items,q);
    if(found.length && (found.length===1||found[0].score===1000||(found[0].score>=500&&found[1].score<500))){
      open(found[0],q);return;
    }
    clear();type(q);submit(q);
  }
  return <div className="library">
    <header className="lib-head">
      <div className="lib-source">MedlinePlus.gov <span> / </span> {catalog?rows.length.toLocaleString('en-IN')+' '+w('topics','అంశాలు','विषय'):error?w('Unavailable','అందుబాటులో లేదు'):w('Loading catalogue…','అంశాలు తెస్తున్నాం…')}</div>
      <h1>{diagnosis?w('How do doctors diagnose a condition?','వైద్యులు వ్యాధిని ఎలా నిర్ధారిస్తారు?','डॉक्टर बीमारी का निदान कैसे करते हैं?'):title}</h1>
      {diagnosis&&<p className="diagnosis-note">{w('Enter a condition name. This guide explains published diagnostic methods. It cannot tell you which illness you have. Keep personal details private.','వ్యాధి పేరు రాయండి. వైద్యులు చేసే పరీక్షలు, నిర్ధారణ పద్ధతులను ఇక్కడ చదవవచ్చు. మీకు ఏ వ్యాధి ఉందో ఈ సేవ నిర్ధారించదు. వ్యక్తిగత వివరాలు ఇవ్వవద్దు.','बीमारी का नाम लिखें। यहाँ जाँच के तरीकों की जानकारी मिलती है। यह आपका निदान नहीं कर सकता। निजी जानकारी न दें।')}</p>}
      <form className="finder" onSubmit={e=>{e.preventDefault();run(query)}}>
        <Search size={21}/>
        <input ref={input} type="text" maxLength={240} placeholder={listening?t('listening'):hint} aria-label={hint}
          value={query} onChange={e=>type(e.target.value)} disabled={busy} onKeyDown={e=>{if(e.key==='Escape')clear()}}/>
        {query&&<button type="button" className="icon-btn" disabled={busy} aria-label={w('Clear','తొలగించండి')} onClick={()=>{clear();input.current.focus()}}><X size={17}/></button>}
        {Voice&&<button type="button" className="icon-btn" aria-label={t('voicePrompt')} aria-pressed={listening} onClick={dictate} disabled={busy}>{listening?<MicOff size={19}/>:<Mic size={19}/>}</button>}
        <button className="btn-primary" disabled={!catalog||busy||!query.trim()}>{go}</button>
      </form>
      {suggestions.length>0&&<div className="predictions">{suggestions.map(r=>
        <button key={r.id} onClick={()=>open(r,query)}>{r.title}<ArrowRight size={15}/></button>)}</div>}
      {speechError&&<p>{speechError}</p>}
      {diagnosis&&<button className="browse-guide" disabled={busy||!catalog} aria-expanded={browse&&!article&&!submitted} onClick={()=>{
        const next=!browse||Boolean(article||submitted);
        clear();setLetter('A');setBrowse(next);
      }}>{browse&&!article&&!submitted?w('Hide list','జాబితా దాచండి','सूची छिपाएँ'):w('Browse conditions A–Z','వ్యాధుల జాబితా చూడండి (A–Z)','बीमारियों की सूची (A–Z)')}</button>}
      <div className="examples">{(diagnosis?[w('How is asthma diagnosed?','ఆస్తమాను ఎలా నిర్ధారిస్తారు?','अस्थमा की जाँच'),w('Diabetes','మధుమేహం','मधुमेह'),w('Dengue','డెంగ్యూ','डेंगू'),w('Migraine','మైగ్రేన్','माइग्रेन'),w('High blood pressure','అధిక రక్తపోటు','उच्च रक्तचाप')]:lang==='te'?['ఆస్తమా కారణాలు','మధుమేహం లక్షణాలు','తలనొప్పి','రక్తహీనత','అధిక రక్తపోటు']:lang==='hi'?['अस्थमा के कारण','मधुमेह के लक्षण','सिरदर्द','एनीमिया','उच्च रक्तचाप']:['What causes asthma?','Diabetes symptoms','Migraine','Anemia','Sleep disorders']).map(q=>
        <button disabled={busy||!catalog} onClick={()=>run(q)} key={q}>{q}</button>)}</div>
    </header>
    {diagnosis&&!submitted&&!browse&&<div className="care-guide"><Link to="/tests">{w('What does a blood test measure?','రక్త పరీక్షలో ఏమి కొలుస్తారు?','खून की जाँच में क्या मापा जाता है?')} →</Link></div>}
    <div className="lib-grid">
      <div className="lib-body">
        {diagnosis&&!submitted&&!browse&&<section className="panel"><h2>{w('Explore by condition','వ్యాధి ప్రకారం చూడండి','बीमारी के अनुसार देखें')}</h2>
          <p className="diagnosis-note">{w('Choose a condition to read the diagnosis section from MedlinePlus, hear it aloud or check the original article.','వ్యాధిని ఎంచుకుని నిర్ధారణ గురించి చదవండి, వినండి లేదా అసలు వ్యాసం చూడండి.','बीमारी चुनें और निदान की जानकारी पढ़ें, सुनें या मूल लेख देखें।')}</p>
          <button className="btn-primary" disabled={!catalog} onClick={()=>{clear();setLetter('A');setBrowse(true)}}>{w('Browse A–Z','జాబితా చూడండి','सूची देखें')} <ArrowRight size={17}/></button></section>}
        <div aria-live="polite" ref={output} className="result">
          {error&&<p role="alert">{error} {!catalog&&<button onClick={()=>{setError('');retry(attempt+1)}}>{w('Retry','మళ్లీ ప్రయత్నించండి')}</button>}</p>}
          {busy&&<p>{w('Opening topic…','అంశం తెరుస్తున్నాం…')}</p>}
          {submitted&&!matches.length&&!article&&!busy&&<p>{w('No matching section. Try the English condition name or the full health library.','సరిపోయే విభాగం దొరకలేదు. ఆంగ్ల పేరు ప్రయత్నించండి లేదా ఆరోగ్య గ్రంథాలయంలో చూడండి.','संबंधित अनुभाग नहीं मिला। अंग्रेज़ी नाम या स्वास्थ्य पुस्तकालय आज़माएँ।')}</p>}
          {article&&<article lang={strings||guide?lang:'en'}>
            {lang!=='en'&&section&&<><button onClick={()=>showSource(!source)}>{source?w('Translate','తెలుగులో చూడండి','अनुवाद'):w('English original','ఆంగ్ల మూలం','अंग्रेज़ी मूल')}</button>
            {translated.pending&&<p role="status">{w('Translating…','అనువదిస్తున్నాం…','अनुवाद जारी है…')}</p>}
            {translated.failed&&<button onClick={translated.again}>{w('Translation unavailable. Retry','అనువాదం అందుబాటులో లేదు. మళ్లీ ప్రయత్నించండి','अनुवाद फिर आज़माएँ')}</button>}
            {strings&&<small>{w('Gemini translation. Check the original.','జెమినీ అనువాదం. ఆంగ్ల మూలంతో సరిపోల్చండి.','मशीन अनुवाद। मूल लेख जाँचें।')}</small>}</>}
            
            <div className="article-top"><h2>{guide?.[0]||active.title}</h2><button onClick={bookmark}>{marked?w("Unsave","తొలగించండి","हटाएँ"):w("Save","దాచండి","सहेजें")}</button><button onClick={clear}>{w("Close","మూసివేయండి","बंद करें")} ×</button></div>
            {guide&&!strings&&<div className="excerpt"><h3>నిర్ధారణ పద్ధతి · సంక్షిప్త వివరణ</h3>
              <Listen lang="te" text={guide[1]} external/><p>{guide[1]}</p></div>}
            {!section&&<p>{w('No matching section. Open the full article.','సరిపోయే విభాగం లేదు. పూర్తి వ్యాసం చూడండి.')}</p>}
            {!diagnosis&&<div className="sections">{active.sections.map((s,i)=>
              <button key={i} aria-pressed={selected===i} onClick={()=>{select(i)}}>{s.heading}</button>)}</div>}
            {section&&!translated.pending&&(!guide||strings)&&<div className="excerpt">
              <h3>{section.heading}</h3>
              {!translated.failed&&<Listen key={topic+'-'+selected+'-'+lang} text={section.lines.join(' ')} lang={strings||guide?lang:'en'} external/>}
              {section.lines.map((line,i)=><p key={i}>{line}</p>)}</div>}
            <a href={article.url} target="_blank" rel="noreferrer">{w('Full article on MedlinePlus ↗','మెడ్‌లైన్‌ప్లస్‌లో పూర్తి వ్యాసం ↗')}</a>
          </article>}
        </div>
        {catalog&&!article&&(!diagnosis||(browse&&!submitted)||matches.length>0)&&<section className="directory">
          <div className="article-top"><h2>{matches.length?w('Matching topics','సంబంధిత అంశాలు'):letter?byName:explore}</h2>
            {matches.length>0&&<button disabled={busy} onClick={clear}>{w('All topics','అన్ని అంశాలు')}</button>}</div>
          {!matches.length&&<div className="letters">
            {['★',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'].map(l=>
              <button key={l} aria-label={l==='★'?explore:l} aria-pressed={letter===(l==='★'?'':l)}
                onClick={()=>{clear();setLetter(l==='★'?'':l)}} disabled={busy}>{l}</button>)}
          </div>}
          {!directory.length&&<p>{w('No entries in this group. Choose another letter.','మరొక అక్షరం ఎంచుకోండి.')}</p>}
          {titles.pending&&<small>{w('Translating…','అనువదిస్తున్నాం…','अनुवाद जारी है…')}</small>}
          {titles.failed&&<button onClick={titles.again}>{w('Retry','అనువాదం మళ్లీ ప్రయత్నించండి','फिर कोशिश करें')}</button>}
          <div className="topicList">{directory.map((r,i)=><button key={r.id} disabled={busy} onClick={()=>open(r,matches.length?submitted:r.title)}>{titles.lines?.[i]||r.title}<ArrowUpRight size={15}/></button>)}</div>
        </section>}
      </div>
      <aside>
        <h2>{tools}</h2>
        {diagnosis&&<><Link to="/guidance"><Search size={20}/>{nav[lang][1]} →</Link></>}
        {[[FileSearch,'tests',nav[lang][3],w('Understand common tests','పరీక్షల గురించి తెలుసుకోండి','जाँच समझें')],[Landmark,'schemes',t('schemes'),w('Visit official portals','అధికారిక పోర్టల్స్ చూడండి','आधिकारिक वेबसाइट देखें')],[MapPin,'centers',t('centers'),w('Find local hospitals and clinics','దగ్గరలోని ఆసుపత్రులు చూడండి')]].map(([Icon,url,name,desc])=>
          <Link key={url} to={'/'+url}><Icon size={20}/><span>{name}<small>{desc}</small></span><ArrowRight size={16}/></Link>)}
        <section><h3>{w('About this library','ఈ గ్రంథాలయం గురించి')}</h3>
          <p><a href="https://medlineplus.gov/healthtopics.html" target="_blank" rel="noreferrer">MedlinePlus</a> · {w('Public articles. Gemini translates catalogue text only.','బహిరంగ వ్యాసాలు. జెమినీ మూల సమాచారాన్ని మాత్రమే అనువదిస్తుంది.')}</p>
          {catalog&&<small>{w('Catalogue','సూచిక')} · {catalog.date}</small>}
        </section>
      </aside>
    </div>
    <small className="lib-note">{w('For education only. Avoid personal details. Voice services may process audio externally. For emergencies, contact local emergency services.','అవగాహన కోసం మాత్రమే. వ్యక్తిగత వివరాలు ఇవ్వకండి. వాయిస్ సేవలు బాహ్యంగా శబ్దాన్ని ప్రాసెస్ చేయవచ్చు. అత్యవసర పరిస్థితుల్లో స్థానిక అత్యవసర సేవలను సంప్రదించండి.')}</small>
  </div>;
}
