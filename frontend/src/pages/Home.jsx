import {Conversation,useHealthChat} from './HealthChat';
import {ServiceMark} from '../components/ServiceMarks';
import {useState,useRef,useEffect} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,BookOpen,Mic,MicOff} from 'lucide-react';
import {useTranslation} from './useTranslation';
import {useApp} from '../context/ThemeLangContext';
import {words,labels,paths,saved} from '../portal';
import './Home.css';

export default function Home(){
  const {lang}=useApp(),w=words(lang),go=useNavigate();
  const [query,setQuery]=useState('');
  const [,refresh]=useState(0);
  const missing=[...new Set([...saved('bookmarks'),...saved('recent')].filter(r=>!r[lang]).map(r=>r.id))];
  const localized=useTranslation(lang,missing);
  const tools=[
    [2,w('How doctors identify a condition','వ్యాధిని ఎలా నిర్ధారిస్తారో తెలుసుకోండి','डॉक्टर बीमारी कैसे पहचानते हैं')],
    [3,w('What common tests measure','పరీక్షల్లో ఏమి కొలుస్తారో తెలుసుకోండి','आम जाँच क्या मापती हैं')],
    [4,w('Government benefits and support','ప్రభుత్వ ప్రయోజనాలు, సహాయం','सरकारी लाभ और सहायता')],
    [5,w('Hospitals and clinics near you','మీ దగ్గర్లోని ఆసుపత్రులు, క్లినిక్‌లు','आसपास के अस्पताल और क्लिनिक')]
  ];
  const [group,choose]=useState(0);
  const [speaking,setSpeaking]=useState(false);
  const [error,warn]=useState(false);
  const mic=useRef(null), field=useRef(null);
  const Voice=window.SpeechRecognition||window.webkitSpeechRecognition;
  useEffect(()=>{
    setSpeaking(false);warn(false);
    return ()=>{const current=mic.current;mic.current=null;current?.abort()};
  },[lang]);
  function dictate(){
    if(speaking){mic.current?.stop();return}
    warn(false);
    try{
      const v=mic.current=new Voice();
      v.lang=lang+'-IN';
      v.onresult=e=>{if(mic.current===v){setQuery(e.results[0][0].transcript.slice(0,240));field.current?.focus()}};
      v.onerror=()=>{if(mic.current===v)warn(true)};
      v.onend=()=>{if(mic.current===v)setSpeaking(false)};
      v.start();setSpeaking(true);
    }catch{warn(true);setSpeaking(false)}
  }
  const categories=[
    [w('Symptoms','లక్షణాలు','लक्षण'),[
      w('What are the symptoms of asthma?','ఆస్తమా లక్షణాలు ఏమిటి?','अस्थमा के लक्षण क्या हैं?'),
      w('What are the signs of diabetes?','మధుమేహం లక్షణాలు ఏమిటి?','मधुमेह के लक्षण क्या हैं?'),
      w('What are the symptoms of dengue?','డెంగ్యూ లక్షణాలు ఏమిటి?','डेंगू के लक्षण क्या हैं?')]],
    [w('Diagnosis','నిర్ధారణ','निदान'),[
      w('How is migraine diagnosed?','మైగ్రేన్ ఎలా నిర్ధారిస్తారు?','माइग्रेन की जाँच कैसे होती है?'),
      w('How is high blood pressure diagnosed?','అధిక రక్తపోటు ఎలా నిర్ధారిస్తారు?','उच्च रक्तचाप की जाँच कैसे होती है?'),
      w('How is asthma diagnosed?','ఆస్తమాను ఎలా నిర్ధారిస్తారు?','अस्थमा की जाँच कैसे होती है?')]],
    [w('Medical tests','వైద్య పరీక్షలు','चिकित्सा जाँच'),[
      w('What does a blood count measure?','పూర్తి రక్తకణాల పరీక్షలో ఏం కొలుస్తారు?','पूर्ण रक्त गणना में क्या मापते हैं?'),
      w('How do I prepare for a test?','పరీక్షకు ఎలా సిద్ధం కావాలి?','जाँच की तैयारी कैसे करूँ?'),
      w('How do I read a lab report?','రిపోర్టును ఎలా అర్థం చేసుకోవాలి?','रिपोर्ट कैसे समझें?')]]
  ];
  const examples=[w('What causes asthma?','ఆస్తమా కారణాలు ఏమిటి?','अस्थमा के कारण क्या हैं?'),w('Diabetes symptoms','మధుమేహం లక్షణాలు','मधुमेह के लक्षण'),w('Dengue tests','డెంగ్యూ పరీక్షలు','डेंगू की जाँच')];
  const chat=useHealthChat(lang);
  const active=chat.turns.length>0;
  function search(q){
    if(chat.busy||!q.trim())return;
    mic.current?.abort();mic.current=null;setSpeaking(false);warn(false);
    setQuery('');chat.ask(q);
    requestAnimationFrame(()=>field.current?.closest('.ask-area')?.scrollIntoView({block:'start'}));
  }
  const followups=[
    w('Symptoms','లక్షణాలు','लक्षण'),w('What causes it?','కారణాలు ఏమిటి?','कारण क्या हैं?'),
    w('Explain more simply','సులభంగా చెప్పండి','आसान भाषा में बताएं'),w('More details','మరింత సమాచారం','और बताएं')
  ];
  function openQuestion(q,i){
    if(group===2){
      go('/tests',{state:{guide:['complete-blood-count-cbc','how-to-prepare-for-a-lab-test','how-to-understand-your-lab-results'][i]}});
    }else if(group===1){
      go('/assistant',{state:{question:q,condition:['Migraine','High Blood Pressure','Asthma'][i]}});
    }else search(q);
  }
  const hint=active?w('Ask a follow-up or name another topic…','మరో ప్రశ్న లేదా అంశం అడగండి…','अगला सवाल या नया विषय लिखें…'):w('Ask about a condition, symptom or test…','వ్యాధి, లక్షణం లేదా పరీక్ష గురించి అడగండి…','बीमारी, लक्षण या जाँच के बारे में पूछें…');
  return <div className="health-home">
    <section className={'ask-area'+(active?' chatting':'')}>
      <svg aria-hidden="true" viewBox="0 0 1440 400" preserveAspectRatio="none">
        {Array.from({length:19},(_,i)=><path key={i} d={'M-20 '+(112+i*11)+' C 180 '+(115+i*4)+' 224 '+(419-i*5)+' 569 405 S 1110 '+(140+i*18)+' 1460 '+(72+i*10)}/>)}
      </svg>
      <div className="ask-inner">
        {active?<Conversation lang={lang} chat={{...chat,reset:()=>{chat.reset();mic.current?.abort();setQuery('');warn(false)}}}/>:<>
          <h1>{w('What’s your health question?','మీ ఆరోగ్య ప్రశ్న ఏమిటి?','आपका स्वास्थ्य से जुड़ा सवाल क्या है?')}</h1>
          <p>{w('Ask about a symptom, then ask a follow-up. Gemini explains public MedlinePlus articles.','లక్షణాల గురించి అడగండి. జెమినీ మెడ్‌లైన్‌ప్లస్ వ్యాసాలను వివరిస్తుంది.','लक्षणों पर सवाल पूछें। Gemini, MedlinePlus के लेख समझाता है।')}</p>
        </>}
        <form className="ask-box"  onSubmit={e=>{e.preventDefault();if(query.trim())search(query);else field.current.focus()}}>
          <textarea ref={field} rows={2} aria-label={hint} placeholder={speaking?w('Listening…','వింటున్నాం…','सुन रहे हैं…'):hint} maxLength={240} value={query} onChange={e=>setQuery(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form.requestSubmit()}}}/>
          <div className="ask-actions">
            <Link to="/guidance"><BookOpen size={17}/>MedlinePlus</Link>
            {Voice&&<button type="button" className="icon-btn" aria-pressed={speaking} aria-label={w('Voice input','మాట్లాడండి','बोलें')} onClick={dictate}>{speaking?<MicOff size={19}/>:<Mic size={19}/>}</button>}
            <button type="submit" disabled={chat.busy}>{w('Send','పంపండి','भेजें')} <ArrowRight size={18}/></button>
          </div>
        </form>
        {error&&<p role="alert">{w('Voice input unavailable. Type your question.','మైక్ అందుబాటులో లేదు. ప్రశ్న టైప్ చేయండి.','माइक उपलब्ध नहीं है। प्रश्न लिखें।')}</p>}
        <small className="chat-note">{w('Education only. No personal diagnosis. Avoid personal details. Voice services may process audio externally.','అవగాహన కోసం మాత్రమే. వ్యక్తిగత నిర్ధారణ చేయదు. వ్యక్తిగత వివరాలు ఇవ్వవద్దు. వాయిస్ సేవలు ఆడియోను బయట ప్రాసెస్ చేయవచ్చు.','केवल जानकारी के लिए। व्यक्तिगत निदान नहीं। निजी जानकारी साझा न करें। आवाज़ बाहरी सेवा तक जा सकती है।')}</small>
        {chat.busy?<button className="stop-chat" onClick={()=>chat.reset()}>{w('Stop and clear chat','చాట్ ఆపి తొలగించండి','चैट रोकें और मिटाएँ')}</button>:
          <div className="starters">{(active&&chat.context?followups:examples).map(q=><button key={q} onClick={()=>search(q)}>{q}</button>)}</div>}

      </div>
    </section>
    <div className="home-body">
      <section className="services-home">{tools.map(([i,desc])=><Link key={i} to={paths[i]}>
        <ServiceMark service={paths[i]}/><ArrowUpRight size={19}/>
        <h2>{labels[lang][i]}</h2><p>{desc}</p>
      </Link>)}</section>
      <section className="questions">
        <div>
          <h2>{w('Common questions','తరచూ అడిగే ప్రశ్నలు','आम सवाल')}</h2>
          <Link to="/guidance">{w('Browse library','గ్రంథాలయం','पुस्तकालय')} <ArrowRight size={16}/></Link>
        </div>
        <div className="filters">{categories.map(([name],i)=><button key={i} aria-pressed={group===i} onClick={()=>choose(i)}>{name}</button>)}</div>
        <div className="questions-list" key={group}>{categories[group][1].map((q,i)=><button key={i} onClick={()=>openQuestion(q,i)}>{q}<ArrowUpRight size={18}/></button>)}</div>
      </section>
      {['bookmarks','recent'].map((key,i)=>saved(key).length>0&&<section className="shelf" key={key}><h2>{i?w('Recently viewed','ఇటీవల చూసినవి','हाल में देखे गए'):w('Saved topics','దాచిన అంశాలు','सहेजे गए विषय')}</h2>
        <button className="clear-shelf" onClick={()=>{sessionStorage.removeItem(key);refresh(n=>n+1)}}>{w('Clear','తొలగించండి','हटाएँ')}</button>
        {saved(key).map(r=><Link key={r.id} to={'/guidance?topic='+r.id}>{r[lang]||localized.lines?.[missing.indexOf(r.id)]||r.en}</Link>)}</section>)}
    </div>
  </div>;
}
