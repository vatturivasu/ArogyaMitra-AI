import {useEffect,useState} from 'react';
import axios from 'axios';
import {server} from '../portal';

const cache=new Map();
export function useTranslation(lang,ids,section=null){
  const [entry,save]=useState({});
  const [attempt,retry]=useState(0);
  const key=JSON.stringify({language:lang,ids,section});
  const enabled=lang!=='en'&&ids.length>0;
  useEffect(()=>{
    if(!enabled)return;
    let live=true;
    if(!cache.has(key)){
      const payload=JSON.parse(key);
      const jobs=[];
      for(let i=0;i<payload.ids.length;i+=80){
        jobs.push(axios.post(server+'/library/translate',{...payload,ids:payload.ids.slice(i,i+80)},{timeout:55000}).then(r=>r.data.strings));
      }
      if(cache.size>100)cache.delete(cache.keys().next().value);
      cache.set(key,Promise.all(jobs).then(values=>values.flat()));
    }
    cache.get(key).then(lines=>{if(live)save({key,lines})}).catch(()=>{
      cache.delete(key);if(live)save({key,failed:true});
    });
    return ()=>{live=false};
  },[enabled,key,attempt]);
  const current=enabled&&entry.key===key?entry:{};
  return {...current,pending:enabled&&!current.failed&&!current.lines,again:()=>{save({});retry(a=>a+1)}};
}
