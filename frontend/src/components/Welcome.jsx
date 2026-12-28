import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/ThemeLangContext';

export default function Welcome({onStart}) {
  const {lang} = useApp();
  const [head,desc,action]={
    en:['Find a health topic.','Search MedlinePlus articles by condition or question. Read the relevant section and check the original source.','Explore without signing in'],
    hi:['स्वास्थ्य विषय खोजें','स्थिति या सवाल से MedlinePlus के अंग्रेज़ी लेख खोजें।','बिना लॉग इन किए देखें'],
    te:['ఆరోగ్య అంశం వెతకండి','వ్యాధి నిర్ధారణ, వైద్య పరీక్షల గురించి తెలుగులో చదవండి, వినండి.','లాగిన్ లేకుండా చూడండి']
  }[lang];
  return <section className="entry">
    <span className="kicker">ArogyaMitra / {lang==='te'?'ఆరోగ్య సమాచారం':lang==='hi'?'स्वास्थ्य जानकारी':'Health information'}</span>
    <h1>{head}</h1><p>{desc}</p>
    <button className="btn-primary" onClick={onStart}>{action}<ArrowRight size={17}/></button>
  </section>;
}