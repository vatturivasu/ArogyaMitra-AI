import {useTranslation} from './useTranslation';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,BookOpen,Stethoscope,FlaskConical,ClipboardList,MapPin,Landmark} from 'lucide-react';
import {useApp} from '../context/ThemeLangContext';
import {words,server,labels,paths,saved} from '../portal';

export default function Home(){
  const {lang}=useApp(),w=words(lang);
  const [count,set]=useState(null);
  useEffect(()=>{fetch(server+'/library/topics').then(r=>r.json()).then(d=>set(d.topics.length)).catch(()=>set(null))},[]);
  const missing=[...new Set([...saved('bookmarks'),...saved('recent')].filter(r=>!r[lang]).map(r=>r.id))];
  const localized=useTranslation(lang,missing);
  const cards=[
    [2,Stethoscope,w('See how doctors diagnose a condition.','వైద్యులు వ్యాధిని ఎలా నిర్ధారిస్తారో తెలుసుకోండి.','जानें कि डॉक्टर बीमारी कैसे पहचानते हैं।')],
    [1,BookOpen,w('Read or listen to public health articles.','ఆరోగ్య వ్యాసాలను చదవండి లేదా వినండి.','स्वास्थ्य लेख पढ़ें या सुनें।')],
    [3,FlaskConical,w('Understand common tests and lab reports.','వైద్య పరీక్షలు, రిపోర్టుల గురించి తెలుసుకోండి.','आम जाँच और रिपोर्ट समझें।')],
    [4,ClipboardList,w('Prepare questions for your appointment.','వైద్యుడిని అడగాల్సిన ప్రశ్నలు సిద్ధం చేసుకోండి.','डॉक्टर से पूछने के लिए सवाल चुनें।')],
    [5,Landmark,w('Find official health benefit portals.','ఆరోగ్య పథకాల అధికారిక వెబ్‌సైట్లు చూడండి.','स्वास्थ्य योजना की आधिकारिक साइट देखें।')],
    [6,MapPin,w('Find clinics near you.','సమీప ఆసుపత్రులను కనుగొనండి.','नजदीकी अस्पताल खोजें।')]
  ];
  return <><span className="kicker">{w('Community health','సమాజ ఆరోగ్యం','सामुदायिक स्वास्थ्य')}</span>
    <h1 className="heading">{w('Health information in your language','మీ భాషలో ఆరోగ్య సమాచారం','आपकी भाषा में स्वास्थ्य जानकारी')}</h1>
    <div className="hub">{cards.map(([i,Icon,desc])=><Link key={i} to={paths[i]}>
      <Icon/><h2>{labels[lang][i]}</h2><p>{desc}</p>
      {i===1&&count&&<strong>{count.toLocaleString()} {w('topics','అంశాలు','विषय')}</strong>}<ArrowUpRight size={18}/></Link>)}</div>
    {['bookmarks','recent'].map((key,i)=><section className="shelf" key={key}><h2>{i?w('Recently viewed','ఇటీవల చూసినవి','हाल में देखे गए'):w('Saved topics','దాచిన అంశాలు','सहेजे गए विषय')}</h2>
      {saved(key).length?saved(key).map(r=><Link key={r.id} to={'/guidance?topic='+r.id}>{r[lang]||localized.lines?.[missing.indexOf(r.id)]||r.en}</Link>):<small>{w('No topics yet in this tab.','ఈ ట్యాబ్‌లో ఇంకా అంశాలు లేవు.','अभी कोई विषय नहीं।')}</small>}</section>)}</>;
}
