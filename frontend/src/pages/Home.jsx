import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight,Search,Stethoscope,FlaskConical,MapPin,Landmark} from 'lucide-react';
import {useTranslation} from './useTranslation';
import {useApp} from '../context/ThemeLangContext';
import {words,labels,paths,saved} from '../portal';
import Scope from '../components/Scope';

export default function Home(){
  const {lang}=useApp(),w=words(lang),go=useNavigate();
  const [query,setQuery]=useState('');
  const [,refresh]=useState(0);
  const missing=[...new Set([...saved('bookmarks'),...saved('recent')].filter(r=>!r[lang]).map(r=>r.id))];
  const localized=useTranslation(lang,missing);
  const tools=[
    [2,Stethoscope,w('How doctors identify a condition','వ్యాధిని ఎలా నిర్ధారిస్తారో తెలుసుకోండి','डॉक्टर बीमारी कैसे पहचानते हैं')],
    [3,FlaskConical,w('What common tests measure','పరీక్షల్లో ఏమి కొలుస్తారో తెలుసుకోండి','आम जाँच क्या मापती हैं')],
    [4,Landmark,w('Government benefits and support','ప్రభుత్వ ప్రయోజనాలు, సహాయం','सरकारी लाभ और सहायता')],
    [5,MapPin,w('Hospitals and clinics near you','మీ దగ్గర్లోని ఆసుపత్రులు, క్లినిక్‌లు','आसपास के अस्पताल और क्लिनिक')]
  ];
  const examples=[w('Asthma','ఆస్తమా','अस्थमा'),w('Diabetes','మధుమేహం','मधुमेह'),w('Dengue','డెంగ్యూ','डेंगू'),w('Migraine','మైగ్రేన్','माइग्रेन')];
  const search=q=>go('/guidance',{state:{question:q.trim()}});
  const hint=w('Search health topics','వ్యాధి పేరు రాయండి','बीमारी का नाम लिखें');
  return <>
    <section className="mast">
      <div className="wrap">
        <Scope/>
        <div className="intro">
          <h1>{w('Health information','ఆరోగ్య సమాచారం','स्वास्थ्य जानकारी')}<br/><em>{w('in your language.','మీ భాషలో.','आपकी भाषा में।')}</em></h1>
          <form className="home-search" role="search" onSubmit={e=>{e.preventDefault();search(query)}}>
            <Search size={22}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label={hint} placeholder={hint} maxLength={240}/>
            <button>{w('Search','వెతకండి','खोजें')}<ArrowRight size={18}/></button>
          </form>
          <div className="try">{w('Try','ఉదాహరణలు','उदाहरण')}{examples.map(q=><button key={q} onClick={()=>search(q)}>{q}</button>)}</div>
        </div>
      </div>
    </section>
    <div className="wrap">
      <section className="shortcuts">{tools.map(([i,Icon,desc])=><Link key={i} to={paths[i]}>
        <Icon size={29} strokeWidth={1.7}/><ArrowRight size={19}/>
        <h2>{labels[lang][i]}</h2><p>{desc}</p>
      </Link>)}</section>
      <section className="az">
        <div><h2>{w('Health topics A–Z','ఆరోగ్య అంశాలు A–Z','स्वास्थ्य विषय A–Z')}</h2>
        <Link to="/guidance">{w('Browse library','గ్రంథాలయం చూడండి','पुस्तकालय देखें')} <ArrowRight size={17}/></Link></div>
        <div className="alphabet">{[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'].map(l=><Link key={l} to="/guidance" state={{letter:l}}>{l}</Link>)}</div>
      </section>
      {['bookmarks','recent'].map((key,i)=>saved(key).length>0&&<section className="shelf" key={key}><h2>{i?w('Recently viewed','ఇటీవల చూసినవి','हाल में देखे गए'):w('Saved topics','దాచిన అంశాలు','सहेजे गए विषय')}</h2>
        <button className="clear-shelf" onClick={()=>{sessionStorage.removeItem(key);refresh(n=>n+1)}}>{w('Clear','తొలగించండి','हटाएँ')}</button>
        {saved(key).map(r=><Link key={r.id} to={'/guidance?topic='+r.id}>{r[lang]||localized.lines?.[missing.indexOf(r.id)]||r.en}</Link>)}</section>)}
    </div>
  </>;
}
