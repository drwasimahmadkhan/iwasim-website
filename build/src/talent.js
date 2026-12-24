/* Talent hub: job seekers create a profile, recruiters search and write. Talks to /api/talent.php. */
(function(){
'use strict';
var W=window.WK,el=W.el,$=function(s,c){return (c||document).querySelector(s)},$$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
var API='/api/talent.php';
function api(action,data){var o={cache:'no-store',credentials:'same-origin'};if(data){o.method='POST';o.headers={'Content-Type':'application/json'};o.body=JSON.stringify(data)}
 return fetch(API+'?action='+action,o).then(function(r){return r.json().catch(function(){return {error:'Unexpected reply from the server.'}}).then(function(j){if(!r.ok||j.error)throw new Error(j.error||'Request failed.');return j})},function(){throw new Error('Network problem. Please check your connection.')})}
var SK='wk-talent';
function saved(){try{return JSON.parse(localStorage.getItem(SK)||'null')}catch(e){return null}}
function keep(v){try{if(v)localStorage.setItem(SK,JSON.stringify(v));else localStorage.removeItem(SK)}catch(e){}}
var SUGG=['Python','JavaScript','React','SQL','Machine Learning','Data analysis','UI/UX','Excel','Communication','Node.js','Java','Cloud'];
var PAL=[['#9fd3ff','#1c6fc4'],['#8fb8ff','#1b46b8'],['#8fe3ff','#0b6e96'],['#b0b9ff','#3037a8'],['#86e0e0','#0b6470'],['#a9c4e8','#2b4f86']];
function pal(n){var h=0;for(var i=0;i<(n||'').length;i++)h=(h*31+n.charCodeAt(i))>>>0;return PAL[h%PAL.length]}
function initials(n){var p=(n||'').trim().split(/\s+/).filter(Boolean);return ((p[0]||'?')[0]+((p[1]||'')[0]||'')).toUpperCase()}
function https(u){return typeof u==='string'&&/^https:\/\/[^\s]+$/i.test(u)}
var EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------- cards ---------- */
function cardEl(p,o){o=o||{};var c=el('article',{class:'pc2'});
 var col=pal(p.name),av=el('div',{class:'av',text:initials(p.name)});av.style.setProperty('--l',col[0]);av.style.setProperty('--d',col[1]);
 c.appendChild(el('div',{class:'ph2'},[av,el('div',null,[el('h4',{text:p.name||'Your name'}),el('div',{class:'hl',text:p.headline||'Your headline'})])]));
 var meta=el('div',{class:'meta2'});[p.level,p.location,p.mode,p.avail].forEach(function(x){if(x)meta.appendChild(el('span',{class:'mt',text:x}))});c.appendChild(meta);
 var sk=el('div',{class:'meta2'});(p.skills||[]).slice(0,8).forEach(function(s){var m=o.req&&o.req.indexOf(s.toLowerCase())>-1;sk.appendChild(el('span',{class:m?'tchip m':'tchip',text:s}))});c.appendChild(sk);
 if(o.score!=null){var b=el('div',{class:'bar2'}),i=el('i');i.style.width=o.score+'%';b.appendChild(i);c.appendChild(el('div',{class:'match'},[el('span',{text:'MATCH '+o.score+'%'}),b]))}
 if(!o.preview){var a=el('div',{class:'acts'});
  var v=el('button',{class:'btn soft sm',type:'button',text:'View profile'});v.addEventListener('click',function(){openProfile(p)});
  var k=el('button',{class:'btn pri sm',type:'button',text:'Contact'});k.addEventListener('click',function(){openContact(p)});
  a.appendChild(v);a.appendChild(k);c.appendChild(a)}
 return c}

function openProfile(p){
 var col=pal(p.name),av=el('div',{class:'av',text:initials(p.name)});av.style.setProperty('--l',col[0]);av.style.setProperty('--d',col[1]);
 var n=[el('div',{class:'ph2',style:'padding-right:50px'},[av,el('div',null,[el('h3',{id:'m-title',text:p.name,style:'padding:0'}),el('div',{class:'hl',text:p.headline,style:'color:var(--muted);font-weight:700'})])])];
 var meta=el('div',{class:'meta2',style:'margin-top:16px'});[p.level,p.location,p.mode,p.avail].forEach(function(x){if(x)meta.appendChild(el('span',{class:'mt',text:x}))});n.push(meta);
 if(p.about){n.push(el('h5',{text:'ABOUT'}));n.push(el('p',{text:p.about}))}
 if(p.education){n.push(el('h5',{text:'EDUCATION'}));n.push(el('p',{text:p.education}))}
 n.push(el('h5',{text:'SKILLS'}));var sk=el('div',{class:'meta2'});(p.skills||[]).forEach(function(s){sk.appendChild(el('span',{class:'tchip',text:s}))});n.push(sk);
 var L=[];[['LinkedIn',p.links&&p.links.linkedin],['GitHub / portfolio',p.links&&p.links.site]].forEach(function(x){if(https(x[1]))L.push(el('p',null,[x[0]+': ',el('a',{class:'lk',href:x[1],target:'_blank',rel:'noopener noreferrer',text:x[1]})]))});
 if(L.length){n.push(el('h5',{text:'LINKS'}));L.forEach(function(x){n.push(x)})}
 var b=el('div',{class:'rowb',style:'margin-top:26px'}),k=el('button',{class:'btn pri',type:'button',text:'Contact '+p.name.split(' ')[0]});k.addEventListener('click',function(){openContact(p)});b.appendChild(k);n.push(b);
 n.push(el('p',{class:'hint2',style:'margin-top:12px',text:'Email addresses stay private. Your message is relayed through the site.'}));
 W.openModal(n)}

function openContact(p){
 var f=el('form',{novalidate:'novalidate'}),g=el('div',{class:'fgrid'}),first=p.name.split(' ')[0];
 f.appendChild(el('h3',{id:'m-title',text:'Message '+p.name,style:'padding-right:50px'}));
 f.appendChild(el('p',{class:'hint2',style:'margin:6px 0 18px',text:'Be specific about the role. '+first+' sees your name, company and email, and replies if interested. Dr. Wasim can also see this message, to make sure it is delivered.'}));
 function fld(id,lab,attrs,full,tag){var l=el('label',{class:full?'full':'',for:id}),sp=el('span',{text:lab});l.appendChild(sp);var i=el(tag||'input',Object.assign({id:id},attrs||{}));l.appendChild(i);g.appendChild(l);return i}
 fld('c-name','YOUR NAME',{autocomplete:'name',maxlength:'80'});fld('c-co','COMPANY',{autocomplete:'organization',maxlength:'80'});
 fld('c-mail','WORK EMAIL',{type:'email',autocomplete:'email',maxlength:'120'});fld('c-role','ROLE YOU ARE HIRING FOR',{maxlength:'80'});
 fld('c-msg','MESSAGE',{maxlength:'800',placeholder:'Why you think there is a match, and what happens next.'},true,'textarea');
 var hl=el('label',{class:'full',for:'c-hc'}),hs=el('span',{class:'hcq',text:'QUICK CHECK'});hl.appendChild(hs);var hi=el('input',{id:'c-hc',inputmode:'numeric',autocomplete:'off',maxlength:'3'});hl.appendChild(hi);g.appendChild(hl);
 var hp=el('input',{type:'text',name:'website',tabindex:'-1',autocomplete:'off','aria-hidden':'true',class:'hp'});g.appendChild(hp);
 var er=el('div',{class:'full err',role:'alert'}),send=el('button',{class:'btn pri',type:'submit',text:'Send message'});g.appendChild(er);g.appendChild(el('div',{class:'full rowb'},[send]));f.appendChild(g);
 var hc=W.humanField(API+'?action=challenge',hs,hi);hc.load();
 f.addEventListener('submit',function(e){e.preventDefault();er.textContent='';var v=function(id){return $('#'+id,f).value.trim()};
  function bad(m,id){er.textContent=m;$('#'+id,f).focus()}
  if(hp.value)return;
  if(v('c-name').length<2)return bad('Enter your name.','c-name');if(v('c-co').length<2)return bad('Enter your company.','c-co');
  if(!EMAIL.test(v('c-mail')))return bad('Enter a valid work email.','c-mail');if(v('c-msg').length<20)return bad('Write at least 20 characters so the candidate knows what you offer.','c-msg');
  var h=hc.get();if(!h)return bad('Answer the quick check.','c-hc');
  send.disabled=true;send.textContent='Sending…';
  api('contact',{to:p.id,name:v('c-name'),company:v('c-co'),email:v('c-mail'),role:v('c-role'),message:v('c-msg'),website:'',hc_token:h.hc_token,hc_answer:h.hc_answer}).then(function(r){
   var d=el('button',{class:'btn pri',type:'button',text:'Done'});d.addEventListener('click',W.closeModal);
   W.openModal([el('h3',{id:'m-title',text:'Message sent'}),el('p',{style:'margin-top:12px',text:r.emailed===false?first+' will see it in their inbox on the site. Email delivery to them is delayed, so a reply may take longer.':first+' has your message by email and can reply to '+v('c-mail')+'.'}),el('div',{class:'rowb',style:'margin-top:22px'},[d])])
  }).catch(function(x){er.textContent=x.message;send.disabled=false;send.textContent='Send message';hc.reload()})});
 W.openModal([f])}

/* ---------- seeker ---------- */
var tags=[],tagsEl=$('#tags'),skillIn=$('#s-skill'),sf=$('#sf'),mine=saved(),loaded=null;
var shc=W.humanField(API+'?action=challenge',$('#s-hcq'),$('#s-hc'));
function renderTags(){tagsEl.textContent='';tags.forEach(function(t,i){var b=el('button',{type:'button','aria-label':'Remove '+t,text:'×'});b.addEventListener('click',function(){tags.splice(i,1);renderTags();updateLive()});tagsEl.appendChild(el('span',{class:'tchip'},[t,b]))});
 $$('button',$('#sugg')).forEach(function(b){b.setAttribute('aria-pressed',tags.map(function(x){return x.toLowerCase()}).indexOf(b.textContent.toLowerCase())>-1)})}
function addTag(t){t=t.trim().replace(/\s+/g,' ');if(!t||t.length>30||tags.length>=15)return;if(tags.map(function(x){return x.toLowerCase()}).indexOf(t.toLowerCase())>-1)return;tags.push(t);renderTags();updateLive()}
skillIn.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===','){e.preventDefault();addTag(skillIn.value);skillIn.value=''}else if(e.key==='Backspace'&&!skillIn.value&&tags.length){tags.pop();renderTags();updateLive()}});
skillIn.addEventListener('blur',function(){if(skillIn.value.trim()){addTag(skillIn.value);skillIn.value=''}});
SUGG.forEach(function(s){var b=el('button',{type:'button','aria-pressed':'false',text:s});b.addEventListener('click',function(){var i=tags.map(function(x){return x.toLowerCase()}).indexOf(s.toLowerCase());if(i>-1)tags.splice(i,1);else addTag(s);renderTags();updateLive()});$('#sugg').appendChild(b)});
function formData(){var g=function(id){return $('#'+id).value.trim()};return {name:g('s-name'),email:g('s-email'),headline:g('s-head'),level:g('s-level'),avail:g('s-avail'),location:g('s-loc'),mode:g('s-mode'),skills:tags.slice(),education:g('s-edu'),about:g('s-about'),links:{linkedin:g('s-li'),site:g('s-gh')}}}
function updateLive(){var l=$('#live');l.textContent='';l.appendChild(cardEl(formData(),{preview:true}))}
['s-name','s-head','s-level','s-avail','s-loc','s-mode','s-edu'].forEach(function(id){$('#'+id).addEventListener('input',updateLive);$('#'+id).addEventListener('change',updateLive)});
function fillForm(p){var set=function(id,v){$('#'+id).value=v||''};set('s-name',p.name);set('s-email',p.email);set('s-head',p.headline);set('s-level',p.level);set('s-avail',p.avail||'Immediately');set('s-loc',p.location);set('s-mode',p.mode||'Remote');set('s-edu',p.education);set('s-about',p.about);set('s-li',p.links&&p.links.linkedin);set('s-gh',p.links&&p.links.site);$('#s-consent').checked=true;tags=(p.skills||[]).slice();renderTags();updateLive()}
function setStatus(st){var s=$('#pstatus');s.textContent='';if(!st)return;var map={pending:['WAITING FOR APPROVAL',''],approved:['LIVE: RECRUITERS CAN FIND YOU','live'],rejected:['NOT APPROVED','no']};s.appendChild(el('span',{class:'stat '+map[st][1],text:map[st][0]}))}
function setMode(has){$('#s-save').textContent=has?'Update my profile':'Save my profile';$('#s-del').hidden=!has;$('#hcrow').hidden=has;$('#s-title').textContent=has?'Your profile':'Create your profile';$('#restore').hidden=has;$('#forget').hidden=!has;if(!has)shc.load()}
function renderInbox(ms){var box=$('#inbox');box.textContent='';
 if(!mine){$('#msub').textContent='Save your profile to receive messages.';box.appendChild(el('div',{class:'empty',text:'No profile yet.'}));return}
 $('#msub').textContent=ms.length?ms.length+' message'+(ms.length>1?'s':'')+' from recruiters.':'Recruiter messages appear here and arrive by email too.';
 if(!ms.length){box.appendChild(el('div',{class:'empty',text:'No messages yet.'}));return}
 ms.forEach(function(m){var mail=EMAIL.test(m.from_email)?el('a',{href:'mailto:'+m.from_email,text:m.from_email,style:'color:var(--acc);font-weight:800'}):null;
  box.appendChild(el('div',{class:'msg'},[el('b',{text:m.from_name+' · '+m.company}),el('small',{text:(m.role?m.role+' · ':'')+new Date(m.created*1000).toLocaleDateString()}),el('p',{text:m.body}),mail]))})}
