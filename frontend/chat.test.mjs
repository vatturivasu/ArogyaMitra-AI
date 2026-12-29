import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare} from './src/pages/topicSearch.mjs';
import {carePassage,guard,resolve,sectionIndex} from './src/pages/chat.mjs';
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
