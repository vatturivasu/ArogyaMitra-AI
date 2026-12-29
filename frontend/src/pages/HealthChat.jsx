import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {server,words} from '../portal';
import {prepare} from './topicSearch.mjs';
import {guard,resolve,selectPassage,replyLanguage} from './chat.mjs';
import Listen from '../components/Listen';

export function useHealthChat(selectedLanguage){
  const [turns,setTurns]=useState([]),[busy,wait]=useState(false);
  const controller=useRef(null),last=useRef(null),index=useRef(null),seq=useRef(0);
  useEffect(()=>()=>controller.current?.abort(),[]);
  function reset(){
    controller.current?.abort();controller.current=null;
    last.current=null;setTurns([]);wait(false);
  }
  async function ask(raw,choice,original){
    const q=(original||raw).trim();
    const lang=replyLanguage(q,selectedLanguage);
    if(!q||controller.current)return;
    const c=new AbortController(),signal=c.signal;
    controller.current=c;
    const id=++seq.current,w=words(lang);
    const done=data=>{
      if(!signal.aborted)setTurns(items=>items.map(t=>t.id===id?{...t,...data}:t));
    };
    setTurns(items=>[...items.slice(-29),{id,q:raw.trim(),lang}]);wait(true);
    const opts={signal,timeout:35000};
    try{
      const block=guard(q);
      if(block){
        last.current=null;
        return done(block==='urgent'?{urgent:true,answer:w('If this is happening now, seek emergency help immediately. In India, call 112. Do not wait for chat.','ఇది ఇప్పుడు జరుగుతుంటే వెంటనే అత్యవసర సహాయం పొందండి. భారతదేశంలో 112కు కాల్ చేయండి. చాట్ కోసం వేచి ఉండకండి.','अगर यह अभी हो रहा है तो तुरंत आपात सहायता लें। भारत में 112 पर कॉल करें। चैट का इंतज़ार न करें।')}:
          {answer:w('I can explain a health topic, but a clinician needs to assess your symptoms and advise on treatment. Which symptom or condition would you like to understand?','వ్యక్తిగత నిర్ధారణ, చికిత్స కోసం వైద్యుడిని సంప్రదించండి. ఏ లక్షణం లేదా వ్యాధి గురించి తెలుసుకోవాలి?','निदान और इलाज के लिए डॉक्टर से मिलें। आप किस लक्षण या बीमारी के बारे में जानना चाहते हैं?')});
      }
      if(!index.current)index.current=prepare((await axios.get(server+'/library/topics',opts)).data.topics);
      const prev=last.current;
      const plan=resolve(index.current,q,prev,choice);
      if(!plan.row){
        if(prev&&!plan.choices.length){
          const topic=prev.row.title;
          return done({answer:w(
            'Are you asking about '+topic+'? Try symptoms, causes or precautions, or name a different condition.',
            topic+' గురించి అడుగుతున్నారా? లక్షణాలు, కారణాలు లేదా జాగ్రత్తలు అడగండి. మరో వ్యాధి అయితే దాని పేరు చెప్పండి.',
            'क्या आप '+topic+' के बारे में पूछ रहे हैं? लक्षण, कारण या सावधानियाँ पूछें या दूसरी बीमारी का नाम बताएं।')});
        }
        return done({choices:plan.choices,answer:plan.choices.length?w('Which topic do you mean?','ఏ అంశం గురించి అడుగుతున్నారు?','आपका मतलब कौन सा विषय है?'):
          w('I couldn’t match that to a source. Try one symptom or condition, such as cough, fever or asthma.','సరైన సమాచారం దొరకలేదు. దగ్గు, జ్వరం లేదా ఆస్తమా వంటి ఒక అంశం అడగండి.','मिलता हुआ स्रोत नहीं मिला। खाँसी, बुखार या अस्थमा जैसे एक विषय के बारे में पूछें।')});
      }
      const {row,style}=plan;
      const article=prev?.row.id===row.id?prev.article:(await axios.get(server+'/library/topics/'+row.id,opts)).data;
      const same=prev?.row.id===row.id;
      const previous=same?prev.previous:prev?.row;
      const {section,line}=selectPassage(article,q,same?prev:null,plan);
      const passage=article.sections[section];
      if(signal.aborted)return;
      const source={title:article.title,url:article.url};
      if(!passage){
        if(!same)last.current={article,row,previous,section:-1};
        return done({...source,answer:w('I couldn’t find a passage that answers that question in this article. Check the source below or try a more specific question.','ఈ ప్రశ్నకు ప్రత్యేక విభాగం లేదు. మూల వ్యాసం చూడండి లేదా మరో అంశం అడగండి.','इस सवाल पर अलग अनुभाग नहीं है। मूल लेख देखें या दूसरा विषय पूछें।')});
      }
      last.current={article,row,section,line,previous,care:plan.care};
      // For care requests show published evidence directly, never generated treatment advice.
      if(!plan.care){
        try{
          const {data}=await axios.post(server+'/library/explain',{topic:row.id,section,style,language:lang,line},opts);
          if(!data.answer||!data.quote)throw Error();
          return done({...source,answer:data.answer,quote:data.quote,ai:true});
        }catch{/* Fall through to the source excerpt. */}
      }
      if(signal.aborted)return;
      let lines=passage.lines,readLang='en';
      if(lang!=='en'){
        try{
          const {data}=await axios.post(server+'/library/translate',{ids:[row.id],section,language:lang},opts);
          const translated=data.strings.slice(1+article.sections.length);
          if(translated.length===lines.length){lines=translated;readLang=lang}
        }catch{/* Keep the original when translation is unavailable. */}
      }
      done({...source,readLang,answer:lines[line]||lines.join(' '),excerpt:true,care:plan.care});
    }catch{
      done({answer:w('The library is unavailable. Please try again.','గ్రంథాలయం అందుబాటులో లేదు. మళ్లీ ప్రయత్నించండి.','पुस्तकालय उपलब्ध नहीं है। फिर प्रयास करें।'),retry:true});
    }finally{
      if(controller.current===c){controller.current=null;wait(false)}
    }
  }
  return {turns,busy,reset,ask,context:last.current};
}

