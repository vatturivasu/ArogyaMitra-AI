import {useApp} from '../context/ThemeLangContext';
import {words,labels} from '../portal';
export default function Schemes(){
  const {lang}=useApp(),w=words(lang);
  return <div className="care"><h1 className="heading">{labels[lang][4]}</h1>
    <p>{w('Confirm eligibility on the official websites. No identity or income details are needed here.','అర్హతను అధికారిక వెబ్‌సైట్లలో నిర్ధారించుకోండి. ఇక్కడ గుర్తింపు లేదా ఆదాయ వివరాలు ఇవ్వవద్దు.','पात्रता आधिकारिक वेबसाइट पर जाँचें। यहाँ पहचान या आय का विवरण न दें।')}</p>
    <section className="panel"><h2>{w('Ayushman Bharat','ఆయుష్మాన్ భారత్','आयुष्मान भारत')} · PM-JAY</h2>
      <a href="https://beneficiary.nha.gov.in/">{w('Open the beneficiary portal','లబ్ధిదారుల పోర్టల్ తెరవండి','लाभार्थी पोर्टल खोलें')} ↗</a></section>
    <section className="panel"><h2>{w('Janani Suraksha Yojana','జననీ సురక్ష యోజన','जननी सुरक्षा योजना')}</h2>
      <a href="https://www.nhm.gov.in/index1.php?lang=1&level=3&lid=309&sublinkid=841">{w('Read about support for institutional delivery','ఆసుపత్రిలో ప్రసవానికి అందే సాయం గురించి చదవండి','अस्पताल में प्रसव के लिए सहायता जानें')} ↗</a></section>
  </div>;
}
