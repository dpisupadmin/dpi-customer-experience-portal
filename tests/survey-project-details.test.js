import test from 'node:test';
import assert from 'node:assert/strict';
import { formatSurveyDate, formatSubmitted } from '../lib/survey-dates.js';
import { surveyProjectUpdateArgs } from '../lib/survey-project-details.js';
import { isAllowedMethod } from '../lib/methods.js';

test('survey date is a civil date and displayed as DD-Mmm-YYYY',()=>{
  assert.equal(formatSurveyDate('2026-12-17'),'17-Dec-2026');
  assert.equal(formatSurveyDate('2026-09-01'),'01-Sep-2026');
  assert.equal(formatSurveyDate(null),'');
});
test('submission timestamp uses Malaysia time including midnight/year boundaries',()=>{
  assert.deepEqual(formatSubmitted('2026-12-16T16:00:00Z'),{date:'17-Dec-2026',time:'00:00:00'});
  assert.deepEqual(formatSubmitted('2026-12-31T18:00:00Z'),{date:'01-Jan-2027',time:'02:00:00'});
  assert.deepEqual(formatSubmitted(null),{date:'',time:''});
});
const expected={projectNo:'',crewOnSite:'',equipmentOnSite:'Client-entered ID'};
const inputs={projectNo:' DPI-2026-001 ',crewOnSite:'J. Tan\nM. Lee',equipmentOnSite:'API-10K',expected};
test('admin operation is allowed and only validated project fields are sent to SQL',()=>{
  assert.ok(isAllowedMethod('adminUpdateCustomerSurveyProjectDetails'));
  assert.deepEqual(surveyProjectUpdateArgs('admin-id','css-2026-00006',{...inputs,comments:'malicious',avgA:1}),{
    p_admin_id:'admin-id',p_reference:'CSS-2026-00006',p_project_no:'DPI-2026-001',p_crew_on_site:'J. Tan\nM. Lee',
    p_equipment_on_site:'API-10K',p_expected_project_no:'',p_expected_crew_on_site:'',p_expected_equipment_on_site:'Client-entered ID'
  });
});
test('empty optional fields are allowed, malformed or stale-edit payloads are not',()=>{
  assert.equal(surveyProjectUpdateArgs('x','CSS-2026-1',{...inputs,projectNo:' '}).p_project_no,'');
  assert.throws(()=>surveyProjectUpdateArgs('x','CSS-2026-1',{...inputs,projectNo:'x'.repeat(121)}),/120/);
  assert.throws(()=>surveyProjectUpdateArgs('x','CSS-2026-1',{...inputs,crewOnSite:'x'.repeat(501)}),/500/);
  assert.throws(()=>surveyProjectUpdateArgs('x','CSS-2026-1',{...inputs,equipmentOnSite:'x'.repeat(251)}),/250/);
  assert.throws(()=>surveyProjectUpdateArgs('x','CSS-2026-1',{...inputs,expected:null}),/required/);
  assert.throws(()=>surveyProjectUpdateArgs('x','UCUA-2026-1',inputs),/Invalid/);
});
