import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, decodePDFRawStream } from 'pdf-lib';
import { buildSurveyPdf } from '../lib/survey-pdf.js';

test('project details and dates keep the customer report on a single A4 page',async()=>{
  const row={reference_no:'CSS-2026-00006',customer_name:'Test Customer',customer_company:'Sample Co',location:'Rig 1',
    comments:'Good job by the crew.',overall_percentage:92,avg_a:5,avg_b:5,avg_c:4.7,avg_d:4.5,
    survey_date:'2026-12-15',submitted_at:'2026-12-16T16:00:00Z',
    project_no:'P'.repeat(120),crew_on_site:'W'.repeat(500),equipment_on_site:'E'.repeat(250)};
  for(const group of 'abcd')for(let i=1;i<=5;i++)row[group+i]=5;
  for(const sample of [row,{...row,project_no:null,crew_on_site:null,equipment_on_site:null},{...row,crew_on_site:'测试'}]){
    const pdf=await PDFDocument.load(Buffer.from(await buildSurveyPdf(sample),'base64'));
    assert.equal(pdf.getPageCount(),1);
    const commands=pdf.getPage(0).node.Contents().asArray().map(ref=>Buffer.from(decodePDFRawStream(pdf.context.lookup(ref)).decode()).toString('ascii')).join('\n');
    const hex=value=>Buffer.from(value).toString('hex').toUpperCase();
    assert.ok(commands.includes(hex('SURVEY SUBMITTED')));
    assert.equal(commands.split(hex('17-Dec-2026')).length-1,1);
    assert.ok(!commands.includes(hex('SURVEY DATE')));
    assert.ok(!commands.includes(hex('SUBMITTED (MYT)')));
    assert.ok(!commands.includes(hex('15-Dec-2026')));
    const {width,height}=pdf.getPage(0).getSize();
    assert.ok(Math.abs(width-595.28)<0.1 && Math.abs(height-841.89)<0.1);
  }
});
