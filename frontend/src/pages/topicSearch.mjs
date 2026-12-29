const aliases = {
  'దగ్గు':'cough','దగ్గు వస్తోంది':'cough','खांसी':'cough','खाँसी':'cough','అలసట':'fatigue','थकान':'fatigue','కడుపు నొప్పి':'abdominal pain','पेट दर्द':'abdominal pain','వాంతులు':'nausea and vomiting','उल्टी':'nausea and vomiting','నడుము నొప్పి':'back pain','पीठ दर्द':'back pain',
  'మధుమేహాన్ని':'diabetes','మధుమేహం':'diabetes','షుగరు':'diabetes','ఆస్తమా':'asthma','ఉబ్బసం':'asthma',
  'మైగ్రేన్':'migraine','మైగ్రేను':'migraine','माइग्रेन':'migraine','క్షయ':'tuberculosis','క్యాన్సర్':'cancer',
  'థైరాయిడ్':'thyroid','కామెర్లు':'jaundice','గుండె జబ్బులు':'heart diseases','కోవిడ్':'covid 19',
  'న్యుమోనియా':'pneumonia','చికెన్ పాక్స్':'chickenpox','కాలేయం':'liver','అలర్జీ':'allergy',
  'షుగర్':'diabetes','मधुमेह':'diabetes','डायबिटीज':'diabetes',
  'దమ్ము':'asthma','अस्थमा':'asthma','दमा':'asthma',
  'జ్వరం':'fever','बुखार':'fever','డెంగ్యూ':'dengue','डेंगू':'dengue',
  'మలేరియా':'malaria','मलेरिया':'malaria','తలనొప్పి':'headache','सिरदर्द':'headache',
  'విరేచనాలు':'diarrhea','दस्त':'diarrhea','రక్తహీనత':'anemia','एनीमिया':'anemia',
  'అధిక రక్తపోటు':'high blood pressure','उच्च रक्तचाप':'high blood pressure'
};
export function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}
export function prepare(rows) {
  return rows.map(r=>({...r, keys:[r.title,...r.aliases].map(normalize).filter(Boolean)}));
}
export function search(rows,input) {
  let original=input.toLowerCase();
  for(const [word,replacement] of Object.entries(aliases)) {
    if(original.includes(word)) original=original.replaceAll(word,' '+replacement+' ');
  }
  const q=normalize(original.replace(/\btb\b/g,'tuberculosis').replace(/diarrhoea/g,'diarrhea').replace(/anaemia/g,'anemia'));
  if(!q) return [];
  const words=q.split(' ').filter(w=>w.length>2 && !/^(the|for|with|can|how|what|does|are|and|symptoms?|causes?|treatments?|prevent|about|risk|signs|have|tell|why|from|please|common|explain|this|that|could|would|should)$/.test(w));
  return rows.map(r=>{
    let score=0;
    for(const key of r.keys){
      if(key===q) score=Math.max(score,1000);
      else if(key.length>=3 && (' '+q+' ').includes(' '+key+' ')) score=Math.max(score,500+key.length);
      else if(q.length>=3 && key.startsWith(q)) score=Math.max(score,200);
      else if(words.length && words.every(w=>(' '+key+' ').includes(' '+w+' '))) score=Math.max(score,100);
    }
    return {...r,score};
  }).filter(r=>r.score).sort((a,b)=>b.score-a.score||a.title.length-b.title.length);
}
export function sectionFor(question,sections) {
  const intents = [
    [/symptom|signs|లక్షణ|लक्षण/i,/symptom|signs/i],
    [/caus|कारण|కారణ/i,/caus/i],
    [/prevent|निवारण|बचाव|నివార/i,/prevent/i],
    [/risk/i,/risk|likely/i],[/diagnos|test|నిర్ధా|నిర్దా|గుర్తి|పరీక్ష|जाँच|जांच|निदान|पहचान/i,/diagnos|testing|tests for/i],
    [/treat|చికిత్స|इलाज/i,/treat/i],[/types/i,/types/i]
  ];
  const intent=intents.find(([pattern])=>pattern.test(question));
  return intent ? sections.findIndex(s=>intent[1].test(s.heading)) : 0;
}