function loadMine(){if(!mine){setMode(false);renderInbox([]);updateLive();return Promise.resolve()}
 return api('mine',{id:mine.id,key:mine.key}).then(function(r){fillForm(r.profile);setStatus(r.profile.status);setMode(true);renderInbox(r.messages||[])})
  .catch(function(e){if(/Invalid/.test(e.message)){mine=null;keep(null);setMode(false);renderInbox([]);$('#s-err').textContent='Your saved profile was not found. You can create a new one.'}else{$('#s-err').textContent=e.message}})}
sf.addEventListener('submit',function(e){e.preventDefault();var er=$('#s-err'),ok=$('#s-ok'),btn=$('#s-save');er.textContent='';ok.textContent='';var d=formData();
 function bad(m,id){er.textContent=m;$('#'+id).focus()}
 if(d.name.length<2)return bad('Enter your full name.','s-name');
 if(!EMAIL.test(d.email))return bad('Enter a valid email. It stays private.','s-email');
 if(d.headline.length<3)return bad('Add a short headline.','s-head');
 if(!d.level)return bad('Choose your experience level.','s-level');
 if(!d.skills.length)return bad('Add at least one skill.','s-skill');
 if(d.links.linkedin&&!https(d.links.linkedin))return bad('LinkedIn link must start with https://','s-li');
 if(d.links.site&&!https(d.links.site))return bad('Portfolio link must start with https://','s-gh');
 if(!$('#s-consent').checked)return bad('Please tick the box to show your profile to recruiters.','s-consent');
 d.consent=true;d.website=$('#s-web').value;var label=btn.textContent;
 if(!mine){var h=shc.get();if(!h)return bad('Answer the quick check.','s-hc');d.hc_token=h.hc_token;d.hc_answer=h.hc_answer;btn.disabled=true;btn.textContent='Saving…';
  api('create',d).then(function(r){mine={id:r.id,key:r.key};keep(mine);var code=r.id+'.'+r.key,cp=el('button',{class:'btn soft sm',type:'button',text:'Copy code'}),dn=el('button',{class:'btn pri',type:'button',text:'Done'});
   cp.addEventListener('click',function(){if(navigator.clipboard)navigator.clipboard.writeText(code).then(function(){cp.textContent='Copied'},function(){})});dn.addEventListener('click',W.closeModal);
   W.openModal([el('h3',{id:'m-title',text:'Profile submitted',style:'padding-right:50px'}),el('p',{style:'margin-top:12px',text:r.status==='approved'?'Your profile is live.':'Dr. Wasim reviews every profile first. You will be visible to recruiters once it is approved.'}),
    el('h5',{text:'YOUR PROFILE CODE'}),el('code',{class:'code',text:code}),el('p',{class:'hint2',text:'Keep this code. It lets you edit or delete your profile from any device. It is already saved in this browser.'}),el('div',{class:'rowb',style:'margin-top:22px'},[cp,dn])]);
   return loadMine()}).catch(function(x){er.textContent=x.message;shc.reload()}).then(function(){btn.disabled=false;if(btn.textContent==='Saving…')btn.textContent=label})}
 else{btn.disabled=true;btn.textContent='Saving…';d.id=mine.id;d.key=mine.key;
  api('update',d).then(function(r){ok.textContent=r.status==='pending'?'Saved. Your changes are waiting for approval.':'Saved.';return loadMine()}).catch(function(x){er.textContent=x.message}).then(function(){btn.disabled=false;btn.textContent='Update my profile'})}});
