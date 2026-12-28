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
  const [text,setText] = useState(sample);
  const [name,setName] = useState('Sample campaign review');
  const [query,setQuery] = useState('');
  const [online,setOnline] = useState(false);
  const [history,setHistory] = useState([]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [follow,setFollow] = useState(false);
  function replace(value,label) {
    setText(value); setName(label); setHistory([]); setQuery('');
    setOnline(false); setError(''); setFollow(false);
  }
  async function load(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true); setError('');
    try {
      if (file.size > 2000000 || !/\.(pdf|txt|md|csv)$/i.test(file.name)) throw Error();
      const content = /\.pdf$/i.test(file.name)
        ? (await axios.post(server+'/documents/pdf',file,{
          headers:{'Content-Type':'application/pdf'},timeout:40000})).data.text
        : await file.text();
      if (!content.trim() || content.length>16000) throw Error();
      replace(content,file.name);
    } catch {
      setError('Could not load this file. Try a short UTF-8 text file or a PDF with selectable text. The previous document is unchanged.');
    } finally { setBusy(false); }
  }
  async function ask(event) {
    event.preventDefault();
    if (busy || !text.trim() || !query.trim()) return;
    setBusy(true); setError('');
    try {
      const {data} = await axios.post(server+'/documents/ask',{
        question:query.trim(), document:text, online, language:lang,
        previous:follow ? history[0]?.question || '' : ''
      },{timeout:48000});
      if (!Array.isArray(data.passages)) throw Error();
      setHistory([{...data, question:query},...history].slice(0,6));
      setFollow(true); setQuery('');
    } catch(e) {
      const message=e.response?.data?.detail;
      setError(typeof message==='string' ? message : 'Could not reach Document Lab. Check the server and document length.');
    } finally { setBusy(false); }
  }
  return <div className="lab">
    <span className="eyebrow"><BookOpen size={17}/> Research workspace</span>
    <h1 className="heading">Document Lab</h1>
    <div className="workspace">
      <aside className="panel">
        <h2>Source document</h2>
        <p>Use only public, non-medical material. Never include personal data or secrets.</p>
        <label className="upload"><Upload size={17}/> Choose file
          <input type="file" accept=".txt,.md,.csv,.pdf" disabled={busy} onChange={load}/>
        </label>
        <small>TXT, MD, CSV or text PDF · 2 MB · 12 PDF pages · 16,000 characters. PDFs go to the server for extraction.</small>
        <strong>{name}</strong>
        <textarea aria-label="Source text" maxLength={16000} disabled={busy} value={text}
          placeholder="Paste a document here" onChange={e=>replace(e.target.value,'Pasted text')}/>
        <div className="lab-actions"><button disabled={busy} onClick={()=>replace(sample,'Sample campaign review')}>Load sample</button>
          <button disabled={busy} onClick={()=>replace('','New document')}>Clear all</button></div>
      </aside>
      <div className="panel">
        <h2>Ask your document</h2>
        {text===sample && <div className="samples">{prompts.map(q=><button key={q} disabled={busy}
          onClick={()=>{setQuery(q);setFollow(false)}}>{q}<ArrowUpRight size={16}/></button>)}</div>}
        <form onSubmit={ask}>
          <label className="provider"><input type="checkbox" disabled={busy} checked={online}
            onChange={e=>setOnline(e.target.checked)}/> Generate with Gemini</label>
          <small>Search sends text to this server. Gemini mode also sends document chunks and questions to Google for embeddings and generation. Keep it off for server-only search.</small>
          {history.length>0 && <label className="provider"><input type="checkbox" checked={follow}
            onChange={e=>setFollow(e.target.checked)}/> Include the previous question</label>}
          <textarea required disabled={busy} maxLength={450} aria-label="Question" value={query}
            onChange={e=>setQuery(e.target.value)} placeholder="Ask a question or request a summary…"/>
          <button className="btn-primary" disabled={busy || !query.trim() || !text.trim()}>
            {busy?'Working…':online?'Generate answer':'Find passages'}</button>
        </form>
        <small>Answer language · {({en:'English',te:'తెలుగు',hi:'हिंदी'})[lang]} · Last six results stay in this tab until you leave the page or clear them.</small>
        {error && <p role="alert">{error}</p>}
        <div aria-live="polite">{history.map((r,i)=><article key={history.length-i+'-'+r.question+'-'+r.ms}>
          <h3>{r.question}</h3>
          {r.answer && <p className="generated">{r.answer}</p>}
          {r.reason && <p>{r.reason}</p>}
          <div className="stats"><b>{r.answer?'Gemini answer':'Passages only'}</b> · {r.retrieval} · {r.ms} ms
            {r.tokens!=null && <> · {r.tokens} generation request tokens</>}</div>
          {r.evidence.map((item,j)=><blockquote key={j}>“{item.quote}” <b>§{item.id}</b></blockquote>)}
          {r.answer && <small>Quotes matched the source. Check that they support the conclusion.</small>}
          <details open={!r.answer && i===0}><summary>Retrieved passages ({r.passages.length})</summary>
            {r.passages.map(item=><p key={item.id}><b>§{item.id} · {item.score} similarity</b><br/>{item.text}</p>)}
          </details>
        </article>)}</div>
      </div>
    </div>
  </div>;
}