export function Conversation({chat,lang}){
  const w=words(lang),feed=useRef(null);
  const {turns,ask,busy}=chat;
  useEffect(()=>{
    if(feed.current)feed.current.scrollTop=feed.current.scrollHeight;
  },[turns]);
  return <div className="conversation-home">
    <div className="chat-heading"><strong>{w('Health guide','ఆరోగ్య సహాయకుడు','स्वास्थ्य सहायक')}</strong>
      <button onClick={chat.reset}>{w('New chat','కొత్త చాట్','नई चैट')}</button></div>
    <div className="chat-feed" role="log" ref={feed} tabIndex={0} aria-label={w('Conversation','సంభాషణ','बातचीत')}>
      {turns.map((t,i)=><div key={t.id}>
        <div className="user-line" dir="auto">{t.q}</div>
        <div className={'guide-line'+(t.urgent?' urgent':'')}>
          {t.ai&&<small>{w('Gemini explanation · Check the source','జెమినీ వివరణ · మూలం చూడండి','Gemini का स्पष्टीकरण · स्रोत जाँचें')}</small>}
          {t.excerpt&&<small>{t.care?t.title+' · '+(t.readLang==='en'?'General care · Source excerpt':w('General care','సాధారణ సంరక్షణ · యంత్ర అనువాదం','सामान्य देखभाल · मशीन अनुवाद')):w('AI explanation unavailable · Source excerpt','ఏఐ వివరణ అందుబాటులో లేదు · మూల పాఠ్యం','एआई स्पष्टीकरण उपलब्ध नहीं · मूल अंश')} · {t.readLang==='en'?'English':t.readLang==='te'?'తెలుగు':'हिन्दी'}</small>}
          <p lang={t.readLang||t.lang}>{t.answer||w('Looking up the source…','సమాచారం వెతుకుతున్నాం…','स्रोत खोज रहे हैं…')}</p>
          {t.urgent&&<a href="tel:112">112 · {w('India','భారతదేశం','भारत')}</a>}
          {t.quote&&<details><summary>{w('Supporting text','ఆధార వాక్యం','स्रोत का अंश')}</summary><p lang="en">{t.quote}</p></details>}
          {t.url&&<a href={t.url} target="_blank" rel="noreferrer">MedlinePlus · {t.title} ↗</a>}
          {(t.ai||t.excerpt)&&<Listen lang={t.readLang||t.lang} text={t.answer} external/>}
          {i===turns.length-1&&t.choices?.map(r=><button className="pick" key={r.id} onClick={()=>ask(r.title,r,t.q)}>{r.title}</button>)}
          {t.retry&&<button className="pick" disabled={busy} onClick={()=>ask(t.q)}>{w('Retry','మళ్లీ ప్రయత్నించండి','फिर कोशिश करें')}</button>}
        </div>
      </div>)}
    </div>
  </div>;
}
