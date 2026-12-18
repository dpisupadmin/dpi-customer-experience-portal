import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../js/observation-dates.js',import.meta.url),'utf8');
const format=vm.runInNewContext(source+'\nfmtObservation');
function localDate(y,m,d,h=0,min=0,s=0){return new Date(y,m-1,d,h,min,s).toISOString()}

test('UCUA observation timestamps use day-English month-year and keep the local time',()=>{
  assert.equal(format(localDate(2026,12,12,18,20)),'12-Dec-2026, 6:20:00 PM');
  assert.equal(format(localDate(2026,11,13,18,20)),'13-Nov-2026, 6:20:00 PM');
  assert.equal(format(localDate(2026,2,3,8,21,44)),'03-Feb-2026, 8:21:44 AM');
  assert.equal(format(localDate(2026,9,29,0,5)),'29-Sep-2026, 12:05:00 AM');
  assert.equal(format(localDate(2026,10,12,12,0)),'12-Oct-2026, 12:00:00 PM');
  assert.equal(format(localDate(2026,1,1,23,59,59)),'01-Jan-2026, 11:59:59 PM');
  assert.equal(format('invalid'),'—');
  assert.equal(format(null),'—');
});

test('UCUA date formatter is loaded before the portal and used by all observation views',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const js=fs.readFileSync(new URL('../js/portal.js',import.meta.url),'utf8');
  assert.match(html,/observation-dates\.js\?v=3g8\.2".*portal\.js\?v=3g8\.2"/);
  for(const name of ['submitForm','renderRecord','loadAdminObservations','renderReview']){
    const start=js.indexOf('function '+name+'(');
    const next=js.indexOf('\n  function ',start+1);
    assert.ok(start>=0 && js.slice(start,next<0?undefined:next).includes('fmtObservation('),name+' does not use the new date formatter');
  }
  assert.doesNotMatch(js,/\bfmt\((?:x|r)\.(?:observationDateTime|submittedAt)/);
});
