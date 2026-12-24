/* Home page: inquiry form (posts to /inquire.php, same fields as before) and date/time slot picker. */
(function(){
'use strict';
var W=window.WK,el=W.el,f=document.getElementById('f');if(!f)return;
var note=document.getElementById('note'),btn=document.getElementById('send'),dtb=document.getElementById('dtbtn'),dtt=document.getElementById('dttxt');
var pd=f.elements.preferred_date,pt=f.elements.preferred_time,tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
var hc=W.humanField('/human-check.php',document.getElementById('hcq'),document.getElementById('hca'));
f.addEventListener('focusin',function(){if(hc.stale())hc.load()},{once:false});
hc.load();

/* ---- slot picker: 09:00 to 18:00, 30 minute starts, 90 minute sessions, no past times ---- */
var pad=function(n){return String(n).padStart(2,'0')},key=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
function parse(k){var p=k.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])}
function slots(k){var out=[],now=new Date();for(var h=9;h<18;h++)for(var m=0;m<60;m+=30){var s=parse(k);s.setHours(h,m,0,0);var e=new Date(s.getTime()+90*6e4);if(e.getHours()>18||(e.getHours()===18&&e.getMinutes()>0)||s<=now)continue;out.push({v:pad(h)+':'+pad(m),l:s.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})})}return out}
function label(k,tm){var d=parse(k).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'});var s=parse(k),p=tm.split(':');s.setHours(+p[0],+p[1]);return d+' · '+s.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}
function openPicker(){
 var now=new Date(),vy=now.getFullYear(),vm=now.getMonth(),selD=pd.value||null,selT=pt.value?pt.value.split(' ')[0]:null,today=key(now);
 if(selD){var sd=parse(selD);vy=sd.getFullYear();vm=sd.getMonth()}
 var box=el('div',{class:'cal'}),head=el('div',{class:'calh'}),grid=el('div',{class:'cg',role:'grid'}),times=el('div'),ok=el('button',{class:'btn pri',type:'button',text:'Confirm'});
 var title=el('b',{id:'m-title'}),prev=el('button',{type:'button','aria-label':'Previous month',text:'‹'}),next=el('button',{type:'button','aria-label':'Next month',text:'›'});
 head.appendChild(prev);head.appendChild(title);head.appendChild(next);
 function draw(){
  title.textContent=new Date(vy,vm,1).toLocaleDateString(undefined,{month:'long',year:'numeric'});
  prev.disabled=(vy===now.getFullYear()&&vm<=now.getMonth());grid.textContent='';
  ['S','M','T','W','T','F','S'].forEach(function(d){grid.appendChild(el('i',{text:d}))});
  for(var i=0;i<new Date(vy,vm,1).getDay();i++)grid.appendChild(el('span'));
  for(var d=1;d<=new Date(vy,vm+1,0).getDate();d++){(function(d){var k=vy+'-'+pad(vm+1)+'-'+pad(d),b=el('button',{type:'button',text:String(d),'aria-label':parse(k).toDateString()});
   if(slots(k).length===0)b.disabled=true;if(k===today)b.className+=' today';if(k===selD)b.className+=' sel';
   b.addEventListener('click',function(){selD=k;selT=null;draw()});grid.appendChild(b)})(d)}
  times.textContent='';
  if(!selD)times.appendChild(el('p',{class:'hint2',text:'Select a date to see open times.'}));
  else{var s=slots(selD);times.appendChild(el('span',{class:'cap',text:'AVAILABLE TIMES'+(tz?' ('+tz+')':'')}));
   if(!s.length)times.appendChild(el('p',{class:'hint2',text:'No open times on this date. Try another day.'}));
   else{var g=el('div',{class:'slots'});s.forEach(function(x){var b=el('button',{type:'button',text:x.l});if(x.v===selT)b.className='sel';b.addEventListener('click',function(){selT=x.v;draw()});g.appendChild(b)});times.appendChild(g)}}
  ok.disabled=!(selD&&selT)}
 prev.addEventListener('click',function(){vm--;if(vm<0){vm=11;vy--}draw()});next.addEventListener('click',function(){vm++;if(vm>11){vm=0;vy++}draw()});
 ok.addEventListener('click',function(){if(!(selD&&selT))return;pd.value=selD;pt.value=selT+(tz?' '+tz:'');dtt.textContent=label(selD,selT);dtt.className='';W.closeModal()});
 box.appendChild(head);box.appendChild(grid);box.appendChild(times);box.appendChild(el('div',{class:'rowb'},[ok]));
 W.openModal([el('h3',{text:'Pick a preferred slot',style:'margin-bottom:16px;padding-right:50px'}),box]);draw()}
dtb.addEventListener('click',openPicker);

/* ---- students get a short form; everyone else also picks a time ---- */
var byId=function(i){return document.getElementById(i)},touched=false;
function who(){var a=f.querySelector('input[name=audience]:checked');return a?a.value:''}
function mode(){var s=who()==='Student';
 [].forEach.call(f.querySelectorAll('.bk'),function(x){x.hidden=s});
 byId('phl').textContent=s?'PHONE (OPTIONAL)':'PHONE';byId('orl').textContent=s?'UNIVERSITY OR SCHOOL (OPTIONAL)':'ORGANIZATION OR SCHOOL (OPTIONAL)';
 byId('msn').textContent=s?'02':'03';byId('msh').textContent=s?'Your message':'The problem';byId('msl').textContent=s?'WHAT WOULD YOU LIKE TO CONNECT ABOUT?':'WHAT IS THE PROBLEM?';
 byId('sendt').textContent=s?'Connect':'Send inquiry';byId('wte').textContent=s?'For students':'Book a 1:1';byId('wth').textContent=s?'Students, let\u2019s connect':'Tell me the problem'}
function pick(v){if(touched)return;var r=f.querySelector('input[name=audience][value='+v+']');if(r){r.checked=true;mode()}}
[].forEach.call(f.querySelectorAll('input[name=audience]'),function(r){r.addEventListener('change',function(){touched=true;mode()})});
function fromHash(){if(location.hash==='#student')pick('Student');else if(location.hash==='#contact')pick('Individual')}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href$="#contact"],a[href$="#student"]');if(a)pick(/#student$/.test(a.getAttribute('href'))?'Student':'Individual')});
addEventListener('hashchange',fromHash);mode();fromHash();

