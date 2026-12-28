import {useState} from 'react';
import {useApp} from '../context/ThemeLangContext';
import {words,labels} from '../portal';
import Listen from '../components/Listen';

export default function Visit(){
  const {lang}=useApp(),w=words(lang);
  const [chosen,set]=useState([]);
  const questions=[
    w('What might explain these symptoms?','ఈ లక్షణాలకు కారణాలు ఏమై ఉండవచ్చు?','इन लक्षणों के क्या कारण हो सकते हैं?'),
    w('Which tests could help and why?','ఏ పరీక్షలు ఉపయోగపడతాయి? ఎందుకు?','कौन सी जाँच उपयोगी होगी और क्यों?'),
    w('How should I prepare for the test?','పరీక్షకు ఎలా సిద్ధం కావాలి?','जाँच की तैयारी कैसे करूँ?'),
    w('When will the results be ready and who will explain them?','ఫలితాలు ఎప్పుడు వస్తాయి? వాటిని ఎవరు వివరిస్తారు?','रिपोर्ट कब मिलेगी और कौन समझाएगा?'),
    w('Which changes need urgent care?','ఏ మార్పులు కనిపిస్తే వెంటనే వైద్య సహాయం పొందాలి?','कौन से बदलाव होने पर तुरंत मदद लेनी चाहिए?'),
    w('When should I come back?','మళ్లీ ఎప్పుడు రావాలి?','अगली बार कब आना चाहिए?')
  ];
  return <div className="care"><h1 className="heading">{labels[lang][4]}</h1>
    <p>{w('Select questions to bring to your appointment. Selections clear when you leave.','వైద్యుడిని అడగాలనుకున్న ప్రశ్నలను ఎంచుకోండి. పేజీ వదిలితే ఎంపికలు తొలగిపోతాయి.','डॉक्टर से पूछने के सवाल चुनें। पेज छोड़ने पर चयन मिट जाएगा।')}</p>
    {questions.map((q,i)=><label className="visit" key={i}><input type="checkbox" checked={chosen.includes(i)} onChange={e=>set(e.target.checked?[...chosen,i]:chosen.filter(n=>n!==i))}/>{q}</label>)}
    {chosen.length>0&&<section className="panel"><h2>{w('My questions','నా ప్రశ్నలు','मेरे सवाल')}</h2>
      {chosen.map(i=><p key={i}>{questions[i]}</p>)}
      <Listen lang={lang} text={chosen.map(i=>questions[i]).join(' ')} />
      <button className="btn-primary" onClick={()=>window.print()}>{w('Print questions','ముద్రించండి','प्रिंट करें')}</button></section>}
  </div>;
}
