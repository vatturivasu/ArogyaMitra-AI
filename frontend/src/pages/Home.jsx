import {useTranslation} from './useTranslation';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,BookOpen,MessagesSquare,Files,ChartColumn,MapPin,Landmark} from 'lucide-react';
import {useApp} from '../context/ThemeLangContext';
import {words,server,labels,paths,saved} from '../portal';

export default function Home(){
  const {lang}=useApp(),w=words(lang);
  const [count,set]=useState(null);
  useEffect(()=>{fetch(server+'/library/topics').then(r=>r.json()).then(d=>set(d.topics.length)).catch(()=>set(null))},[]);
  const missing=[...new Set([...saved('bookmarks'),...saved('recent')].filter(r=>!r[lang]).map(r=>r.id))];
  const localized=useTranslation(lang,missing);
  const cards=[
    [2,MessagesSquare,w('Explore a study or business question with Gemini.','చదువు లేదా వ్యాపారం గురించి జెమినీని అడగండి.','पढ़ाई या व्यापार के बारे में पूछें।')],
    [1,BookOpen,w('Search public health articles and listen in your language.','ఆరోగ్య వ్యాసాలను మీ భాషలో చదవండి, వినండి.','स्वास्थ्य लेख पढ़ें और सुनें।')],
    [3,Files,w('Compare public documents and check supporting quotes.','పత్రాలను పోల్చి ఆధారాలను పరిశీలించండి.','दस्तावेज़ों की तुलना करें।')],
    [4,ChartColumn,w('Inspect requests, tokens and response time.','అభ్యర్థనలు, టోకెన్లు, స్పందన సమయం చూడండి.','अनुरोध और समय देखें।')],
    [5,Landmark,w('Explore sample eligibility rules.','నమూనా అర్హత నిబంధనలు చూడండి.','पात्रता के उदाहरण देखें।')],
    [6,MapPin,w('Find clinics near you.','సమీప ఆసుపత్రులను కనుగొనండి.','नजदीकी अस्पताल खोजें।')]
  ];
  return <><span className="kicker">{w('Workspace','మీ కార్యస్థలం','कार्यक्षेत्र')}</span>
    <h1 className="heading">{w('What would you like to do?','మీరు ఏం చేయాలనుకుంటున్నారు?','आप क्या करना चाहते हैं?')}</h1>
    <div className="hub">{cards.map(([i,Icon,desc])=><Link key={i} to={paths[i]}>
      <Icon/><h2>{labels[lang][i]}</h2><p>{desc}</p>
      {i===1&&count&&<strong>{count.toLocaleString()} {w('topics','అంశాలు','विषय')}</strong>}<ArrowUpRight size={18}/></Link>)}</div>
    {['bookmarks','recent'].map((key,i)=><section className="shelf" key={key}><h2>{i?w('Recently viewed','ఇటీవల చూసినవి','हाल में देखे गए'):w('Saved topics','దాచిన అంశాలు','सहेजे गए विषय')}</h2>
      {saved(key).length?saved(key).map(r=><Link key={r.id} to={'/guidance?topic='+r.id}>{r[lang]||localized.lines?.[missing.indexOf(r.id)]||r.en}</Link>):<small>{w('No topics yet in this tab.','ఈ ట్యాబ్‌లో ఇంకా అంశాలు లేవు.','अभी कोई विषय नहीं।')}</small>}</section>)}</>;
}
