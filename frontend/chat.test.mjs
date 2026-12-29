import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare} from './src/pages/topicSearch.mjs';
import {carePassage,selectPassage,replyLanguage,guard,resolve,sectionIndex} from './src/pages/chat.mjs';
const rows=prepare(['Asthma','Dengue','Fever','Cough'].map((title,id)=>({title,id,aliases:[]})));
const article={sections:[{heading:'Symptoms',lines:['Example','Wheezing']},{heading:'Causes',lines:['Other']}]};
const last={row:rows[0],article,section:0};
test('Switch topics or follow the current article in three languages',()=>{
  for(const q of ['What causes it?','కారణాలు ఏమిటి?','कारण क्या हैं?']){
    const plan=resolve(rows,q,last);
    assert.equal(plan.row.title,'Asthma');
    assert.equal(sectionIndex(article,q,last,plan),1);
  }
  assert.equal(resolve(rows,'Dengue symptoms',last).row.title,'Dengue');
  assert.equal(resolve(rows,'దగ్గు మరియు జ్వరం',last).choices.length,2);
  assert.equal(resolve(rows,'Explain more simply',last).style,'simpler');
  assert.equal(resolve(rows,'What does wheezing mean?',last).line,1);
  assert.equal(resolve(rows,'SQL',last).choices.length,0);
});
test('Urgent and personal requests take priority over matching',()=>{
  for(const q of ['I cannot breathe','ఛాతీ నొప్పి','सीने में दर्द'])assert.equal(guard(q),'urgent');
  assert.equal(guard('Do I have asthma?'),'personal');
});

test('Care questions select management evidence and keep context',()=>{
  const source={sections:[
    {heading:'What is asthma?',lines:['Definition']},
    {heading:'What are the treatments for asthma?',lines:['Discuss a treatment plan with your provider.','Ways to avoid triggers.','Medicines for relief.']}
  ]};
  const q='I have asthma what i have to do';
  const first=resolve(rows,q,null);
  assert.equal(guard(q),undefined);
  assert.equal(first.care,true);
  assert.equal(first.row.title,'Asthma');
  const prev={row:first.row,article:source,...carePassage(source)};
  assert.equal(prev.section,1);
  assert.equal(prev.line,0);
  for(const next of ['What measures I have to take','What should I do?','ఏ జాగ్రత్తలు తీసుకోవాలి?','क्या सावधानियां रखूं?']){
    const plan=resolve(rows,next,prev);
    assert.equal(plan.row.title,'Asthma');
    assert.equal(plan.care,true);
    assert.equal(carePassage(source,prev).line,1);
  }
  assert.equal(resolve(rows,'Dengue precautions',prev).row.title,'Dengue');
  assert.equal(resolve(rows,'What should I do?',null).row,undefined);
  assert.equal(carePassage(article),undefined);
  assert.equal(guard('What should I do? I have trouble breathing'),'urgent');
  assert.equal(guard('Which inhaler should I use?'),'personal');
});

test('Look beyond the last section and decline unsupported details',()=>{
  const doc={sections:[
    {heading:'Overview',lines:['Introduction']},
    {heading:'Causes',lines:['Smoke is a trigger.','Exercise can be a trigger.']},
    {heading:'Symptoms',lines:['Wheezing']},
    {heading:'Diagnosis',lines:['Spirometry measures airflow.']}
  ]};
  const prev={article:doc,row:rows[0],section:2,previous:rows[1]};
  for(const q of ['What about smoke?','పొగ','धुआं']){
    const hit=selectPassage(doc,q,prev,resolve(rows,q,prev));
    assert.equal(hit.section,1);
    assert.equal(hit.line,0);
  }
  const term='What does spirometry mean?';
  assert.equal(resolve(rows,term,prev).section,3);
  assert.equal(resolve(rows,'previous topic',prev).row.title,'Dengue');
  assert.equal(resolve(rows,'why?',prev).row,undefined);
  const q='What foods should I eat?';
  assert.equal(selectPassage(doc,q,prev,resolve(rows,q,prev)).section,-1);
  assert.equal(resolve(rows,'What about smoke?',null).row,undefined);
  assert.equal(resolve(rows,'Asthma and dengue symptoms',prev,rows[1]).row.title,'Dengue');
  assert.equal(guard('Should I stop taking it?'),'personal');
});

test('Requested language and passage survive a rephrasing request',()=>{
  const ctx={...last,line:1};
  assert.equal(replyLanguage('Explain in Telugu','en'),'te');
  assert.equal(replyLanguage('हिंदी में','en'),'hi');
  assert.equal(replyLanguage('in English','te'),'en');
  assert.equal(resolve(rows,'Explain in Telugu',ctx).line,1);
  assert.equal(resolve(rows,'Dengue symptoms',ctx).row.title,'Dengue');
});