var delArm=null;
$('#s-del').addEventListener('click',function(){var b=this;if(!delArm){b.textContent='Click again to confirm';delArm=setTimeout(function(){b.textContent='Delete my profile';delArm=null},4000);return}
 clearTimeout(delArm);delArm=null;b.disabled=true;api('delete',{id:mine.id,key:mine.key}).then(function(){mine=null;keep(null);sf.reset();tags=[];renderTags();setStatus(null);setMode(false);renderInbox([]);updateLive();$('#s-ok').textContent='Your profile was deleted.'}).catch(function(x){$('#s-err').textContent=x.message}).then(function(){b.disabled=false;b.textContent='Delete my profile'})});
$('#forget').addEventListener('click',function(){mine=null;keep(null);sf.reset();tags=[];renderTags();setStatus(null);setMode(false);renderInbox([]);updateLive()});
$('#r-go').addEventListener('click',function(){var v=$('#r-code').value.trim().split('.'),er=$('#r-err');er.textContent='';if(v.length!==2||!v[0]||!v[1]){er.textContent='Paste the code exactly as shown when you created your profile.';return}
 mine={id:v[0],key:v[1]};api('mine',{id:mine.id,key:mine.key}).then(function(){keep(mine);$('#r-code').value='';return loadMine()}).catch(function(x){mine=null;er.textContent=x.message})});

