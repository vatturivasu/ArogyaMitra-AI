import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,search,sectionFor} from './src/pages/topicSearch.mjs';
const rows=prepare(['Diabetes','Blood','High Blood Pressure','Tuberculosis','Asthma'].map(title=>({title,aliases:[]})));
test('Question, short form and translations',()=>{
  for(const [q,expected] of [['What causes asthma?','Asthma'],['high blood pressure','High Blood Pressure'],
    ['మధుమేహం లక్షణాలు','Diabetes'],['अस्थमा','Asthma'],['TB symptoms','Tuberculosis']])
    assert.equal(search(rows,q)[0].title,expected);
  assert.deepEqual(search(rows,'unlisted example'),[]);
});
test('Section matching',()=>{
  const sections=[{heading:'Overview'},{heading:'What causes asthma?'}];
  assert.equal(sectionFor('What causes asthma?',sections),1);
  assert.equal(sectionFor('Asthma symptoms',sections),-1);
});

test('Diagnosis in Telugu and Hindi opens the diagnosis section, never the overview',()=>{
  for (const q of ['ఆస్తమాను ఎలా నిర్ధారిస్తారు?', 'ఆస్తమా నిర్ధారణ','ఆస్తమా పరీక్షలు','अस्थमा की जाँच']){
    assert.equal(search(rows,q)[0].title,'Asthma');
    assert.equal(sectionFor(q,[{heading:'Overview'},{heading:'How is asthma diagnosed?'}]),1);
    assert.equal(sectionFor(q,[{heading:'Overview'}]),-1);
  }
  assert.equal(search(rows,'మధుమేహాన్ని ఎలా గుర్తిస్తారు?')[0].title,'Diabetes');
});
