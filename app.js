'use strict';

const find = (s,root=document)=>root.querySelector(s);
const all = (s,root=document)=>[...root.querySelectorAll(s)];
const icon = name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const menu = find('.shortcut');
const panel = find('#panel');
const more = find('.more');
const extra = find('#extra');
const modal = find('#modal');
const content = find('#content');
const navItems = all('#nav a');

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label',open?'Close menu':'Open quick links');
  find('.desk use',menu).setAttribute('href',open?'#close':'#grid');
  panel.hidden=!open;
}
menu.addEventListener('click',()=>showMenu(panel.hidden));
document.addEventListener('click',event=>{
  if (!menu.contains(event.target) && !panel.hidden) {
    if (panel.contains(event.target)) menu.focus({preventScroll:true});
    showMenu(false);
  }
});
document.addEventListener('focusin',e=>{
  if(!panel.hidden && !panel.contains(e.target) && !menu.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!panel.hidden) {
    showMenu(false);
    menu.focus();
  }
});
function setExpanded(open){
  extra.hidden=!open;
  more.setAttribute('aria-expanded',String(open));
  const label=open?'Show fewer services':'View all services';
  more.setAttribute('aria-label',label);
  find('span',more).textContent=label;
}
const phoneLayout=window.matchMedia('(max-width: 760px)');
setExpanded(phoneLayout.matches);
phoneLayout.addEventListener('change',event=>setExpanded(event.matches));
more.addEventListener('click',()=>setExpanded(extra.hidden));
function activeItem() {
  const last=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  const active=last?navItems.at(-1):navItems.filter(a=>find(a.hash).getBoundingClientRect().top<innerHeight*.28).at(-1);
  for(const a of navItems) if(a===active) a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
}
window.addEventListener('scroll',activeItem,{passive:true});
activeItem();

const services={
  general:{
    heading:'Family consultations',label:'In person',art:'family',icon:'steth',
    body:'Visit Dr Mbulawa at 99 Main Street for a check-up, a new concern or support with an ongoing condition.',
    tips:['Bring a list of your medicines and any recent results.','Check fees and medical aid arrangements with reception before your visit.'],
    button:'Book appointment',book:'general'
  },
  video:{
    heading:'Video consultations',label:'Coming soon',art:'video',icon:'video',
    body:'The practice is planning private, one-to-one video visits with Dr Mbulawa. Reception will confirm which appointments can take place online.',
    tips:['Choose a preferred day and time.','Once the practice confirms, you’ll receive joining instructions.','Use a device with a camera and microphone in a quiet, private place.'],
    button:'Preview a video booking',book:'video'
  },
  work:{
    heading:'Occupational health',label:'Planned services',art:'work',icon:'heart',
    body:'Planning a workplace medical? Ask reception which assessments are available for your role and what forms to bring.',
    tips:['Pre-employment, periodic and exit examinations','Fitness-for-duty assessments and certificates','Hearing, lung function and vision screening','Medical surveillance and employer fitness reports'],
    button:'Preview a workplace visit',book:'work'
  },
  follow:{
    heading:'Follow-up care',label:'Return visit',icon:'clock',
    body:'Meet with Dr Mbulawa again to discuss test results, review treatment or talk through any changes since your last visit.',
    tips:['Check when the doctor would like to see you again.','Bring any results or letters you’ve received since your visit.'],
    button:'Plan a follow-up',book:'follow'
  },
  aid:{
    heading:'Medical aid',label:'Patient information',icon:'card',
    body:'Check with reception that your scheme and plan are accepted. Your scheme can tell you whether you need authorisation or a co-payment.',
    tips:['Have your membership card and dependant code ready when you visit.','Ask how to submit your claim and track any outstanding balance.'],
    note:'This website does not check eligibility or submit claims.',
    button:'Plan your visit',book:'general'
  },
  letters:{
    heading:'Prescriptions & referrals',label:'Patient information',icon:'doc',
    body:'Talk to Dr Mbulawa about a repeat prescription, medical certificate or referral. She’ll review your request and explain the next steps.',
    tips:['Bring your previous prescription or specialist letter if you have one.','Ask reception how to collect your signed documents.'],
    button:'Plan a follow-up',book:'follow'
  },
  app:{
    heading:'The Tsolo Medics app',label:'Coming soon',icon:'chat',art:'care',
    body:'The planned patient app will bring your next appointment and messages from the practice together on your phone.',
    tips:['Request a visit or choose a new time.','Opt in to appointment reminders on WhatsApp.','Join an approved video visit with Dr Mbulawa.','View prescriptions, letters and certificates after signing in.'],
    button:'Try the appointment preview',book:'general'
  },
  privacy:{
    heading:'Your privacy',label:'Website preview',icon:'info',
    body:'This preview only uses sample appointments. It doesn’t ask for a name, contact details or health information. Your chosen time stays on this page and clears when you close the booking preview.',
    tips:['No appointment request or WhatsApp message is sent.','The portrait is Dr Mbulawa’s original photograph. The service images are illustrations.','Google Maps and Facebook open separately and have their own privacy policies. Please avoid sharing medical information on social media.'],
    button:'Close'
  }
};

