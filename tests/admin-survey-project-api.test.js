import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { adminUpdateCustomerSurveyProjectDetails, adminGetCustomerSurveys, adminGetCustomerSurveyCsv } from '../lib/admin-portal.js';

test('survey edit API checks an active administrator and forwards only allowed fields',async()=>{
  const adminId='00000000-0000-4000-8000-000000000001', email='admin@example.invalid';
  let authorized=true, logged=[];
  const survey={reference_no:'CSS-2026-00006',survey_date:'2026-12-17',submitted_at:'2026-12-16T16:00:00Z',
    customer_name:'Test Customer',customer_company:'Test Co',location:'Rig 1',deleted:false,avg_a:5,avg_b:5,avg_c:4,avg_d:4,overall_average:4.5,overall_percentage:90,
    comments:'Original Feedback',customer_email:'customer@example.invalid',project_no:'DPI-26-019',equipment_on_site:'API-10K',crew_on_site:'J. TAN'};
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    res.setHeader('content-type','application/json');
    const send=(value,status=200)=>{res.statusCode=status;res.end(JSON.stringify(value))};
    if(url.pathname==='/auth/v1/user'){
      if(req.headers.authorization!=='Bearer valid-admin-session')return send({message:'Invalid token'},401);
      return send({id:adminId,email,aud:'authenticated',role:'authenticated'});
    }
    if(url.pathname==='/rest/v1/admins')return send(authorized?[{id:adminId,email,display_name:'Test Admin',role:'admin',is_active:true}]:[]);
    if(url.pathname==='/rest/v1/rpc/admin_update_survey_project_details'){
      const body=JSON.parse(await new Promise(resolve=>{let s='';req.on('data',x=>s+=x);req.on('end',()=>resolve(s))}));
      logged.push(body);
      return send({reference:body.p_reference,changed:true});
    }
    if(url.pathname==='/rest/v1/customer_surveys'){
      const offset=Number(url.searchParams.get('offset')||0);
      return send(offset===0?[survey]:[]);
    }
    return send({message:'unexpected path '+url.pathname},404);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const previous=Object.fromEntries(['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY'].map(k=>[k,process.env[k]]));
  Object.assign(process.env,{SUPABASE_URL:`http://127.0.0.1:${server.address().port}`,SUPABASE_PUBLISHABLE_KEY:'test-publishable-key',SUPABASE_SECRET_KEY:'test-service-key'});
  const input={projectNo:'DPI-26-020',crewOnSite:'J. TAN',equipmentOnSite:'API-10K',
    expected:{projectNo:'DPI-26-019',crewOnSite:'J. TAN',equipmentOnSite:'API-10K'},comments:'not allowed',overallAverage:1};
  try{
    await assert.rejects(adminUpdateCustomerSurveyProjectDetails('invalid-session',survey.reference_no,input),/session has expired/);
    assert.equal(logged.length,0);
    authorized=false;
    await assert.rejects(adminUpdateCustomerSurveyProjectDetails('valid-admin-session',survey.reference_no,input),/not authorized/);
    assert.equal(logged.length,0);
    authorized=true;
    const result=await adminUpdateCustomerSurveyProjectDetails('valid-admin-session',survey.reference_no,input);
    assert.deepEqual(result,{ok:true,reference:survey.reference_no,changed:true});
    assert.equal(logged.length,1);
    assert.deepEqual(logged[0],{p_admin_id:adminId,p_reference:survey.reference_no,p_project_no:'DPI-26-020',p_crew_on_site:'J. TAN',p_equipment_on_site:'API-10K',
      p_expected_project_no:'DPI-26-019',p_expected_crew_on_site:'J. TAN',p_expected_equipment_on_site:'API-10K'});
    const list=await adminGetCustomerSurveys('valid-admin-session','2026');
    assert.equal(list.count,1);assert.equal(list.items[0].surveyDateLabel,'17-Dec-2026');assert.equal(list.items[0].projectNo,'DPI-26-019');
    const csv=await adminGetCustomerSurveyCsv('valid-admin-session','2026-12');
    assert.match(csv.csv,/Project No\./);assert.match(csv.csv,/17-Dec-2026/);assert.match(csv.csv,/DPI-26-019/);assert.match(csv.csv,/Original Feedback/);
  }finally{
    for(const [key,value] of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value}
    await new Promise(resolve=>server.close(resolve));
  }
});
