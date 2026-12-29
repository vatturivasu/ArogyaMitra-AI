import {search,sectionFor,normalize} from './topicSearch.mjs';

const urgent=/chest (pain|pressure)|crushing chest|(?:can.?t|cannot|unable to|struggling to) breath|trouble breathing|asthma attack (?:now|right now)|difficulty breathing|shortness of breath|unconscious|severe bleeding|overdose|గుండె నొప్పి|ఛాతి నొప్పి|ఛాతీ నొప్పి|ఊపిరి ఆడ|శ్వాస తీసుకోలే|స్పృహ కోల్పో|सीने में दर्द|छाती में दर्द|सांस नहीं|साँस नहीं|बेहोश/i;
const personal=/diagnose me|do i have|what (illness|disease) (is this|do i)|prescri|dosage|what (medicine|drug)|what should i take|what can i take|what dose|how many tablets|which drug|should i (?:start|stop|increase|reduce|change|take)|can i take|which (?:inhaler|tablet)|how many puffs|how much .*take|నాకు ఏ వ్యాధి|మందు|మోతాదు|मुझे क्या बीमारी|दवाई|खुराक/i;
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
const follow=/symptom|\bsigns?\b|caus|risk|diagnos|\btests?\b|prevent|types|what is it|what about it|లక్షణ|కారణ|పరీక్ష|నివార|నిర్ధా|లంటే ఏమిటి|లేమిటి|लक्षण|कारण|जाँच|निदान|बचाव/i;
const simpler=/simpl|easier|plain words|shorter|సులభ|సరళ|సంక్షిప్త|आसान|सरल/i;
const more=/more detail|tell me more|explain more|more info|elaborate|మరింత|ఇంకా|వివరంగా|और बत|विस्तार/i;
export function guard(q){
  if(urgent.test(q))return 'urgent';
  if(personal.test(q))return 'personal';
  if(/treatment|medicine|cure|చికిత్స|इलाज|उपचार/i.test(q))return 'personal';
}
// The transcript stays in the browser. Only a public section and line ID
// are sent for explanation. Match details across the whole active article.
const facets=[
  [/trigger|worsen|flare.up|ట్రిగ్గర్|ప్రేరేప|बढ़त|ट्रिगर/i,/trigger|worsen|flare.up/i],
  [/spread|contagious|transmi|వ్యాపి|అంటు|फैल|संक्रामक/i,/spread|contagious|transmi|infected by/i],
  [/complication|long.term effects?|సమస్యలు|जटिलता/i,/complication|long.term effect/i],
  [/how long|duration|ఎన్ని రోజులు|ఎంత కాలం|कितने दिन|कितना समय/i,/lasts? (?:for )?\d|duration|days|weeks|months/i],
  [/when.*(?:doctor|hospital|help)|వైద్యు.*ఎప్పుడు|ఎప్పుడు.*డాక్టర్|कब.*डॉक्टर/i,/when.*(?:doctor|provider|help|care)|seek medical/i],
  [/food|diet|eat\b|ఆహార|తిన|खाना|आहार/i,/foods? |diet|eating/i],
  [/exercise|workout|వ్యాయామ|व्यायाम/i,/exercise|physical activity/i],
  [/pregnan|గర్భ|गर्भ/i,/pregnan/i],
  [/\b(child|kids?|children)\b|పిల్లల|बच्च/i,/children|childhood|infants?/i],
  [/smoke|smoking|పొగ|धुआं/i,/smok/i],
  [/వీజింగ్|గురక శబ్దం|घरघराहट|wheez/i,/wheez/i]
];
const languageOnly=/translate|తెలుగులో|हिंदी में|in (telugu|hindi|english)/i;
const referBack=/previous (?:topic|condition)|earlier topic|first one|మునుపటి విషయం|पिछला विषय/i;
export function replyLanguage(q,current){
  if(/in telugu|తెలుగులో|तेलुगु में/i.test(q))return 'te';
  if(/in hindi|హిందీలో|हिंदी में|हिन्दी में/i.test(q))return 'hi';
  if(/in english|ఇంగ్లీషులో|अंग्रेजी में/i.test(q))return 'en';
  return current;
}
const stop=new Set('what which why who how does did do can could should would will about with this these those mean means meaning explain have their more other there they cause causes signs symptoms symptom tell please know want need from also affect common simple simply and for the are any that happen happens'.split(' '));

