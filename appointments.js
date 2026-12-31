// Set only to the dedicated production HTTPS origin after deployment.
const bookingApi = '';
if (bookingApi) {
  const faq = document.querySelectorAll('#patients details');
  faq[0].querySelector('p').textContent='Sign in with your mobile number to request, reschedule or cancel a visit. Check your appointment status for confirmation.';
  faq[0].querySelector('button').textContent='Book or manage appointments';
  faq[4].querySelector('p').textContent='When available, opt in for a WhatsApp reminder within 24 hours of your confirmed visit. Turn it off under your appointment.';
  services.privacy.label='Appointment information';
  services.privacy.body='We use your mobile number for SMS verification and your name and appointment details for scheduling with reception. Twilio handles verification and optional WhatsApp reminders. Use a private phone and sign out when done.';
  services.privacy.tips[0]='Do not include medical details. Contact reception about your information.';
  services.app.button='Manage appointments';
  for(const key of ['work','video']) {
    services[key].book=null;
    services[key].button='Close';
  }
  document.querySelector('nav [data-book]')?.replaceChildren('My appointments');
}
function manageVisits(category){
  let token='',phone='',closed=false;
  let syncing=false, snapshot='';
  const timer=setInterval(async()=>{
    if(closed||syncing||!token||document.hidden||!find("#newVisit")||find("#newVisit").disabled)return;
    syncing=true;
    try{await list("",true)}catch{if(!closed&&find("#feedback"))find("#feedback").textContent="Could not sync. Refresh or sign in again."}finally{syncing=false}
  },20000);
  const htmlEscape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function screen(title,body){
    display(bookingHead+'<h2 id="modal-title">'+title+'</h2>'+body+'<p id="feedback" role="alert"></p>'+(token?'<button id="logout" class="link">Sign out</button>':''));
    if(token)find('#logout').onclick=()=>modal.close();
  }
  modal.addEventListener('close',()=>{
    closed=true;clearInterval(timer);
    if(token)fetch(bookingApi+'/logout',{method:'POST',headers:{Authorization:'Bearer '+token},keepalive:true}).catch(()=>{});
    token='';
  },{once:true});
  async function request(path,body){
    const res=await fetch(bookingApi+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)});
    const data=await res.json();
    if(!res.ok){
      if(res.status===401){token='';login(false)}
      throw new Error(typeof data.detail==='string'?data.detail:'Please check the details and try again.');
    }
    return data;
  }
  async function run(fn){
    const buttons=all('button',content);
    buttons.forEach(b=>b.disabled=true);
    find('#feedback').textContent='Please wait…';
    try{await fn()}catch(err){
      if(!closed)find('#feedback').textContent=err instanceof TypeError||err.name==='TimeoutError'?'Connection interrupted. Reopen your appointments to check before retrying.':err.message;
    }finally{buttons.forEach(b=>b.disabled=false)}
  }
  function login(sent){
    screen('My appointments',notice('Book or change an in-person visit. Use your own mobile number. Reception can see your name, number and appointment. Twilio sends the verification SMS.')+
      '<form id="access"><label class="control-label" for="loginField">'+(sent?'SMS code for '+htmlEscape(phone):'South African mobile number')+'</label><input class="field" id="loginField" required '+(sent?'inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{4,10}"':'type="tel" autocomplete="tel" placeholder="0XX XXX XXXX"')+'><button class="pill primary submit">'+(sent?'Verify and continue':'Send SMS code')+'</button></form>'+(sent?'<button class="link" id="resetPhone">Change number or resend</button>':''));
    if(sent)find('#resetPhone').onclick=()=>login(false);
    find('#access').onsubmit=e=>{
      e.preventDefault();
      const value=find('#loginField').value.trim();
      run(async()=>{
        if(!sent){phone=value;await request('/code',{phone});if(!closed)login(true);return}
        const result=await request('/login',{phone,code:value});
        if(closed)return;
        token=result.token;
        screen('My appointments','<button id="reload" class="link">Refresh</button>');
        find('#reload').onclick=()=>run(()=>list());
        await list();
      });
    };
  }
  async function list(message='',background=false){
    const previous=find("#newVisit");
    const {slots,visits,whatsapp}=await request('/schedule');
    if(background&&(previous!==find("#newVisit")||previous.disabled||snapshot===JSON.stringify([slots,visits,whatsapp])))return;
    if(closed)return;
    screen('My appointments',(message?notice(message):'')+
      '<div class="actions"><button class="pill primary" id="newVisit">Book a visit</button><button class="link" id="reload">Refresh</button></div>'+
      (visits.length?'':notice('No upcoming appointments.'))+
      visits.map((v,i)=>'<section class="visit"><b>'+htmlEscape(v.slot)+' SAST</b><p>'+htmlEscape(v.kind)+' · '+htmlEscape(v.status)+'</p><p>WhatsApp · '+htmlEscape(v.reminder)+'</p>'+
        (v.status==='Cancelled'?'':'<div class="actions"><button class="link" data-move="'+i+'">Reschedule</button><button class="link" data-edit="cancel" data-i="'+i+'">Cancel visit</button>'+
        (v.consent||whatsapp?'<button class="link" data-edit="'+(v.consent?'unsubscribe':'subscribe')+'" data-i="'+i+'">'+(v.consent?'Stop reminders':'Enable WhatsApp reminder')+'</button>':'')+'</div>')+'</section>').join(''));
    snapshot=JSON.stringify([slots,visits,whatsapp]);
    find('#newVisit').onclick=()=>form();
    find('#reload').onclick=()=>run(()=>list());
    all('[data-move]').forEach(b=>b.onclick=()=>form(visits[b.dataset.move]));
    all('[data-edit]').forEach(b=>b.onclick=()=>{
      const v=visits[b.dataset.i],action=b.dataset.edit;
      if(confirm(b.textContent+' for '+v.slot+' SAST?'))save(v,{action});
    });
    function save(v,data){
      run(async()=>{
        const result=await request(v?'/visits/'+v.id:'/visits',v?{...data,version:v.version}:data);
        if(!closed)await list('Saved · '+htmlEscape(result.status)+(result.status==='Requested'?' · Awaiting reception confirmation.':''));
      });
    }
    function form(v){
      const days=[...new Set(slots.map(s=>s.slice(0,10)))];
      screen(v?'Reschedule visit':'Book a visit',notice(v?'Current time · '+htmlEscape(v.slot)+' SAST. Your old time is released when you save.':'In person at 99 Main Street, Tsolo. Check the status after saving.')+
        (days.length?'<form id="visitForm">'+(v?'':'<label class="control-label">Full name<input id="fullName" class="field" autocomplete="name" minlength="2" maxlength="80" required></label><label class="control-label">Visit<select class="field" id="kind"><option>Family consultation</option><option '+(category==='follow'?'selected':'')+'>Follow-up visit</option></select></label>')+
        '<label class="control-label">Available date<select class="field" id="visitDate">'+days.map(d=>'<option>'+d+'</option>').join('')+'</select></label><label class="control-label">Time in South Africa<select class="field" id="visitTime"></select></label>'+
        (!v&&whatsapp?'<label class="switch"><input id="optIn" type="checkbox">Send me a WhatsApp reminder at my verified number for this visit.</label>':'')+
        '<button class="pill primary submit">'+(v?'Save new time':'Book appointment')+'</button></form>':notice('No times available. Contact reception.'))+'<button id="backList" class="link">Back to appointments</button>');
      find('#backList').onclick=()=>run(()=>list());
      if(!days.length)return;
      const day=find('#visitDate');
      day.onchange=()=>find('#visitTime').replaceChildren(...slots.filter(s=>s.startsWith(day.value)).map(s=>new Option(s.slice(11),s)));
      day.onchange();
      find('#visitForm').onsubmit=e=>{
        e.preventDefault();
        const slot=find('#visitTime').value;
        save(v,v?{action:'move',slot}:{slot,name:find('#fullName').value,kind:find('#kind').value,consent:!!find('#optIn')?.checked});
      };
    }
  }
  login(false);
}
