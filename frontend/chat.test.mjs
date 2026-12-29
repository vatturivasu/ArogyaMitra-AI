import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare} from './src/pages/topicSearch.mjs';
import {guard,resolve,sectionIndex} from './src/pages/chat.mjs';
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