function display(html){
  content.innerHTML=html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  const title=find('#modal-title',modal);
  title.tabIndex=-1;
  title.focus({preventScroll:true});
}
function service(key) {
  const s=services[key];
  display(`${s.art?`<div class="art"><div class="photo photo-${s.art}"></div></div>`:''}
    <span class="kicker">${icon(s.icon)}${s.label}</span>
    <h2 id="modal-title">${s.heading}</h2>
    <p>${s.body}</p>
    <ul>${s.tips.map(t=>`<li>${t}</li>`).join('')}</ul>
    ${s.note?`<p class="note">${icon('info')}${s.note}</p>`:''}
    <div class="actions"><button class="pill primary" ${s.book?`data-book="${s.book}"`:'data-close'}>${s.book?icon('cal'):''}${s.button}</button></div>`);
}
const times = ['09:00','10:00','11:30','14:00'];
const categories = {general:'Family consultation',follow:'Follow-up visit',work:'Occupational health enquiry'};
let choice=null;
let days=[];
function futureDates(){
  // The local calendar date in South Africa, independent of the device's timezone.
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Johannesburg',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date());
  const getPart=type=>Number(parts.find(x=>x.type===type).value);
  const day=new Date(Date.UTC(getPart('year'),getPart('month')-1,getPart('day')));
  const dates=[];
  while(dates.length<10){
    day.setUTCDate(day.getUTCDate()+1);
    const md=String(day.getUTCMonth()+1).padStart(2,'0')+'-'+String(day.getUTCDate()).padStart(2,'0');
    if(day.getUTCDay()%6===0||['01-01','12-25','12-26'].includes(md))continue;
    dates.push(new Date(day));
  }
  return dates;
}
function fmt(date,options){
  return new Intl.DateTimeFormat('en-GB',{...options,timeZone:'UTC'}).format(date);
}
const dayText = ()=>fmt(days[choice.day],{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const bookingHead='<div class="booking-head"><img src="assets/dr-nobuhle-mbulawa.jpg" alt="">Dr Nobuhle Mbulawa</div>';
const notice=text=>`<p class="note">${icon('info')}<span>${text}</span></p>`;
function startBooking(key) {
  if (typeof bookingApi !== "undefined" && bookingApi) return manageVisits(key);
  days=futureDates();
  choice={video:key==='video',category:key==='video'?'general':key,day:0,time:null,reminder:false};
  calendar();
}
function calendar() {
  display(`${bookingHead}
    <h2 id="modal-title">Book appointment</h2>
    ${notice('Preview only. These are sample times. No slot will be reserved.')}
    <div class="options" role="group" aria-label="Visit type">
      <button data-mode="clinic" aria-pressed="${!choice.video}">${icon('pin')}In person</button>
      <button data-mode="video" aria-pressed="${choice.video}">${icon('video')}Video visit</button>
    </div>
    <label class="control-label" for="category">Appointment type</label>
    <select id="category">${Object.entries(categories).map(([key,name])=>`<option value="${key}" ${choice.category===key?'selected':''}>${name}</option>`).join('')}</select>
    <div class="date-label"><span class="control-label" id="date-label"></span><button class="link" id="dates"></button></div>
    <div class="options days" role="group" aria-label="Sample dates"></div>
    <span class="control-label">Sample times (SAST)</span>
    <div class="options times" role="group" aria-label="Sample times">${times.map((t,i)=>`<button data-time="${i}" aria-pressed="${choice.time===i}">${t}</button>`).join('')}</div>
    <button id="review" class="pill primary submit" ${choice.time===null?'disabled':''}>Review appointment</button>`);
  const select=find('#category');
  function updateMode(video){
    choice.video=video;
    if(video&&choice.category==='work')choice.category='general';
    select.value=choice.category;
    find('option[value="work"]',select).disabled=video;
    all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mode==='video')===video)));
    find('.note span',content).textContent=video?'Video visits are coming soon. This preview won’t book a call.':choice.category==='work'?'Workplace visits are planned. This preview won’t reserve a slot.':'Preview only. These are sample times. No slot will be reserved.';
  }
  updateMode(choice.video);
  all('[data-mode]').forEach(b=>b.onclick=()=>updateMode(b.dataset.mode==='video'));
  select.onchange=()=>{choice.category=select.value;updateMode(choice.video)};
  function paintDays(){
    const start=choice.day>=5?5:0;
    find('#date-label').textContent=dayText();
    find('#dates').textContent=start?'Earlier dates':'More dates';
    find('.days').innerHTML=days.slice(start,start+5).map((d,i)=>`
      <button data-day="${start+i}" aria-label="${fmt(d,{weekday:'long',day:'numeric',month:'long'})}" aria-pressed="${choice.day===start+i}">
      <small>${fmt(d,{weekday:'short'})}</small><b>${d.getUTCDate()}</b><small>${fmt(d,{month:'short'})}</small></button>`).join('');
  }
  paintDays();
  function pickDay(day){
    if(choice.day===day)return;
    choice.day=day;
    choice.time=null;
    all('[data-time]').forEach(t=>t.setAttribute('aria-pressed','false'));
    find('#review').disabled=true;
    paintDays();
    find('[data-day="'+day+'"]').focus({preventScroll:true});
  }
  find('#dates').onclick=()=>pickDay(choice.day>=5?0:5);
  find('.days').onclick=e=>{
    const b=e.target.closest('button[data-day]');
    if(b)pickDay(Number(b.dataset.day));
  };
  all('[data-time]').forEach(btn=>btn.onclick=()=>{
    choice.time=Number(btn.dataset.time);
    all('[data-time]').forEach(t=>t.setAttribute('aria-pressed',String(btn===t)));
    find('#review').disabled=false;
  });
  find('#review').onclick=()=>{if(choice.time!==null)review()};
}
function review(){
  const rows=[
    ['Visit',categories[choice.category]],['Where',choice.video?'One-to-one video call':'99 Main Street, Tsolo'],
    ['Date',dayText()],['Time',times[choice.time]+' SAST']
  ];
  display(`${bookingHead}
    <h2 id="modal-title">Your visit preview</h2>
    ${notice('No booking has been made. Arrange a real visit directly with reception.')}
    <dl class="summary">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <label class="switch"><input type="checkbox" id="reminder" ${choice.reminder?'checked':''}>Preview a WhatsApp reminder</label>
    <p id="message" class="message" ${choice.reminder?'':'hidden'}><b>Example only · No message sent</b>Your Tsolo Medics appointment is on ${dayText()} at ${times[choice.time]} SAST. Please contact reception if you need to change your visit.</p>
    <div class="actions"><button class="pill outline" id="change">Change details</button><button class="pill primary" data-close>Done</button></div>`);
  find('#change').onclick=calendar;
  find('#reminder').onchange=e=>{choice.reminder=e.target.checked;find('#message').hidden=!choice.reminder};
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.service)service(button.dataset.service);
  if(button.dataset.book)startBooking(button.dataset.book);
  if(button.id==='close-button'||button.hasAttribute('data-close'))modal.close();
});
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
modal.addEventListener('close',()=>{choice=null;days=[];content.replaceChildren()});
