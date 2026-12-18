
  const SESSION_STORAGE_KEY='ucua_history_session_v2', SESSION_EXPIRY_KEY='ucua_history_session_expiry_v2';
  const ADMIN_SESSION_KEY='ucua_admin_session_v3', ADMIN_EXPIRY_KEY='ucua_admin_expiry_v3';
  let currentReviewRef='';
  let surveyItems=new Map(), surveyLoadId=0, editingSurvey=null;


  function localDateTimeValue(d){const pad=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
  function setDefaultObservationDateTime(){const el=document.getElementById('observationDateTime');if(el&&!el.value)el.value=localDateTimeValue(new Date())}
  function toggleOtherLocation(){const sel=document.getElementById('locationSelect'),wrap=document.getElementById('otherLocationWrap'),other=document.getElementById('otherLocation');const isOther=sel&&sel.value==='Others';if(wrap)wrap.style.display=isOther?'block':'none';if(!isOther&&other)other.value=''}
  function getSelectedLocation(){const sel=document.getElementById('locationSelect');if(!sel||!sel.value)return'';if(sel.value==='Others')return(document.getElementById('otherLocation').value||'').trim();return sel.value}


  let portalMode='home';

  function hideAllPanes(){document.querySelectorAll('.pane').forEach(x=>x.classList.remove('active'));const u=document.getElementById('ucuaInternalNav');if(u)u.classList.remove('active')}
  function setModuleNav(mode){
    const nav=document.getElementById('moduleNav');
    const u=document.getElementById('ucuaModuleNav'),s=document.getElementById('surveyModuleNav'),a=document.getElementById('adminModuleNav');
    if(!nav)return;
    nav.style.display=mode==='home'?'none':'block';
    if(u)u.style.display=mode==='ucua'?'block':'none';
    if(s)s.style.display=mode==='survey'?'flex':'none';
    if(a)a.style.display=mode==='admin'?'flex':'none';
  }

  function setPortalHeader(mode){
    const eyebrow=document.getElementById('moduleEyebrow');
    const title=document.getElementById('moduleBrandTitle');
    const sub=document.getElementById('moduleBrandSub');
    if(!title)return;
    if(sub){sub.textContent='';sub.style.display='none';}
    if(mode==='ucua'){
      if(eyebrow)eyebrow.textContent='DPI CUSTOMER EXPERIENCE PORTAL';
      title.textContent='U-See U-Act';
    }else if(mode==='survey'){
      if(eyebrow)eyebrow.textContent='DPI CUSTOMER EXPERIENCE PORTAL';
      title.textContent='Share your voice. Help us build better.';
    }else if(mode==='admin'){
      if(eyebrow)eyebrow.textContent='DPI CUSTOMER EXPERIENCE PORTAL';
      title.textContent='Administration Access';
    }else{
      if(eyebrow)eyebrow.textContent='DPI CUSTOMER EXPERIENCE PORTAL';
      title.textContent='Customer Experience Portal';
    }
  }

  function showPortalHome(){
    portalMode='home';setPortalHeader('home');hideAllPanes();setModuleNav('home');
    document.getElementById('portalOverlay').classList.add('show');
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function openPortalModule(mode){
    portalMode=mode;setPortalHeader(mode);document.getElementById('portalOverlay').classList.remove('show');hideAllPanes();setModuleNav(mode);
    if(mode==='ucua'){
      document.getElementById('submit').classList.add('active');
      document.getElementById('ucuaInternalNav').classList.add('active');document.querySelectorAll('#ucuaInternalNav .tab').forEach(x=>x.classList.toggle('active',x.dataset.pane==='submit'));
    }else if(mode==='survey'){
      document.getElementById('customerSurvey').classList.add('active');
    }else if(mode==='admin'){
      document.getElementById('admin').classList.add('active');restoreAdminSession();
    }
    window.scrollTo({top:0,behavior:'smooth'});
  }

  function toggleReportingPeriod(prefix){const yearly=document.getElementById(prefix+'Period').value==='year';document.getElementById(prefix+'MonthWrap').hidden=yearly;document.getElementById(prefix+'YearWrap').hidden=!yearly;}
  function reportingPeriod(prefix){return document.getElementById(prefix+'Period').value==='year'?document.getElementById(prefix+'Year').value:document.getElementById(prefix+'Month').value||currentMonth();}
  function currentMonth(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
  document.getElementById('dashMonth').value=currentMonth();document.getElementById('obsMonth').value=currentMonth();document.getElementById('recMonth').value=currentMonth();setDefaultObservationDateTime();document.getElementById('surveyMonth').value=currentMonth();document.getElementById('cssDate').value=new Date().toISOString().slice(0,10);
  for(const prefix of ['dash','obs','survey']){document.getElementById(prefix+'Year').value=new Date().getFullYear();toggleReportingPeriod(prefix);}

  document.querySelectorAll('#ucuaInternalNav .tab').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('#ucuaInternalNav .tab').forEach(x=>x.classList.remove('active'));
    ['submit','history'].forEach(id=>document.getElementById(id).classList.remove('active'));
    btn.classList.add('active');document.getElementById(btn.dataset.pane).classList.add('active');
    if(btn.dataset.pane==='history')restoreHistorySession();
  }));
