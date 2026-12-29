import {useEffect,useRef} from 'react';
import {useApp} from '../context/ThemeLangContext';
import {words,labels} from '../portal';
import Listen from '../components/Listen';
import {Link,useLocation} from 'react-router-dom';

export default function Tests(){
  const {state}=useLocation();
  const target=useRef(null);
  useEffect(()=>{
    if(!target.current)return;
    const frame=requestAnimationFrame(()=>target.current?.scrollIntoView({block:'center'}));
    return ()=>cancelAnimationFrame(frame);
  },[state?.guide]);
  const {lang}=useApp(),w=words(lang);
  const items=[
    ['lung-function-tests',w('Lung function','ఊపిరితిత్తుల పనితీరు','फेफड़ों की जाँच'),w('Spirometry measures how much air you breathe out and how quickly.','స్పైరోమెట్రీ పరీక్షలో మీరు ఎంత గాలిని ఎంత వేగంగా బయటకు వదులుతారో కొలుస్తారు.','स्पाइरोमेट्री में देखा जाता है कि आप कितनी हवा कितनी तेज़ी से बाहर निकालते हैं।')],
    ['diabetes-tests',w('Diabetes tests','మధుమేహ పరీక్షలు','मधुमेह की जाँच'),w('Doctors use blood tests to check glucose levels. Some tests require fasting. Ask which test is planned.','రక్తంలో గ్లూకోజ్ స్థాయిని పరీక్షిస్తారు. కొన్ని పరీక్షలకు ముందు ఉపవాసం అవసరం. ఏ పరీక్ష చేస్తారో వైద్యుడిని అడగండి.','खून में ग्लूकोज़ की जाँच होती है। कुछ जाँच खाली पेट होती हैं। डॉक्टर से जाँच का नाम पूछें।')],
    ['dengue-fever-test',w('Dengue tests','డెంగ్యూ పరీక్షలు','डेंगू की जाँच'),w('Blood tests can look for the virus or antibodies. The timing of symptoms helps doctors choose a test.','రక్త పరీక్షలో వైరస్ లేదా ప్రతిరక్షకాల కోసం చూస్తారు. లక్షణాలు ఎప్పుడు మొదలయ్యాయో బట్టి వైద్యులు పరీక్షను ఎంచుకుంటారు.','खून में वायरस या एंटीबॉडी देखी जा सकती हैं। लक्षण कब शुरू हुए इससे जाँच चुनने में मदद मिलती है।')],
    ['complete-blood-count-cbc',w('Complete blood count','పూర్తి రక్తకణాల పరీక్ష','पूर्ण रक्त गणना'),w('A CBC measures several parts of blood, including red cells, white cells and platelets.','ఈ పరీక్షలో ఎర్ర రక్తకణాలు, తెల్ల రక్తకణాలు, ప్లేట్‌లెట్ల సంఖ్యతో పాటు ఇతర వివరాలను పరిశీలిస్తారు.','इसमें लाल और सफ़ेद रक्त कोशिकाओं तथा प्लेटलेट्स समेत कई घटकों की जाँच होती है।')],
    ['how-to-prepare-for-a-lab-test',w('Before a test','పరీక్షకు ముందు','जाँच से पहले'),w('Ask about food, water and medicines. Follow the instructions from your care team.','ఆహారం, నీరు, మందుల గురించి మీ వైద్య బృందాన్ని అడిగి వారి సూచనలు పాటించండి.','भोजन, पानी और दवाओं के बारे में अपनी चिकित्सा टीम से पूछें और उनके निर्देश मानें।')],
    ['how-to-understand-your-lab-results',w('Reading a report','రిపోర్టు అర్థం చేసుకోవడం','रिपोर्ट समझना'),w('Reference ranges can vary by lab. Ask a clinician how the results fit your medical history.','ప్రయోగశాలను బట్టి ప్రామాణిక పరిధులు మారవచ్చు. మీ ఆరోగ్య చరిత్రతో కలిపి ఫలితాలను వివరించమని వైద్యుడిని అడగండి.','हर लैब की संदर्भ सीमा अलग हो सकती है। अपने स्वास्थ्य इतिहास के साथ नतीजे समझने के लिए डॉक्टर से पूछें।')]
  ];
  return <div className="care"><h1 className="heading">{labels[lang][3]}</h1>
    <p>{w('Explore common tests. Keep your personal reports private.','సాధారణ పరీక్షల గురించి తెలుసుకోండి. వ్యక్తిగత రిపోర్టులు పంచుకోవద్దు.','आम जाँच समझें। निजी रिपोर्ट साझा न करें।')}</p>
    {items.map(([slug,title,body])=><details key={slug} open={state?.guide===slug} ref={state?.guide===slug?target:null}><summary>{title}</summary><p>{body}</p>
      <Listen lang={lang} text={body} external/>
      <a href={'https://medlineplus.gov/lab-tests/'+slug+'/'} target="_blank" rel="noreferrer">MedlinePlus · {w('English source','ఆంగ్ల మూలం','अंग्रेज़ी स्रोत')} ↗</a></details>)}
    <Link to="/guidance">{labels[lang][1]} →</Link></div>;
}