/* ---------- recruiter ---------- */
var all=[],req=[];
function rebuildSkills(){var counts={},names={};all.forEach(function(p){(p.skills||[]).forEach(function(s){var k=s.toLowerCase();counts[k]=(counts[k]||0)+1;if(!names[k])names[k]=s})});
 var keys=Object.keys(counts).sort(function(a,b){return counts[b]-counts[a]||a.localeCompare(b)}).slice(0,18),box=$('#r-skills');box.textContent='';
 if(!keys.length)box.appendChild(el('span',{class:'hint2',text:'Skills appear here once candidates join.'}));
 keys.forEach(function(k){var b=el('button',{type:'button','aria-pressed':req.indexOf(k)>-1?'true':'false',text:names[k]});b.addEventListener('click',function(){var i=req.indexOf(k);if(i>-1)req.splice(i,1);else req.push(k);b.setAttribute('aria-pressed',req.indexOf(k)>-1);renderResults()});box.appendChild(b)})}
function renderResults(){var q=$('#r-q').value.trim().toLowerCase(),lv=$('#r-level').value,md=$('#r-mode').value,av=$('#r-avail').value,so=$('#r-sort').value;
 var out=all.map(function(p){var have=(p.skills||[]).map(function(s){return s.toLowerCase()});var m=req.filter(function(r){return have.indexOf(r)>-1}).length;return {p:p,score:req.length?Math.round(100*m/req.length):null,m:m}}).filter(function(x){var p=x.p;
  if(lv&&p.level!==lv)return false;if(md&&p.mode!==md)return false;if(av&&p.avail!==av)return false;if(req.length&&x.m===0)return false;
  if(q){var hay=[p.name,p.headline,p.location,p.about,p.education].concat(p.skills||[]).join(' ').toLowerCase();if(hay.indexOf(q)<0)return false}return true});
 out.sort(function(a,b){if(so==='match'&&req.length&&b.score!==a.score)return b.score-a.score;return (b.p.created||0)-(a.p.created||0)});
 var g=$('#r-grid');g.textContent='';$('#r-count').textContent=out.length+' candidate'+(out.length===1?'':'s')+(req.length?' with at least one required skill':'');
 if(!out.length){g.style.display='block';g.appendChild(el('div',{class:'empty',text:all.length?'No candidates match. Try fewer skills or clear the filters.':'No profiles yet. Job seekers who create a profile will appear here.'}));return}
 g.style.display='';out.forEach(function(x){g.appendChild(cardEl(x.p,{req:req,score:x.score}))})}