function details(article,q,row,current){
  const facet=facets.find(([question])=>question.test(q));
  const titleWords=new Set(row.keys.flatMap(k=>k.split(' ')));
  const terms=normalize(q).split(' ').filter(t=>t.length>2&&!stop.has(t)&&!titleWords.has(t));
  if(!facet&&!terms.length)return;
  const relevant=s=>facet?facet[1].test(s):terms.every(t=>(' '+normalize(s)+' ').includes(' '+t+' '));
  const candidates=[];
  article.sections.forEach(({heading,lines},section)=>{
    if(relevant(heading))candidates.push({section,score:4});
    lines.forEach((s,line)=>{
      if(relevant(s))candidates.push({section,line,score:section===current?3:2});
    });
  });
  return candidates.sort((a,b)=>b.score-a.score)[0];
}

export function resolve(rows,q,last,choice){
  const style=simpler.test(q)?'simpler':more.test(q)?'more':'standard';
  const care=measures.test(q);
  const ranked=search(rows,q);
  const matches=ranked.filter(r=>r.score>=500);
  const relative=last&&/what about|\b(it|this condition|my symptoms|that condition)\b|దానితో|इसमें/i.test(q);
  const detailTopic=matches.length===1&&facets.some(([pattern])=>pattern.test(matches[0].title));
  const row=choice||(relative&&detailTopic?null:matches[0]);
  if(row){
    const nested=matches.every(r=>r.keys.some(k=>(' '+normalize(row.title)+' ').includes(' '+k+' ')));
    if(!choice&&row.score<1000&&matches.length>1&&!nested)return {choices:matches.slice(0,4)};
    return {row,style,care};
  }
  if(last){
    if(referBack.test(q)&&last.previous)return {row:last.previous,style,back:true};
    if(care)return {row:last.row,style,care};
    // Preserve the exact passage when simplifying or translating a reply.
    if(last.section>=0&&!follow.test(q)&&(style!=='standard'||languageOnly.test(q)||replyLanguage(q,null))){
      return {row:last.row,style,reuse:true,care:last.care,line:last.line};
    }
    if(follow.test(q)&&!facets.some(([pattern])=>pattern.test(q)))return {row:last.row,style};
    const hit=details(last.article,q,last.row,last.section);
    if(hit)return {row:last.row,style,reuse:hit.section===last.section,section:hit.section,line:hit.line};
    if(facets.some(([pattern])=>pattern.test(q)))return {row:last.row,style};
  }
  return {choices:ranked.slice(0,4)};
}

export function selectPassage(article,q,previous,plan){
  if(plan.back)return {section:0};
  if(plan.reuse)return {section:previous.section,line:plan.line};
  if(plan.care)return carePassage(article,previous)||{section:-1};
  if(plan.section!=null)return {section:plan.section,line:plan.line};
  const specific=facets.some(([pattern])=>pattern.test(q));
  const index=sectionFor(q,article.sections);
  if(plan.row.score===1000&&normalize(q)===normalize(plan.row.title))return {section:0};
  if(!specific&&index!==0)return {section:index};
  if(/what is it|what about it/i.test(q))return {section:0};
  const hit=details(article,q,plan.row,previous?.section);
  if(hit)return {section:hit.section,line:hit.line};
  if(specific)return {section:-1};
  if(plan.row.score===1000&&search([plan.row],q)[0]?.score===1000)return {section:0};
  // A bare condition or a definition request is a legitimate overview.
  const remainder=normalize(q).split(' ').filter(t=>t.length>2&&!stop.has(t)&&
    !plan.row.keys.some(k=>k.split(' ').includes(t))&&
    !/^(overview|define|describe|understand|information|details|hello|hey|suffering|diagnosed|english|telugu|hindi|translate|asthmatic)$/.test(t));
  return {section:remainder.length?-1:index};
}

export function sectionIndex(article,q,previous,plan){
  return selectPassage(article,q,previous,plan).section;
}