/* ---- submit ---- */
var EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function say(m,bad){note.textContent=m;note.className='note'+(m?(bad?' bad':' good'):'')}
f.addEventListener('submit',function(e){e.preventDefault();
 var g=function(n){return (f.elements[n].value||'').trim()},aud=f.querySelector('input[name=audience]:checked'),stu=who()==='Student',sent=byId('sendt'),lab=sent.textContent;
 if(g('website')!=='')return;
 if(g('full_name').length<2)return say('Please enter your name.',1),f.elements.full_name.focus();
 if(!EMAIL.test(g('email')))return say('Please enter a valid email.',1),f.elements.email.focus();
 if(!(stu&&!g('phone'))&&g('phone').replace(/\D+/g,'').length<7)return say('Please enter a valid phone number.',1),f.elements.phone.focus();
 if(!aud)return say('Please choose who you are.',1);
 if(!stu&&(!pd.value||!pt.value))return say('Please pick a preferred date and time.',1),dtb.focus();
 if(!stu&&!g('mode'))return say('Please choose Online or Onsite.',1),f.elements.mode.focus();
 if(g('message').length<10)return say('Please write a little more (at least 10 characters).',1),f.elements.message.focus();
 var h=hc.get();if(!h)return say('Please answer the quick check.',1),document.getElementById('hca').focus();
 var body={full_name:g('full_name'),email:g('email'),phone:g('phone'),audience:aud.value,organization:g('organization'),preferred_date:stu?'':pd.value,preferred_time:stu?'':pt.value,mode:stu?'':g('mode'),message:g('message'),website:'',hc_token:h.hc_token,hc_answer:h.hc_answer};
 btn.disabled=true;sent.textContent='Sending…';say('');
 fetch('/inquire.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  .then(function(r){return r.json().catch(function(){return {ok:false,error:'Unexpected reply from the server. Please try again.'}}).then(function(j){return {ok:r.ok&&j&&j.ok,j:j||{}}})})
  .then(function(x){if(x.ok){say((x.j.message||'Thank you. I will read this and email you back.')+(x.j.inquiry_id?' Reference: '+x.j.inquiry_id:''));f.reset();f.querySelector('input[name=audience][value='+aud.value+']').checked=true;pd.value=pt.value='';dtt.textContent='Select date & time';dtt.className='ph'}else say(x.j.error||'Could not send. Please try again.',1);hc.reload()})
  .catch(function(){say('Network problem. Please check your connection and try again.',1);hc.reload()})
  .then(function(){btn.disabled=false;sent.textContent=lab});
});
})();