function loadList(){$('#r-count').textContent='Loading…';return api('list').then(function(r){all=r.profiles||[];rebuildSkills();renderResults()}).catch(function(x){$('#r-count').textContent='';var g=$('#r-grid');g.textContent='';g.style.display='block';g.appendChild(el('div',{class:'empty',text:'Could not load candidates. '+x.message}))})}
$('#r-q').addEventListener('input',renderResults);['r-level','r-mode','r-avail','r-sort'].forEach(function(id){$('#'+id).addEventListener('change',renderResults)});
$('#r-reset').addEventListener('click',function(){req=[];$('#r-q').value='';['r-level','r-mode','r-avail'].forEach(function(id){$('#'+id).value=''});$('#r-sort').value='match';rebuildSkills();renderResults()});

/* ---------- tabs ---------- */
var listed=false;
function setTab(n){var s=n==='seeker';$('#tab-seeker').setAttribute('aria-selected',s);$('#tab-recruiter').setAttribute('aria-selected',!s);$('#pane-seeker').hidden=!s;$('#pane-recruiter').hidden=s;if(!s&&!listed){listed=true;loadList()}if(s&&mine&&loaded)loadMine();loaded=true}
function route(){setTab(location.hash==='#recruiter'?'recruiter':'seeker')}
$('#tab-seeker').addEventListener('click',function(){location.hash='seeker'});$('#tab-recruiter').addEventListener('click',function(){location.hash='recruiter'});
$$('#tab-seeker,#tab-recruiter').forEach(function(b){b.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();location.hash=b.id==='tab-seeker'?'recruiter':'seeker'}})});
addEventListener('hashchange',route);
renderTags();updateLive();loadMine();route();
})();