function setMsg(id,text,type){const e=document.getElementById(id);e.textContent=text||'';e.className='msg'+(text?' show '+type:'')}
  function esc(s){return String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
  function fmt(iso){if(!iso)return'';try{return new Date(iso).toLocaleString()}catch(e){return iso}}
  function fmtDateInput(iso){if(!iso)return'';try{return new Date(iso).toISOString().slice(0,10)}catch(e){return''}}
  function statusPill(s){s=String(s||'OPEN').toUpperCase();let c=s==='CLOSED'?' closed':s==='IN PROGRESS'?' progress':'';return `<span class="pill${c}">${esc(s)}</span>`}
  function gs(method,args,ok,fail){window.DPI_API.call(method,args||[]).then(ok).catch(fail||((e)=>alert(e.message||e)))}
  async function fileData(){const f=document.getElementById('photo').files[0];if(!f)return null;if(f.size>5*1024*1024)throw new Error('Photo must be 5 MB or smaller.');return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve({name:f.name,mimeType:f.type,base64:String(r.result).split(',')[1]});r.onerror=reject;r.readAsDataURL(f)})}


  function selectedSurveyScore(name){const el=document.querySelector('input[name="'+name+'"]:checked');return el?Number(el.value):0}
  function submitCustomerSurveyForm(){
    const btn=document.getElementById('cssSubmitBtn');setMsg('cssMsg','','');document.getElementById('cssResult').innerHTML='';
    const keys=['a1','a2','a3','a4','a5','b1','b2','b3','b4','b5','c1','c2','c3','c4','c5','d1','d2','d3','d4','d5'];
    const scores={};keys.forEach(k=>scores[k]=selectedSurveyScore('css_'+k));
    const payload={customerName:document.getElementById('cssCustomerName').value,email:document.getElementById('cssEmail').value,company:document.getElementById('cssCompany').value,location:document.getElementById('cssLocation').value,equipmentOnSite:document.getElementById('cssEquipment').value,crewOnSite:document.getElementById('cssCrew').value,surveyDate:document.getElementById('cssDate').value,comments:document.getElementById('cssComments').value,scores:scores};
    btn.disabled=true;btn.textContent='Submitting Survey...';
    gs('submitCustomerSurvey',[payload],r=>{
      setMsg('cssMsg','Thank you. Your Customer Satisfaction Survey has been submitted successfully.','ok');
      document.getElementById('cssResult').innerHTML=`<div class="surveySuccess"><div>Survey Reference</div><div class="ref">${esc(r.reference)}</div><div><strong>Overall Satisfaction: ${Number(r.overallAverage).toFixed(2)} / 5 (${Number(r.percentage).toFixed(1)}%)</strong></div><div class="privacy">${r.customerCopySent?'A submission confirmation has been emailed to the customer.':'The survey was recorded, but the customer confirmation email could not be sent.'}<br>${r.adminNotificationSent?(r.adminPdfAttached?'Admin/HSE has been notified with the PDF report attached.':'Admin/HSE has been notified using the full HTML report; PDF generation was unavailable for this submission.'):'Admin/HSE email notification could not be sent; the response remains available in Administration.'}</div></div>`;
      btn.disabled=false;btn.textContent='Submit Customer Survey';
      document.getElementById('cssCustomerName').value='';document.getElementById('cssEmail').value='';document.getElementById('cssCompany').value='';document.getElementById('cssLocation').value='';document.getElementById('cssEquipment').value='';document.getElementById('cssCrew').value='';document.getElementById('cssComments').value='';document.querySelectorAll('#customerSurvey input[type=radio]').forEach(x=>x.checked=false);
    },e=>{btn.disabled=false;btn.textContent='Submit Customer Survey';setMsg('cssMsg',e.message||String(e),'err')});
  }

  async function submitForm(){const btn=document.getElementById('submitBtn');setMsg('submitMsg','','');document.getElementById('submitResult').innerHTML='';btn.disabled=true;btn.textContent='Submitting...';try{const payload={name:document.getElementById('name').value,email:document.getElementById('email').value,observationDateTime:document.getElementById('observationDateTime').value,company:document.getElementById('company').value,observationType:document.getElementById('observationType').value,location:getSelectedLocation(),observation:document.getElementById('observation').value,actionTaken:document.getElementById('actionTaken').value,photo:await fileData()};gs('submitObservation',[payload],r=>{setMsg('submitMsg','Observation submitted successfully.','ok');const extra='<div class="privacy">Use My Submissions and email OTP to review this observation later.</div>';document.getElementById('submitResult').innerHTML=`<div class="result"><div class="ref">${esc(r.reference)}</div><div class="meta">${fmtObservation(r.submittedAt)}</div>${extra}</div>`;btn.disabled=false;btn.textContent='Submit Observation'},e=>{setMsg('submitMsg',e.message||String(e),'err');btn.disabled=false;btn.textContent='Submit Observation'})}catch(e){setMsg('submitMsg',e.message||String(e),'err');btn.disabled=false;btn.textContent='Submit Observation'}}

  function renderRecord(r){
    const recognition=(r.recognition||[]);
    const recognitionHtml=recognition.length?`<div class="userRecognition"><div class="userRecognitionTitle">Recognition</div>${recognition.map(x=>{const icon=x.category==='Best UCUA'?'🏆':'★';return `<div class="userRecognitionItem"><span class="recognitionTag">${icon} ${esc(x.category)}</span>${x.notes?`<div class="recognitionNote"><strong>Recognition Note</strong><br>${esc(x.notes)}</div>`:''}</div>`}).join('')}</div>`:'';
    return `<div class="record"><div class="recordtop"><div><h4>${esc(r.reference)} · ${esc(r.observationType)}</h4><div class="meta">${r.observationDateTime?'Observed: '+fmtObservation(r.observationDateTime)+' · ':''}Submitted: ${fmtObservation(r.submittedAt)} · ${esc(r.location)}</div></div></div>${recognitionHtml}<p><strong>Observation</strong><br>${esc(r.observation)}</p>${r.actionTaken?`<p><strong>Immediate action</strong><br>${esc(r.actionTaken)}</p>`:''}${r.hasPhoto?'<div class="detail" style="margin-top:10px">📎 Photo attached</div>':''}</div>`
  }

  function sendOtp(){const email=document.getElementById('histEmail').value.trim(),b=document.getElementById('sendOtpBtn');setMsg('historyMsg','','');document.getElementById('historyResults').innerHTML='';if(!email){setMsg('historyMsg','Please enter your email address.','err');return}b.disabled=true;b.textContent='Sending...';gs('requestMySubmissionsOtp',[email],r=>{b.disabled=false;b.textContent='Send Verification Code';document.getElementById('otpEmailLabel').textContent=email;document.getElementById('otpRequestStep').classList.remove('active');document.getElementById('otpVerifyStep').classList.add('active');document.getElementById('histOtp').value='';document.getElementById('histOtp').focus();setMsg('historyMsg',r.message||'Verification code sent.','ok')},e=>{b.disabled=false;b.textContent='Send Verification Code';setMsg('historyMsg',e.message||String(e),'err')})}
  function verifyOtp(){const email=document.getElementById('histEmail').value.trim(),otp=document.getElementById('histOtp').value.trim(),b=document.getElementById('verifyOtpBtn');setMsg('historyMsg','','');b.disabled=true;b.textContent='Verifying...';gs('verifyMySubmissionsOtp',[email,otp],r=>{sessionStorage.setItem(SESSION_STORAGE_KEY,r.sessionToken);sessionStorage.setItem(SESSION_EXPIRY_KEY,r.expiresAt);b.disabled=false;b.textContent='Verify & View My Submissions';showActiveSession(r.expiresAt);loadHistoryWithSession(r.sessionToken)},e=>{b.disabled=false;b.textContent='Verify & View My Submissions';setMsg('historyMsg',e.message||String(e),'err')})}
  function loadHistoryWithSession(token){document.getElementById('historyResults').innerHTML='<div class="privacy">Loading submissions...</div>';gs('getMySubmissionsBySession',[token],rows=>{document.getElementById('historyResults').innerHTML='';if(!rows.length){setMsg('historyMsg','No identified submissions were found.','err');return}setMsg('historyMsg',`${rows.length} submission${rows.length===1?'':'s'} found.`,'ok');document.getElementById('historyResults').innerHTML=rows.map(renderRecord).join('')},e=>{clearLocalSession();showOtpRequest();document.getElementById('historyResults').innerHTML='';setMsg('historyMsg',e.message||String(e),'err')})}
  function restoreHistorySession(){const token=sessionStorage.getItem(SESSION_STORAGE_KEY),expiry=sessionStorage.getItem(SESSION_EXPIRY_KEY);if(!token||!expiry||Date.now()>=new Date(expiry).getTime()){clearLocalSession();showOtpRequest();return}showActiveSession(expiry);loadHistoryWithSession(token)}
  function showActiveSession(expiry){document.getElementById('otpRequestStep').classList.remove('active');document.getElementById('otpVerifyStep').classList.remove('active');document.getElementById('sessionBar').classList.add('show');document.getElementById('sessionExpiryText').textContent='Access expires at '+fmt(expiry)+'.'}
  function showOtpRequest(){document.getElementById('sessionBar').classList.remove('show');document.getElementById('otpVerifyStep').classList.remove('active');document.getElementById('otpRequestStep').classList.add('active')}
  function backToEmail(){document.getElementById('histOtp').value='';setMsg('historyMsg','','');document.getElementById('historyResults').innerHTML='';showOtpRequest()}
  function clearLocalSession(){sessionStorage.removeItem(SESSION_STORAGE_KEY);sessionStorage.removeItem(SESSION_EXPIRY_KEY)}
  function signOutHistory(){const token=sessionStorage.getItem(SESSION_STORAGE_KEY);clearLocalSession();document.getElementById('historyResults').innerHTML='';setMsg('historyMsg','Session ended.','ok');showOtpRequest();if(token)gs('endMySubmissionsSession',[token],()=>{})}

  /* Admin */
  function adminToken(){return sessionStorage.getItem(ADMIN_SESSION_KEY)||''}
  function adminSendOtp(){const email=document.getElementById('adminEmail').value.trim(),b=document.getElementById('adminSendBtn');if(!email){setMsg('adminLoginMsg','Enter an admin email.','err');return}b.disabled=true;b.textContent='Sending...';gs('adminRequestOtp',[email],r=>{b.disabled=false;b.textContent='Send Admin OTP';document.getElementById('adminEmailStep').classList.remove('active');document.getElementById('adminOtpStep').classList.add('active');setMsg('adminLoginMsg',r.message,'ok')},e=>{b.disabled=false;b.textContent='Send Admin OTP';setMsg('adminLoginMsg',e.message||String(e),'err')})}
  function adminVerify(){const email=document.getElementById('adminEmail').value.trim(),otp=document.getElementById('adminOtp').value.trim(),b=document.getElementById('adminVerifyBtn');b.disabled=true;b.textContent='Verifying...';gs('adminVerifyOtp',[email,otp],r=>{sessionStorage.setItem(ADMIN_SESSION_KEY,r.sessionToken);sessionStorage.setItem(ADMIN_EXPIRY_KEY,r.expiresAt);b.disabled=false;b.textContent='Verify & Open Dashboard';showAdminShell(r.admin,r.expiresAt);loadAdminDashboard()},e=>{b.disabled=false;b.textContent='Verify & Open Dashboard';setMsg('adminLoginMsg',e.message||String(e),'err')})}
  function adminBackEmail(){document.getElementById('adminOtpStep').classList.remove('active');document.getElementById('adminEmailStep').classList.add('active');document.getElementById('adminOtp').value='';setMsg('adminLoginMsg','','')}
  function restoreAdminSession(){const t=adminToken(),exp=sessionStorage.getItem(ADMIN_EXPIRY_KEY);if(!t||!exp||Date.now()>=new Date(exp).getTime()){clearAdminSession();showAdminLogin();return}showAdminShell({email:'Verified administrator',name:'Admin/HSE',role:'ADMIN'},exp);loadAdminDashboard()}
  function showAdminLogin(){document.getElementById('adminLogin').style.display='block';document.getElementById('adminShell').classList.remove('show')}
  function showAdminShell(admin,expiry){document.getElementById('adminLogin').style.display='none';document.getElementById('adminShell').classList.add('show');document.getElementById('adminIdentity').textContent=(admin.name||'Admin/HSE')+' · '+(admin.email||'')+' · session expires '+fmt(expiry)}
  function clearAdminSession(){sessionStorage.removeItem(ADMIN_SESSION_KEY);sessionStorage.removeItem(ADMIN_EXPIRY_KEY);surveyLoadId++;surveyItems.clear();editingSurvey=null;document.getElementById('surveyProjectDialog')?.close();}
  function adminLogout(){const t=adminToken();clearAdminSession();if(t)gs('adminEndSession',[t],()=>{});showAdminLogin();setMsg('adminLoginMsg','Admin session ended.','ok')}
  function adminFail(e,id='dashMsg'){const msg=e.message||String(e);if(/session/i.test(msg)){clearAdminSession();showAdminLogin();setMsg('adminLoginMsg',msg,'err')}else setMsg(id,msg,'err')}

  function switchAdminPage(page,btn){document.querySelectorAll('.adminPage').forEach(x=>x.classList.remove('active'));document.getElementById('admin-'+page).classList.add('active');document.querySelectorAll('.adminNav button').forEach(x=>x.classList.remove('active'));if(btn)btn.classList.add('active');else{const b=document.querySelector(`.adminNav button[data-adminpage="${page}"]`);if(b)b.classList.add('active')}if(page==='dashboard')loadAdminDashboard();if(page==='observations')loadAdminObservations();if(page==='recognition')loadRecognitionPage();if(page==='surveys')loadCustomerSurveys();if(page==='audit')loadAudit();if(page==='share')loadShareInfo();if(page==='settings')loadAdminSettings()}

  function loadAdminDashboard(){const month=reportingPeriod('dash');setMsg('dashMsg','','');gs('adminGetDashboard',[adminToken(),month],d=>{document.getElementById('adminIdentity').textContent=(d.admin.name||'Admin/HSE')+' · '+d.admin.email;document.getElementById('metricGrid').innerHTML=[['TOTAL OBSERVATIONS',d.total],['SAFE ACTS',d.safeActs],['UNSAFE ACTS',d.unsafeActs],['CONTRIBUTORS',d.contributors]].map(x=>`<div class="metric"><div class="n">${x[1]}</div><div class="l">${x[0]}</div></div>`).join('');renderBars('typeChart',d.byType);renderRank('topContrib',d.topContributors.map((x,i)=>({label:x.name+(x.company?' · '+x.company:''),count:x.count})));renderRank('topLocations',d.topLocations);document.getElementById('dashRecognitionPanel').hidden=month.length===4;renderRecognition('dashRecognition',d.recognition)},e=>adminFail(e,'dashMsg'))}
  function renderBars(id,map){const vals=Object.entries(map||{}).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...vals.map(x=>x[1])),total=Math.max(1,vals.reduce((s,x)=>s+x[1],0));document.getElementById(id).innerHTML=vals.length?vals.map(([k,v])=>`<div class="barRow"><div>${esc(k)}</div><div class="barTrack"><div class="barFill" style="width:${Math.round(v/max*100)}%"></div></div><strong>${v}</strong></div><div class="meta" style="text-align:right;margin-top:-5px;margin-bottom:6px">${Math.round(v/total*100)}%</div>`).join(''):'<div class="empty">No data for this period.</div>'}
  function renderRank(id,rows){document.getElementById(id).innerHTML=rows&&rows.length?rows.map((x,i)=>`<div class="rank"><div class="pos">${i+1}</div><div>${esc(x.label)}</div><div class="cnt">${x.count}</div></div>`).join(''):'<div class="empty">No data for this period.</div>'}
  function renderRecognition(id,rows){document.getElementById(id).innerHTML=rows&&rows.length?rows.map(x=>`<div class="record"><strong>${esc(x.category)}</strong><div>${esc(x.reference)}</div>${x.notes?`<div class="detail">${esc(x.notes)}</div>`:''}</div>`).join(''):'<div class="empty">No recognition selected yet.</div>'}

  function loadAdminObservations(){const f={query:document.getElementById('obsQuery').value,month:reportingPeriod('obs'),type:document.getElementById('obsType').value};setMsg('obsMsg','','');document.getElementById('obsList').innerHTML='<div class="privacy">Loading...</div>';gs('adminListObservations',[adminToken(),f],r=>{setMsg('obsMsg',`${r.items.length} observation${r.items.length===1?'':'s'} found.`,'ok');if(!r.items.length){document.getElementById('obsList').innerHTML='<div class="empty">No matching observations.</div>';return}document.getElementById('obsList').innerHTML=`<table class="obsTable"><thead><tr><th>Reference / Date</th><th>Type</th><th>Submitter</th><th>Location</th></tr></thead><tbody>${r.items.map(x=>`<tr class="clickable" onclick="openAdminReview('${esc(x.reference)}')"><td><strong>${esc(x.reference)}</strong><br><span class="meta">Observed: ${fmtObservation(x.observationDateTime||x.submittedAt)}</span><br><span class="meta">Submitted: ${fmtObservation(x.submittedAt)}</span></td><td>${esc(x.observationType)}</td><td>${esc(x.name)}<br><span class="meta">${esc(x.company)}</span></td><td>${esc(x.location)}</td></tr>`).join('')}</tbody></table>`},e=>{document.getElementById('obsList').innerHTML='';adminFail(e,'obsMsg')})}

  function openAdminReview(ref){currentReviewRef=ref;switchAdminPage('review');setMsg('reviewMsg','','');document.getElementById('reviewContent').innerHTML='<div class="privacy">Loading observation...</div>';gs('adminGetObservation',[adminToken(),ref],renderReview,e=>adminFail(e,'reviewMsg'))}
  function renderReview(r){
    currentReviewRef=r.reference;
    const rec=(r.recognition||[]).map(x=>`<span class="recognitionTag">${esc(x.category)}</span>`).join('');
    document.getElementById('reviewContent').innerHTML=`<div class="reviewGrid">
      <div class="reviewBox">
        <h3>${esc(r.reference)}</h3>
        <div class="kv">
          <div class="k">Observed</div><div>${fmtObservation(r.observationDateTime||r.submittedAt)}</div>
          <div class="k">Submitted</div><div>${fmtObservation(r.submittedAt)}</div>
          <div class="k">Name</div><div>${esc(r.name)}</div>
          <div class="k">Email</div><div>${esc(r.email)}</div>
          <div class="k">Company</div><div>${esc(r.company)}</div>
          <div class="k">Type</div><div>${esc(r.observationType)}</div>
          <div class="k">Location</div><div>${esc(r.location)}</div>
          <div class="k">Photo</div><div>${r.photoFileId?'Attached securely':'None'}</div>
        </div>
        <p><strong>Observation</strong><br>${esc(r.observation)}</p>
        <p><strong>Immediate action</strong><br>${esc(r.actionTaken||'—')}</p>
      </div>
      <div class="reviewBox">
        <h3>Record Administration</h3>
        <div class="secureNote"><strong>Record only:</strong> this UCUA does not require OPEN / IN PROGRESS / CLOSED status or future HSE follow-up.</div>
        <h3>Recognition</h3>
        <div>${rec||'<span class="meta">No recognition yet.</span>'}</div>
        <label style="margin-top:12px">Category</label>
        <select id="revRecognition"><option>Shortlisted</option><option>Best UCUA</option><option>Best Safe Observation</option><option>Best Safety Intervention</option></select>
        <label style="margin-top:12px">Recognition Notes</label>
        <input id="revRecNotes" placeholder="Why was this selected?">
        <div class="actions"><button class="btn gold" onclick="setRecognition()">Apply Recognition</button><button class="btn secondary" onclick="removeRecognition()">Remove Selected Category</button></div>
        <hr style="border:0;border-top:1px solid var(--line);margin:20px 0">
        <h3>Delete Record</h3>
        <div class="privacy">Deletion requires a written reason. The original record remains preserved for audit traceability.</div>
        <div class="actions"><button class="btn danger" onclick="deleteCurrentObservation()">Delete Submission</button></div>
      </div>
    </div>`;
  }

  function deleteCurrentObservation(){
    if(!currentReviewRef)return;
    const reason=prompt('Enter the reason for deleting '+currentReviewRef+'.\n\nThis is a soft delete: the record remains in the audit trail but is removed from normal reports and user history.');
    if(reason===null)return;
    if(reason.trim().length<10){setMsg('reviewMsg','Deletion reason must be at least 10 characters.','err');return}
    if(!confirm('Delete '+currentReviewRef+' from active UCUA records?\n\nReason: '+reason.trim()))return;
    gs('adminDeleteObservation',[adminToken(),currentReviewRef,reason.trim()],r=>{
      switchAdminPage('observations');
      setMsg('obsMsg',r.reference+' deleted. The reason has been recorded in the audit log.','ok');
      loadAdminObservations();
      loadAdminDashboard();
    },e=>adminFail(e,'reviewMsg'));
  }

  function setRecognition(){const c=document.getElementById('revRecognition').value,n=document.getElementById('revRecNotes').value;gs('adminSetRecognition',[adminToken(),currentReviewRef,c,n],r=>{setMsg('reviewMsg','Recognition updated. '+(r.notificationStatus||r.smsStatus||''),'ok');openAdminReview(currentReviewRef)},e=>adminFail(e,'reviewMsg'))}
  function removeRecognition(){const c=document.getElementById('revRecognition').value;gs('adminRemoveRecognition',[adminToken(),currentReviewRef,c],r=>{setMsg('reviewMsg','Recognition removed.','ok');openAdminReview(currentReviewRef)},e=>adminFail(e,'reviewMsg'))}

  function loadRecognitionPage(){const month=document.getElementById('recMonth').value||currentMonth();gs('adminGetDashboard',[adminToken(),month],d=>{let h='<h4>Selected Recognition</h4>';h+=d.recognition.length?d.recognition.map(x=>`<div class="record"><strong>${esc(x.category)}</strong> — ${esc(x.reference)}${x.notes?`<div class="detail">${esc(x.notes)}</div>`:''}</div>`).join(''):'<div class="empty">No recognition selected yet.</div>';h+='<h4 style="margin-top:18px">Top Contributors</h4>';h+=d.topContributors.length?d.topContributors.map((x,i)=>`<div class="rank"><div class="pos">${i+1}</div><div>${esc(x.name)}${x.company?' · '+esc(x.company):''}</div><div class="cnt">${x.count}</div></div>`).join(''):'<div class="empty">No contributors this month.</div>';document.getElementById('recPage').innerHTML=h},e=>adminFail(e,'dashMsg'))}

  function renderSurveySectionBars(id,map){const vals=Object.entries(map||{});document.getElementById(id).innerHTML=vals.length?vals.map(([k,v])=>`<div class="barRow"><div>${esc(k)}</div><div class="barTrack"><div class="barFill" style="width:${Math.max(0,Math.min(100,Number(v)/5*100))}%"></div></div><strong>${Number(v).toFixed(2)}</strong></div><div class="meta" style="text-align:right;margin-top:-5px;margin-bottom:6px">${(Number(v)/5*100).toFixed(1)}%</div>`).join(''):'<div class="empty">No survey data for this period.</div>'}

  function loadCustomerSurveys(savedMessage=''){
    const requestId=++surveyLoadId, token=adminToken(); surveyItems.clear();
    const month=reportingPeriod('survey');setMsg('surveyAdminMsg','','');document.getElementById('surveyResponses').innerHTML='<div class="privacy">Loading surveys...</div>';
    gs('adminGetCustomerSurveys',[token,month],d=>{
      if(requestId!==surveyLoadId||token!==adminToken())return;
      surveyItems=new Map(d.items.map(x=>[x.reference,x]));
      document.getElementById('surveyMetricGrid').innerHTML=[['RESPONSES',d.count],['AVG SCORE',Number(d.overallAverage).toFixed(2)+' / 5'],['SATISFACTION',Number(d.percentage).toFixed(1)+'%']].map(x=>`<div class="surveyMetric"><div class="n">${x[1]}</div><div class="l">${x[0]}</div></div>`).join('');
      renderSurveySectionBars('surveySectionChart',{'Timeliness & Reliability':d.sections.timeliness,'Quality':d.sections.quality,'Responsiveness':d.sections.responsiveness,'Communication':d.sections.communication});
      document.getElementById('surveyResponses').innerHTML=d.items.length?d.items.map(x=>`<div class="record"><div class="recordtop"><div><h4>${esc(x.reference)} · ${esc(x.customerName)}</h4><div class="meta">${esc(x.company)} · ${esc(x.location)}<br>Survey Submitted: ${esc(x.submittedDateLabel||'—')}</div></div><strong>${Number(x.overallAverage).toFixed(2)}/5</strong></div><div class="detail surveyDetails"><div><strong>Email:</strong> ${esc(x.email||'—')}</div><div><strong>Project No.:</strong> ${esc(x.projectNo||'—')}</div><div><strong>Equipment ID On-Site:</strong> ${esc(x.equipmentOnSite||'—')}</div><div><strong>Crew On-Site:</strong> ${esc(x.crewOnSite||'—')}</div><div><strong>Satisfaction:</strong> ${Number(x.percentage).toFixed(1)}%</div></div>${x.comments?`<p><strong>Comments</strong><br>${esc(x.comments)}</p>`:''}<div class="actions surveyResponseActions"><button type="button" class="btn secondary" data-edit-survey="${esc(x.reference)}">Edit Details</button><button class="btn" onclick="customerSurveyPdf('${esc(x.reference)}','view')">View PDF</button><button class="btn secondary" onclick="customerSurveyPdf('${esc(x.reference)}','download')">Download PDF</button><button class="btn danger" onclick="deleteCustomerSurvey('${esc(x.reference)}')">Delete Response</button></div></div>`).join(''):'<div class="empty">No customer surveys for this period.</div>';
      setMsg('surveyAdminMsg',(savedMessage?savedMessage+' ':'')+d.count+' customer survey'+(d.count===1?'':'s')+' found.','ok');
    },e=>{if(requestId===surveyLoadId&&token===adminToken()){document.getElementById('surveyResponses').innerHTML='';if(savedMessage)setMsg('surveyAdminMsg',savedMessage+' Refresh failed: '+(e.message||String(e)),'err');else adminFail(e,'surveyAdminMsg')}});
  }

  const surveyProjectDialog=document.getElementById('surveyProjectDialog');
  const surveyProjectForm=document.getElementById('surveyProjectForm');
  const surveyProjectSave=document.getElementById('surveyProjectSave');
  const surveyProjectCancel=document.getElementById('surveyProjectCancel');
  const projectInputs={projectNo:document.getElementById('editSurveyProjectNo'),crewOnSite:document.getElementById('editSurveyCrew'),equipmentOnSite:document.getElementById('editSurveyEquipment')};
  function setSurveyProjectBusy(busy){
    surveyProjectSave.disabled=busy;surveyProjectCancel.disabled=busy;
    surveyProjectSave.textContent=busy?'Saving...':'Save Changes';
    Object.values(projectInputs).forEach(el=>el.disabled=busy);
  }
  function openSurveyProjectEditor(reference){
    const row=surveyItems.get(reference);
    if(!row||!adminToken())return;
    if(surveyProjectSave.disabled)return;
    const expected=Object.fromEntries(Object.keys(projectInputs).map(k=>[k,String(row[k]??'')]));
    editingSurvey={reference,expected,token:adminToken()};
    for(const [k,el] of Object.entries(projectInputs))el.value=expected[k];
    document.getElementById('surveyProjectReference').textContent=row.reference+' · '+row.customerName;
    setMsg('surveyProjectMsg','','');
    surveyProjectDialog.showModal();
    projectInputs.projectNo.focus();
  }
  document.getElementById('surveyResponses').addEventListener('click',event=>{
    const button=event.target.closest('button[data-edit-survey]');
    if(button)openSurveyProjectEditor(button.dataset.editSurvey);
  });
  surveyProjectCancel.addEventListener('click',()=>surveyProjectDialog.close());
  surveyProjectDialog.addEventListener('cancel',event=>{if(surveyProjectSave.disabled)event.preventDefault()});
  surveyProjectDialog.addEventListener('close',()=>{if(!surveyProjectDialog.open)editingSurvey=null});
  surveyProjectForm.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!editingSurvey||surveyProjectSave.disabled)return;
    const edit=editingSurvey;
    const input={...Object.fromEntries(Object.entries(projectInputs).map(([k,el])=>[k,el.value])),expected:edit.expected};
    setSurveyProjectBusy(true);setMsg('surveyProjectMsg','','');
    try{
      const result=await window.DPI_API.call('adminUpdateCustomerSurveyProjectDetails',[edit.token,edit.reference,input]);
      if(edit.token!==adminToken()||editingSurvey!==edit)return;
      surveyProjectDialog.close();
      loadCustomerSurveys(result.changed?'Project details saved for '+edit.reference+'.':'No changes were needed.');
    }catch(e){
      if(edit.token!==adminToken()||editingSurvey!==edit)return;
      if(/session has expired|access is not authorized/i.test(e.message||'')){
        surveyProjectDialog.close();
        clearAdminSession();showAdminLogin();setMsg('adminLoginMsg',e.message,'err');
      }else setMsg('surveyProjectMsg',e.message||String(e),'err');
    }finally{setSurveyProjectBusy(false)}
  });

  function customerSurveyPdf(reference,mode){gs('adminGetCustomerSurveyPdf',[adminToken(),reference],r=>{const bin=atob(r.base64),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const blob=new Blob([bytes],{type:r.mimeType||'application/pdf'}),url=URL.createObjectURL(blob);if(mode==='view'){window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000)}else{const a=document.createElement('a');a.href=url;a.download=r.filename||reference+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}},e=>adminFail(e,'surveyAdminMsg'))}

  function deleteCustomerSurvey(reference){
    const reason=prompt('Enter the reason for deleting '+reference+'.\n\nThe response will be removed from survey analytics but retained in the audit trail.');
    if(reason===null)return;
    const clean=reason.trim();
    if(clean.length<10){setMsg('surveyAdminMsg','Deletion reason must be at least 10 characters.','err');return}
    if(!confirm('Delete '+reference+' from active Customer Survey records?\n\nReason: '+clean))return;
    gs('adminDeleteCustomerSurvey',[adminToken(),reference,clean],r=>{
      setMsg('surveyAdminMsg',r.reference+' deleted. The reason has been recorded in the audit log.','ok');
      loadCustomerSurveys();
    },e=>adminFail(e,'surveyAdminMsg'));
  }

  function downloadCustomerSurveyCsv(){const month=reportingPeriod('survey');gs('adminGetCustomerSurveyCsv',[adminToken(),month],r=>{const blob=new Blob([r.csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=r.filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)},e=>adminFail(e,'surveyAdminMsg'))}

  function loadAudit(){document.getElementById('auditList').innerHTML='<div class="privacy">Loading...</div>';gs('adminGetAuditLog',[adminToken(),100],rows=>{document.getElementById('auditList').innerHTML=rows.length?rows.map(x=>`<div class="auditRow"><strong>${esc(x.action)}</strong> ${x.reference?`· ${esc(x.reference)}`:''}<div class="meta">${fmt(x.timestamp)} · ${esc(x.adminEmail)}</div>${x.details?`<div>${esc(x.details)}</div>`:''}</div>`).join(''):'<div class="empty">No admin actions yet.</div>'},e=>adminFail(e,'auditMsg'))}
  function downloadMonthlyCsv(){const month=reportingPeriod('dash');gs('adminGetMonthlyReportCsv',[adminToken(),month],r=>{const blob=new Blob([r.csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=r.filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)},e=>adminFail(e,'dashMsg'))}


  function loadAdminSettings(){
    setMsg('settingsMsg','','');
    document.getElementById('adminAccessList').innerHTML='<div class="privacy">Loading administrators...</div>';
    gs('adminListAdmins',[adminToken()],r=>{
      const items=r.items||[];
      document.getElementById('adminAccessList').innerHTML=items.length?items.map(x=>`<div class="record"><div class="recordtop"><div><h4>${esc(x.displayName||'Administrator')}${x.isCurrent?' <span class="meta">(You)</span>':''}</h4><div class="meta">${esc(x.email)} · ${esc(x.role||'admin')}${x.createdAt?' · Added '+fmt(x.createdAt):''}</div></div><span class="${x.isActive?'status':'badge'}">${x.isActive?'Active':'Disabled'}</span></div><div class="actions">${x.isActive?`<button class="btn danger" ${x.isCurrent?'disabled title="You cannot disable your own access."':''} onclick="setAdministratorActive('${esc(x.id)}',false,'${esc(x.email)}')">Remove Access</button>`:`<button class="btn" onclick="setAdministratorActive('${esc(x.id)}',true,'${esc(x.email)}')">Enable Access</button><button class="btn danger" onclick="deleteAdministrator('${esc(x.id)}','${esc(x.displayName||'Administrator')}','${esc(x.email)}')">Delete Administrator</button>`}</div></div>`).join(''):'<div class="empty">No administrator records found.</div>';
    },e=>adminFail(e,'settingsMsg'));
    gs('adminListNotificationRecipients',[adminToken()],r=>{const items=r.items||[];renderNotificationList('surveyNotifyList',items.filter(x=>x.type==='customer_survey'));renderNotificationList('ucuaNotifyList',items.filter(x=>x.type==='ucua'))},e=>adminFail(e,'settingsMsg'));
  }

  function renderNotificationList(id,items){document.getElementById(id).innerHTML=items.length?items.map(x=>`<div class="record"><div class="recordtop"><div><h4>${esc(x.name)}</h4><div class="meta">${esc(x.email)}</div></div><span class="status">Active</span></div><div class="actions"><button class="btn danger" onclick="deleteNotificationRecipient('${esc(x.id)}','${esc(x.email)}')">Remove</button></div></div>`).join(''):'<div class="empty">No notification recipients assigned.</div>'}
  function addNotificationRecipient(type){const pre=type==='customer_survey'?'survey':'ucua',name=document.getElementById(pre+'NotifyName').value.trim(),email=document.getElementById(pre+'NotifyEmail').value.trim();if(!name||!email){setMsg('settingsMsg','Enter the recipient name and email address.','err');return}gs('adminAddNotificationRecipient',[adminToken(),{type,name,email}],r=>{document.getElementById(pre+'NotifyName').value='';document.getElementById(pre+'NotifyEmail').value='';setMsg('settingsMsg',r.message||'Notification recipient added.','ok');loadAdminSettings()},e=>adminFail(e,'settingsMsg'))}
  function deleteNotificationRecipient(id,email){if(!confirm('Remove '+email+' from submission notifications?'))return;gs('adminDeleteNotificationRecipient',[adminToken(),id],r=>{setMsg('settingsMsg',r.message||'Notification recipient removed.','ok');loadAdminSettings()},e=>adminFail(e,'settingsMsg'))}

  function addAdministrator(){
    const name=document.getElementById('newAdminName').value.trim(),email=document.getElementById('newAdminEmail').value.trim(),b=document.getElementById('addAdminBtn');
    if(!name||!email){setMsg('settingsMsg','Enter the administrator name and email address.','err');return}
    if(!confirm('Grant Administration Access to '+name+' <'+email+'>?'))return;
    b.disabled=true;b.textContent='Adding...';
    gs('adminAddAdmin',[adminToken(),{displayName:name,email}],r=>{b.disabled=false;b.textContent='Add Administrator';document.getElementById('newAdminName').value='';document.getElementById('newAdminEmail').value='';setMsg('settingsMsg',r.message||'Administrator access added.','ok');loadAdminSettings()},e=>{b.disabled=false;b.textContent='Add Administrator';adminFail(e,'settingsMsg')});
  }

  function setAdministratorActive(id,active,email){
    const action=active?'enable':'remove';
    if(!confirm((active?'Enable':'Remove')+' Administration Access for '+email+'?'))return;
    gs('adminSetAdminActive',[adminToken(),id,active],r=>{setMsg('settingsMsg',r.message||('Administrator access '+action+'d.'),'ok');loadAdminSettings()},e=>adminFail(e,'settingsMsg'));
  }


  function deleteAdministrator(id,name,email){
    const warning='Permanently delete administrator '+name+' <'+email+'>?\n\nThis will remove the administrator record and the matching Supabase Auth account. Existing Audit Log history will be preserved. This action cannot be undone.';
    if(!confirm(warning))return;
    const typed=prompt('For confirmation, type DELETE to permanently delete '+email+'.');
    if(typed===null)return;
    if(typed.trim().toUpperCase()!=='DELETE'){setMsg('settingsMsg','Administrator deletion cancelled. Type DELETE exactly to confirm.','err');return}
    gs('adminDeleteAdmin',[adminToken(),id],r=>{setMsg('settingsMsg',r.message||'Administrator permanently deleted.','ok');loadAdminSettings()},e=>adminFail(e,'settingsMsg'));
  }


  let currentShareUrl='';

  function loadShareInfo(){
    document.getElementById('ucuaQr').innerHTML='<div class="meta">Generating QR...</div>';
    setMsg('shareMsg','','');
    gs('adminGetShareInfo',[adminToken()],r=>{
      currentShareUrl=r.url||'';
      document.getElementById('shareUrlLabel').textContent=r.label||'Public UCUA Web App URL';
      document.getElementById('shareUrl').textContent=currentShareUrl||'Unable to determine URL.';
      document.getElementById('ucuaQr').innerHTML='';

      if(!currentShareUrl){
        setMsg('shareMsg','Unable to determine the production portal URL.','err');
        return;
      }

      if(r.isDevelopmentUrl){
        setMsg('shareMsg','This is not the production portal URL. Open the production Vercel deployment before distributing the QR.','err');
      }else{
        setMsg('shareMsg','QR code generated for the current deployed public UCUA URL.','ok');
      }

      if(typeof QRCode==='undefined'){
        document.getElementById('ucuaQr').innerHTML='<div class="meta">QR library could not load. Check internet access and refresh.</div>';
        return;
      }

      new QRCode(document.getElementById('ucuaQr'),{
        text:currentShareUrl,
        width:200,
        height:200,
        correctLevel:QRCode.CorrectLevel.H
      });
    },e=>adminFail(e,'shareMsg'));
  }

  function copyShareUrl(){
    if(!currentShareUrl){setMsg('shareMsg','No public URL is loaded yet.','err');return}
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(currentShareUrl).then(()=>setMsg('shareMsg','Public UCUA link copied to clipboard.','ok')).catch(()=>fallbackCopyShareUrl());
    }else fallbackCopyShareUrl();
  }

  function fallbackCopyShareUrl(){
    const ta=document.createElement('textarea');
    ta.value=currentShareUrl;ta.style.position='fixed';ta.style.opacity='0';
    document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');setMsg('shareMsg','Public UCUA link copied to clipboard.','ok')}
    catch(e){setMsg('shareMsg','Could not copy automatically. Select the displayed URL and copy it manually.','err')}
    ta.remove();
  }

  function downloadShareQr(){
    if(!currentShareUrl){setMsg('shareMsg','No QR code is loaded yet.','err');return}
    const box=document.getElementById('ucuaQr');
    const canvas=box.querySelector('canvas');
    const img=box.querySelector('img');

    let dataUrl='';
    if(canvas) dataUrl=canvas.toDataURL('image/png');
    else if(img) dataUrl=img.src;

    if(!dataUrl){setMsg('shareMsg','QR image is not ready yet.','err');return}

    const a=document.createElement('a');
    a.href=dataUrl;
    a.download='UCUA_Public_QR_Code.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setMsg('shareMsg','QR PNG prepared for download.','ok');
  }



  function titleCaseValue(value){
    return String(value||'').toLowerCase().replace(/(^|[\s\-\/(])([a-z\u00c0-\u024f])/g,(m,p,c)=>p+c.toUpperCase());
  }
  function shouldAutoTitleCase(el){
    if(!el)return false;
    const tag=(el.tagName||'').toUpperCase();
    if(tag!=='INPUT' && tag!=='TEXTAREA')return false;
    const type=(el.type||'text').toLowerCase();
    if(tag==='INPUT' && !['text','search'].includes(type))return false;
    if(el.dataset.noTitlecase==='1')return false;
    const id=(el.id||'').toLowerCase();
    if(/email|phone|otp|token|reference|ref|pin|code|equipment|search|query|date|time|month/.test(id))return false;
    return true;
  }
  function applyTitleCaseToElement(el){
    if(!shouldAutoTitleCase(el))return;
    const before=el.value, after=titleCaseValue(before);
    if(before===after)return;
    const start=typeof el.selectionStart==='number'?el.selectionStart:null;
    const end=typeof el.selectionEnd==='number'?el.selectionEnd:null;
    el.value=after;
    if(start!==null && document.activeElement===el){try{el.setSelectionRange(start,end)}catch(_){}}
  }
  document.addEventListener('input',e=>{if(shouldAutoTitleCase(e.target))applyTitleCaseToElement(e.target)});
  document.addEventListener('blur',e=>{if(shouldAutoTitleCase(e.target))applyTitleCaseToElement(e.target)},true);

  showPortalHome();


/* ---- migrated inline script ---- */


    document.addEventListener('DOMContentLoaded', function(){
      var logo=document.querySelector('.brandLogo');
      var wm=document.querySelector('.menuWatermark');
      if(logo && wm) wm.style.backgroundImage='url("'+logo.src+'")';
    });
  

/* ---- migrated inline script ---- */


function toggleOtherCompany(){
  const company = document.getElementById('company');
  const wrap = document.getElementById('otherCompanyWrap');
  const other = document.getElementById('otherCompany');
  if (!company || !wrap || !other) return;

  const isOther = company.value === 'OTHERS' || company.dataset.otherActive === '1';
  wrap.style.display = isOther ? 'block' : 'none';
  other.required = isOther;

  if (!isOther) {
    other.value = '';
    company.dataset.otherActive = '0';
    const custom = company.querySelector('option[data-custom-company="1"]');
    if (custom) custom.remove();
  }
}

document.addEventListener('input', function(e){
  if (e.target && e.target.id === 'otherCompany') {
    const company = document.getElementById('company');
    if (!company) return;
    const text = e.target.value.trim();

    let custom = company.querySelector('option[data-custom-company="1"]');
    if (!custom) {
      custom = document.createElement('option');
      custom.dataset.customCompany = '1';
      company.appendChild(custom);
    }
    custom.value = text || 'OTHERS';
    custom.textContent = text || 'OTHERS';
    custom.selected = true;
    company.dataset.otherActive = '1';
  }
});

document.addEventListener('DOMContentLoaded', toggleOtherCompany);
