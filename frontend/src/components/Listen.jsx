import {useEffect,useRef,useState} from 'react';
import {Volume2} from 'lucide-react';
import {server,words} from '../portal';

let active;
export default function Listen({text,lang,external=false}){
  const w=words(lang);
  const [state,set]=useState('');
  const player=useRef(null);
  const version=useRef(0);
  const stop=()=>{
    version.current++;
    if(player.current){player.current.pause();player.current.removeAttribute('src');player.current=null}
    if(active===stopRef.current){window.speechSynthesis?.cancel();active=null}
    set('');
  };
  const stopRef=useRef(stop);
  useEffect(()=>{const cancel=stopRef.current;return cancel},[text,lang]);
  function start(online=false){
    if(state==='playing'){stop();return}
    active?.();active=stopRef.current;
    const id=++version.current;
    set('playing');
    const chunks=[];
    for(const word of text.split(/\s+/)){
      if(!chunks.length||chunks.at(-1).length+word.length>135)chunks.push(word);
      else chunks[chunks.length-1]+=' '+word;
    }
    const fail=()=>{if(id===version.current)set('error')};
    function play(i,remote=false){
      if(id!==version.current)return;
      if(i>=chunks.length){set('');return}
      const engine=window.speechSynthesis;
      const voice=engine?.getVoices().find(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
      if(!remote&&engine&&(voice||(!external&&engine.getVoices().length===0))){
        const u=new SpeechSynthesisUtterance(chunks[i]);
        u.lang=lang+'-IN';if(voice)u.voice=voice;
        let finished=false;
        const fallback=()=>{
          if(finished||id!==version.current)return;
          finished=true;
          engine.cancel();
          if(external)play(i,true);else fail();
        };
        const timer=setTimeout(fallback,4500);
        u.onstart=()=>clearTimeout(timer);
        u.onend=()=>{clearTimeout(timer);if(!finished){finished=true;play(i+1)}};
        u.onerror=fallback;
        try{engine.speak(u)}catch{fallback()}
      }else if(external||online){
        const a=player.current || new Audio();player.current=a;
        a.onended=()=>play(i+1,true);a.onerror=fail;
        a.src=server+'/tts?'+new URLSearchParams({lang,text:chunks[i]});
        a.play().catch(fail);
      }else fail();
    }
    play(0,online);
  }
  return <><button type="button" className="reader" onClick={()=>start()}><Volume2 size={17}/>{state==='playing'?w('Stop','ఆపండి','रोकें'):w('Listen','వినండి','सुनें')}</button>
    {state==='error'&&<small role="alert">{w('Playback failed. Check audio permissions or install a voice for this language.','శబ్దం వినిపించడం లేదు. ఆడియో అనుమతులు, తెలుగు వాయిస్ సెట్టింగులు తనిఖీ చేయండి.','आवाज़ की सेटिंग और अनुमति जाँचें।')}</small>}
    {state==='error'&&!external&&<button type="button" className="reader" onClick={()=>start(true)}>
      {w('Send this answer to Google via the server for audio','శబ్దం కోసం ఈ సమాధానాన్ని సర్వర్ ద్వారా గూగుల్‌కు పంపండి','ऑडियो के लिए उत्तर सर्वर से Google को भेजें')}
    </button>}</>;
}
