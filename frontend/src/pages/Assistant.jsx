import {useEffect,useState,useRef} from 'react';
import {Link} from 'react-router-dom';
import {useApp} from '../context/ThemeLangContext';
import {labels,words,server,track} from '../portal';
import Listen from '../components/Listen';

export default function Assistant(){
  const {lang}=useApp(),w=words(lang);
  const [input,type]=useState(''),[history,update]=useState([]),[partial,set]=useState(''),[busy,wait]=useState(false),[error,warn]=useState('');
  const ref=useRef(null);
  useEffect(()=>()=>ref.current?.abort(),[]);
  async function ask(e){
    e.preventDefault();if(!input.trim()||busy)return;
    const start=performance.now(),question=input.trim(),last=history[0];
    warn('');wait(true);set('');
    const controller=new AbortController();ref.current=controller;
    const timer=setTimeout(()=>controller.abort(),60000);
    try{
      const r=await fetch(server+'/assistant',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question,language:lang,previous:last?.question||'',reply:last?.answer.slice(0,4000)||''})});
      if(!r.ok)throw Error(String(r.status));
      const stream=r.body.getReader(),decoder=new TextDecoder();
      let pending='',answer='',done=false,tokens;
      while(true){
        const result=await stream.read();if(result.done)break;
        pending+=decoder.decode(result.value,{stream:true});
        const lines=pending.split('\n');pending=lines.pop();
        for(const line of lines){
          if(!line.trim())continue;
          const event=JSON.parse(line);if(event.error)throw Error();
          if(event.text){answer+=event.text;set(answer)}
          if(event.done){done=true;tokens=event.tokens}
        }
      }
      if(!done||!answer)throw Error();
      track('assistant',start,true,tokens);
      update([{question,answer,lang,tokens,ms:Math.round(performance.now()-start)},...history].slice(0,8));type('');
    }catch(err){
      track('assistant',start,false);
      warn(err.message==='422'?w('Use non-medical, public examples.','వైద్యేతర, బహిరంగ ఉదాహరణలు వాడండి.'):w('Request failed or stopped. Try again later.','అభ్యర్థన ఆగింది. మళ్లీ ప్రయత్నించండి.'));
    }finally{clearTimeout(timer);set('');wait(false)}
  }
  return <div className="assistant"><span className="kicker">Gemini</span><h1 className="heading">{labels[lang][2]}</h1>
    <div className="panel"><p>{w('Study and business questions only. Your message and previous exchange go to Gemini. Do not share personal or medical information.','చదువు, వ్యాపార ప్రశ్నల కోసం మాత్రమే. మీ సందేశం, గత ప్రశ్న, సమాధానం జెమినీకి వెళ్తాయి. వ్యక్తిగత లేదా వైద్య వివరాలు ఇవ్వకండి.','पढ़ाई और व्यापार के लिए। निजी या चिकित्सा जानकारी न भेजें। पिछला संवाद भी Gemini को जाएगा।')}</p>
    <Link to="/documents">{labels[lang][3]} ↗</Link> · <Link to="/guidance">{labels[lang][1]} ↗</Link>
    <div className="samples">{[w('Explain SQL joins with a shop example','దుకాణం ఉదాహరణతో SQL జాయిన్లు వివరించండి'),w('How do I compare two ad campaigns?','రెండు ప్రకటనల ఫలితాలను ఎలా పోల్చాలి?')].map(q=><button key={q} disabled={busy} onClick={()=>type(q)}>{q}</button>)}</div>
    <form onSubmit={ask}><textarea disabled={busy} maxLength={800} value={input} onChange={e=>type(e.target.value)} aria-label={labels[lang][2]} placeholder={w('Ask a question…','మీ ప్రశ్న రాయండి…','प्रश्न लिखें…')}/>
    <div className="lab-actions">{busy?<button type="button" onClick={()=>ref.current?.abort()}>{w('Stop','ఆపండి','रोकें')}</button>:<button className="btn-primary" disabled={!input.trim()}>{w('Ask Gemini','జెమినీని అడగండి','Gemini से पूछें')}</button>}
    <button type="button" disabled={busy} onClick={()=>{update([]);type('');warn('')}}>{w('Clear chat','సంభాషణ తొలగించండి','हटाएँ')}</button></div></form>
    {busy&&<p className="reply">{partial||w('Waiting for Gemini…','స్పందన కోసం వేచి ఉండండి…')}</p>}
    {error&&<p role="alert">{error}</p>}
    {history.map((r,i)=><section className="shelf" key={r.ms+'-'+i}><h3>{r.question}</h3><p className="reply" lang={r.lang}>{r.answer}</p>
      <small>Gemini · {r.ms} ms · {r.tokens??'—'} {w('tokens','టోకెన్లు','टोकन')}</small><Listen lang={r.lang} text={r.answer}/></section>)}</div></div>;
}
