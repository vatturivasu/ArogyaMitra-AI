import {search,sectionFor,normalize} from './topicSearch.mjs';

const urgent=/chest (pain|pressure)|crushing chest|(?:can.?t|cannot|unable to|struggling to) breath|trouble breathing|asthma attack (?:now|right now)|difficulty breathing|shortness of breath|unconscious|severe bleeding|overdose|గుండె నొప్పి|ఛాతి నొప్పి|ఛాతీ నొప్పి|ఊపిరి ఆడ|శ్వాస తీసుకోలే|స్పృహ కోల్పో|सीने में दर्द|छाती में दर्द|सांस नहीं|साँस नहीं|बेहोश/i;
const personal=/diagnose me|do i have|what (illness|disease) (is this|do i)|prescri|dosage|what (medicine|drug)|what should i take|what can i take|which (?:inhaler|tablet)|how many puffs|how much .*take|నాకు ఏ వ్యాధి|మందు|మోతాదు|मुझे क्या बीमारी|दवाई|खुराक/i;
const measures=/\b(?:measures?|precautions?|self[ -]?care|manage(?:ment)?|what (?:can|should|do|must) (?:i|we) do|what (?:i|we) (?:have to|should|can|need to) do|what (?:do|can|should) (?:i|we) (?:have|need) to do|what to do|what steps|how (?:can|do) (?:i|we) (?:control|avoid))\b|జాగ్రత్త|చర్యలు|ఏం చేయాలి|ఏమి చేయాలి|क्या करूँ|क्या करूं|क्या करना|क्या करें|सावधान|उपाय/i;

export function carePassage(article,previous){
  // Prefer self-care sections, then prevention and general management material.
  const candidates=[];
  for(const pattern of [/self.care|manag|living with|control/i,/prevent|avoid/i,/treat/i]){
    article.sections.forEach(({heading,lines},section)=>{
      if(!pattern.test(heading))return;
      lines.forEach((s,line)=>{
        if(/\b(doses?|dosage|drugs?|medicines?|medications?|surgery)\b/i.test(s))return;
        if(/\b(avoid|limit|reduce|quit|protect|wash|exercise|healthy|stay away|action plan|treatment plan|manage|lifestyle|keep track)\b/i.test(s))
          candidates.push({section,line});
      });
    });
  }
  return candidates.find(c=>c.section!==previous?.section||c.line!==previous?.line)||candidates[0];
}
const follow=/symptom|signs?|caus|risk|diagnos|test|prevent|types|what is it|what about it|లక్షణ|కారణ|పరీక్ష|నివార|నిర్ధా|లంటే ఏమిటి|లేమిటి|लक्षण|कारण|जाँच|निदान|बचाव/i;
const simpler=/simpl|easier|plain words|shorter|సులభ|సరళ|సంక్షిప్త|आसान|सरल/i;
const more=/more detail|tell me more|explain more|more info|elaborate|మరింత|ఇంకా|వివరంగా|और बत|विस्तार/i;
export function guard(q){
  if(urgent.test(q))return 'urgent';
  if(personal.test(q))return 'personal';
  if(/treatment|medicine|cure|చికిత్స|इलाज|उपचार/i.test(q))return 'personal';
}
export function resolve(rows,q,last){
  const style=simpler.test(q)?'simpler':more.test(q)?'more':'standard';
  const care=measures.test(q);
  if(last&&!care){
    const passage=last.article.sections[last.section];
    const term=normalize(q.replace(/గురక శబ్దం|వీజింగ్|घरघराहट/g,' wheezing ')).split(' ')
      .filter(t=>t.length>=4&&!/^(what|does|this|that|mean|means|meaning|explain|about|symptom|symptoms|more|please|tell|have|signs|causes|cause|diagnosed|simple|simpler|which|their|these|those|when|could|would|with|from|called|there|they)$/.test(t));
    if(term.length&&!follow.test(q)&&!last.row.keys.some(k=>term.includes(k))){
      const line=passage?.lines.findIndex(s=>term.every(t=>(' '+normalize(s)+' ').includes(' '+t+' ')));
      if(line>=0)return {row:last.row,style,reuse:true,line};
    }
  }
  const matches=search(rows,q).filter(r=>r.score>=500);
  const row=matches[0];
  if(row){
    const nested=matches.every(r=>r.keys.some(k=>(' '+normalize(row.title)+' ').includes(' '+k+' ')));
    if(row.score<1000&&matches.length>1&&!nested)return {choices:matches.slice(0,4)};
    return {row,style,care};
  }
  if(last&&care)return {row:last.row,style,care};
  if(last&&(follow.test(q)||style!=='standard'||/translate|తెలుగులో|हिंदी में|in (telugu|hindi|english)/i.test(q))){
    return {row:last.row,style,reuse:!follow.test(q),line:follow.test(q)?undefined:last.line};
  }
  return {choices:search(rows,q).slice(0,4)};
}
export function sectionIndex(article,q,previous,plan){
  if(plan.reuse)return previous.section;
  return sectionFor(q,article.sections);
}
