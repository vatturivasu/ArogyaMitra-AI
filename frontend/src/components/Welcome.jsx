import { ArrowUpRight, Languages } from 'lucide-react';
import { useApp } from '../context/ThemeLangContext';

const copy = {
  en: ['Community health','Explore health information.', 'Search the MedlinePlus health library or try prevention examples in English, Hindi and Telugu.', 'Launch demo', 'Browse health topics', 'Educational demo · Use fictional examples only'],
  hi: ['सामुदायिक स्वास्थ्य','आपकी भाषा में स्वास्थ्य जानकारी।','अंग्रेज़ी, हिंदी और तेलुगु में रोकथाम की जानकारी और WHO के स्रोत देखें।','डेमो खोलें','रोकथाम की जानकारी','शैक्षिक डेमो · केवल काल्पनिक उदाहरण दें'],
  te: ['సామాజిక ఆరోగ్యం','మీ భాషలో ఆరోగ్య సమాచారం.','తెలుగు, హిందీ, ఇంగ్లీషులో నివారణ సమాచారం మరియు WHO ఆధారాలు చూడండి.','డెమో ప్రారంభించండి','నివారణ సమాచారం','విద్యా డెమో · కల్పిత ఉదాహరణలు మాత్రమే ఉపయోగించండి']
};

export default function Welcome({onStart, guest=false}) {
  const {lang} = useApp();
  const [label,title,desc,demo,explore,note] = copy[lang];
  return <section className="welcome">
    <div className="intro">
      <span className="eyebrow"><Languages size={18}/>{label}</span>
      <h1>{title}</h1><p>{desc}</p>
      <button className="btn-primary" onClick={onStart}>{guest ? demo : explore}<ArrowUpRight size={19}/></button>
      <small>{note}</small>
    </div>
  </section>;
}