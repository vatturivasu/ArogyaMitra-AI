import Listen from '../components/Listen';
import {track} from '../portal';
import { useState } from 'react';
import { BookOpen, ArrowUpRight, Upload } from 'lucide-react';
import axios from 'axios';
import { useApp } from '../context/ThemeLangContext';
import './DocumentLab.css';

const server = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const sample = `Northwind Studio · Fictional campaign review

In May the Search campaign spent ₹60,000 and generated 120 orders. Its cost per order was ₹500. Search attracted returning shoppers, but impressions declined in the last week.

In May the Video campaign spent ₹40,000 and generated 100 orders. Its cost per order was ₹400. Short demonstrations performed best. The team did not measure repeat purchases for this channel.

In June the team will move ₹10,000 from Search to Video for a two-week test. Total spend will remain unchanged. The team will compare cost per order and repeat purchases before making a permanent change.`;
const prompts = ['Which campaign had a lower cost per order, and by how much?',
  'What will the team test in June?', 'What was the profit margin?'];

export default function DocumentLab() {
  const {lang} = useApp();
  const demo=lang==='te'?`నార్త్‌విండ్ స్టూడియో · కల్పిత ప్రచార నివేదిక

మే నెలలో శోధన ప్రకటనలకు ₹60,000 ఖర్చు చేసి 120 ఆర్డర్లు పొందారు. ఒక్కో ఆర్డర్ ఖర్చు ₹500.

వీడియో ప్రకటనలకు ₹40,000 ఖర్చు చేసి 100 ఆర్డర్లు పొందారు. ఒక్కో ఆర్డర్ ఖర్చు ₹400. చిన్న వీడియోలు ఎక్కువ ఫలితాలు ఇచ్చాయి.

జూన్‌లో రెండు వారాల పాటు శోధన ప్రకటనల నుంచి ₹10,000 వీడియో ప్రకటనలకు మార్చనున్నారు. మొత్తం ఖర్చు మారదు. ఒక్కో ఆర్డర్ ఖర్చు, పునఃకొనుగోళ్లను పోలుస్తారు.`:sample;
  const examples=lang==='te'?['ఏ ప్రచారంలో ఒక్కో ఆర్డర్ ఖర్చు తక్కువ? ఎంత తేడా?','జూన్‌లో ఏం పరీక్షిస్తారు?','లాభాల శాతం ఎంత?']:prompts;
  const [custom,setText] = useState(null);
  const text=custom??demo;
  const [name,setName] = useState('Sample campaign review');
  const [query,setQuery] = useState('');
  const [online,setOnline] = useState(false);
  const [history,setHistory] = useState([]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [follow,setFollow] = useState(false);
  function replace(value,label) {
    setText(value===demo?null:value); setName(label); setHistory([]); setQuery('');
    setOnline(false); setError(''); setFollow(false);
  }
  async function load(event) {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    setBusy(true); setError('');
    try {
      if(files.length>2)throw Error();
      const parts=[];
      for(const file of files){
      if (file.size > 2000000 || !/\.(pdf|txt|md|csv)$/i.test(file.name)) throw Error();
      const content = /\.pdf$/i.test(file.name)
        ? (await axios.post(server+'/documents/pdf',file,{
          headers:{'Content-Type':'application/pdf'},timeout:40000})).data.text
        : await file.text();
      if (!content.trim() || content.length>16000) throw Error();
      parts.push(files.length===1?content:(lang==='te'?'పత్రం ':'Document ')+(parts.length+1)+'\n'+content);
      }
      const combined=parts.join('\n\n');
      if(combined.length>16000)throw Error();
      replace(combined,files.map(f=>f.name).join(' · '));
    } catch {
      setError(lang==='te'?'ఒకటి లేదా రెండు చిన్న పత్రాలు ఎంచుకోండి. మొత్తం 16,000 అక్షరాల లోపు ఉండాలి.':'Choose one or two files, up to 16,000 characters combined. Try a short UTF-8 text file or a PDF with selectable text. The previous document is unchanged.');
    } finally { setBusy(false); }
  }
  async function ask(event) {
    event.preventDefault();
    if (busy || !text.trim() || !query.trim()) return;
    const start=performance.now();
    setBusy(true); setError('');
    try {
      const {data} = await axios.post(server+'/documents/ask',{
        question:query.trim(), document:text, online, language:lang,
        previous:follow ? history[0]?.question || '' : ''
      },{timeout:48000});
      if (!Array.isArray(data.passages)) throw Error();
      track('document',start,!online||Boolean(data.answer)||data.reason==='Gemini found insufficient evidence.',data.tokens,data.retrieval);
      setHistory([{...data, lang,question:query},...history].slice(0,6));
      setFollow(true); setQuery('');
    } catch(e) {
      track('document',start,false);
      const message=e.response?.data?.detail;
      setError(lang==='te'?'అభ్యర్థన పూర్తికాలేదు. పత్రం, ప్రశ్న, సర్వర్ తనిఖీ చేయండి.':typeof message==='string' ? message : 'Could not reach Document Lab. Check the server and document length.');
    } finally { setBusy(false); }
  }
  return <div className="lab">
    <span className="eyebrow"><BookOpen size={17}/> {lang==='te'?'పరిశోధన వేదిక':'Research workspace'}</span>
    <h1 className="heading">{lang==='te'?'పత్ర విశ్లేషణ':'Document Lab'}</h1>
    <div className="workspace">
      <aside className="panel">
        <h2>{lang==='te'?'మూల పత్రం':'Source document'}</h2>
        <p>{lang==='te'?'బహిరంగ వైద్యేతర సమాచారం మాత్రమే వాడండి. వ్యక్తిగత లేదా రహస్య వివరాలు ఇవ్వకండి.':'Use only public, non-medical material. Never include personal data or secrets.'}</p>
        <label className="upload"><Upload size={17}/> {lang==='te'?'ఒకటి లేదా రెండు పత్రాలు ఎంచుకోండి':'Choose one or two files'}
          <input type="file" multiple accept=".txt,.md,.csv,.pdf" disabled={busy} onChange={load}/>
        </label>
        <small>{lang==='te'?'TXT, MD, CSV లేదా PDF · 2 ఎంబీ · 12 పేజీలు · 16,000 అక్షరాలు. పాఠ్యం కోసం పీడీఎఫ్ సర్వర్‌కు వెళ్తుంది.':'TXT, MD, CSV or text PDF · 2 MB · 12 PDF pages · 16,000 characters. PDFs go to the server for extraction.'}</small>
        <strong>{lang==='te'?(custom===null?'నమూనా ప్రచార నివేదిక':name==='Pasted text'?'మీ పాఠ్యం':name==='New document'?'కొత్త పత్రం':name):name}</strong>
        <textarea aria-label="Source text" maxLength={16000} disabled={busy} value={text}
          placeholder={lang==="te"?"ఇక్కడ పాఠ్యాన్ని అతికించండి":"Paste a document here"} onChange={e=>replace(e.target.value,'Pasted text')}/>
        <div className="lab-actions"><button disabled={busy} onClick={()=>replace(demo,'Sample campaign review')}>{lang==='te'?'నమూనా చూడండి':'Load sample'}</button>
          <button disabled={busy} onClick={()=>replace('','New document')}>{lang==='te'?'తొలగించండి':'Clear all'}</button></div>
      </aside>
      <div className="panel">
        <h2>{lang==='te'?'పత్రంపై ప్రశ్న అడగండి':'Ask your document'}</h2>
        {text===demo && <div className="samples">{examples.map(q=><button key={q} disabled={busy}
          onClick={()=>{setQuery(q);setFollow(false)}}>{q}<ArrowUpRight size={16}/></button>)}</div>}
        <form onSubmit={ask}>
          <label className="provider"><input type="checkbox" disabled={busy} checked={online}
            onChange={e=>setOnline(e.target.checked)}/> {lang==='te'?'జెమినీతో సమాధానం పొందండి':'Generate with Gemini'}</label>
          <small>{lang==='te'?'శోధనకు పాఠ్యం సర్వర్‌కు వెళ్తుంది. జెమినీ ఎంపిక చేస్తే పత్ర భాగాలు, ప్రశ్నలు గూగుల్‌కు కూడా వెళ్తాయి.':'Search sends text to this server. Gemini mode also sends document chunks and questions to Google for embeddings and generation. Keep it off for server-only search.'}</small>
          {history.length>0 && <label className="provider"><input type="checkbox" checked={follow}
            onChange={e=>setFollow(e.target.checked)}/> {lang==='te'?'గత ప్రశ్నను జోడించండి':'Include the previous question'}</label>}
          <textarea required disabled={busy} maxLength={450} aria-label="Question" value={query}
            onChange={e=>setQuery(e.target.value)} placeholder={lang==="te"?"ప్రశ్న అడగండి లేదా సారాంశం కోరండి…":"Ask a question or request a summary…"}/>
          <button className="btn-primary" disabled={busy || !query.trim() || !text.trim()}>
            {lang==='te'?(busy?'వేచి ఉండండి…':online?'సమాధానం పొందండి':'పాఠ్యాన్ని వెతకండి'):busy?'Working…':online?'Generate answer':'Find passages'}</button>
        </form>
        <small>{lang==='te'?'సమాధాన భాష':'Answer language'} · {({en:'English',te:'తెలుగు',hi:'हिंदी'})[lang]} · {lang==='te'?'పేజీ వదిలే వరకు లేదా తొలగించే వరకు చివరి ఆరు ఫలితాలు ఉంటాయి.':'Last six results stay in this tab until you leave the page or clear them.'}</small>
        {error && <p role="alert">{error}</p>}
        <div aria-live="polite">{history.map((r,i)=><article key={history.length-i+'-'+r.question+'-'+r.ms}>
          <h3>{r.question}</h3>
          {r.answer && <><p className="generated">{r.answer}</p><Listen lang={r.lang} text={r.answer}/></>}
          {r.reason && <p>{lang==='te'?(r.reason.includes('insufficient')?'పత్రంలో తగిన ఆధారాలు లేవు.':'సమాధానం అందుబాటులో లేదు. మూల పాఠ్యాన్ని చూడండి.'):r.reason}</p>}
          <div className="stats"><b>{lang==='te'?(r.answer?'జెమినీ సమాధానం':'మూల పాఠ్యం'):r.answer?'Gemini answer':'Passages only'}</b> · {lang==='te'?(r.retrieval.includes('embeddings +')?'మిశ్రమ శోధన':r.retrieval.includes('unavailable')?'పద శోధన (ఎంబెడింగ్ అందుబాటులో లేదు)':'పద శోధన'):r.retrieval} · {r.ms} ms
            {r.tokens!=null && <> · {r.tokens} {lang==='te'?'టోకెన్లు':'generation request tokens'}</>}</div>
          {r.evidence.map((item,j)=><blockquote key={j}>“{item.quote}” <b>§{item.id}</b></blockquote>)}
          {r.answer && <small>{lang==='te'?'ఉల్లేఖనాలు మూలంలో ఉన్నాయి. అవి సమాధానానికి సరిపోతాయో తనిఖీ చేయండి.':'Quotes matched the source. Check that they support the conclusion.'}</small>}
          <details open={!r.answer && i===0}><summary>{lang==='te'?'సంబంధిత పాఠ్యం':'Retrieved passages'} ({r.passages.length})</summary>
            {r.passages.map(item=><p key={item.id}><b>§{item.id} · {item.score} {lang==='te'?'పోలిక':'similarity'}</b><br/>{item.text}</p>)}
          </details>
        </article>)}</div>
      </div>
    </div>
  </div>;
}
