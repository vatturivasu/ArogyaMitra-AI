import { Link, useNavigate } from 'react-router-dom';
import { FileText, MapPin, ArrowRight } from 'lucide-react';
import Welcome from '../components/Welcome';
import { useApp } from '../context/ThemeLangContext';

export default function Home() {
  const {t} = useApp();
  const navigate = useNavigate();
  return <>
    <Welcome onStart={() => navigate('/guidance')} />
    <Link className="service" style={{marginTop:20}} to="/documents"><span className="tile"><FileText size={25}/></span>
      <div><h2>Document Lab</h2><p>Ask questions about a sample campaign report and inspect the evidence behind each answer.</p></div><ArrowRight size={20}/></Link>
    <div className="services">
      {[[FileText,'schemes'],[MapPin,'centers']].map(([Icon,key]) =>
        <Link className="service" to={'/'+key} key={key}>
          <span className="tile"><Icon size={25}/></span>
          <div><h2>{t(key)}</h2><p>{t(key+'Desc')}</p></div>
          <ArrowRight size={20}/>
        </Link>)}
    </div>
  </>;
}