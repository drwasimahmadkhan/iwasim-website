/* Admin panel: approve or reject talent profiles. Token is kept only for this browser tab. */
(function(){
'use strict';
var W=window.WK,el=W.el,$=function(s){return document.querySelector(s)};
var LAPI='/api/lectures_admin.php',API='/api/admin.php',TK='wk-admin',status='all',token='';
try{token=sessionStorage.getItem(TK)||''}catch(e){}
function api(path,data,base){var h={'X-Admin-Token':token},o={cache:'no-store',headers:h};if(data){o.method='POST';h['Content-Type']='application/json';o.body=JSON.stringify(data)}
 return fetch((base||API)+path,o).then(function(r){return r.json().catch(function(){return {error:'Unexpected reply from the server.'}}).then(function(j){if(r.status===401){var e=new Error('Wrong admin token.');e.auth=true;throw e}if(!r.ok||j.error)throw new Error(j.error||'Request failed.');return j})},function(){throw new Error('Network problem.')})}
function show(logged){$('#login').hidden=logged;$('#panel').hidden=!logged;if(logged)setMain(curMain)}
var curMain='prof';
function setMain(n){curMain=n;['prof','lec','inq','msg','mail'].forEach(function(k){$('#pane-'+k).hidden=n!==k;$('#m-'+k).setAttribute('aria-pressed',n===k)});if(n==='lec')loadLec();if(n==='msg')loadMsgs();if(n==='inq')loadInq();if(n==='mail')loadMail()}
function msg(t,bad){var m=$('#amsg');m.textContent=t||'';m.className=bad?'err':'ok'}
function row(p){
 var c=el('article',{class:'pc2'}),st=el('span',{class:'stat '+(p.status==='approved'?'live':p.status==='rejected'?'no':''),text:p.status.toUpperCase()});
 c.appendChild(st);c.appendChild(el('div',null,[el('h4',{text:p.name}),el('div',{class:'hl',text:p.headline})]));
 c.appendChild(el('p',{class:'abt'},['Email: ',el('a',{href:'mailto:'+p.email,text:p.email})]));
 var meta=el('div',{class:'meta2'});[p.level,p.location,p.mode,p.avail,p.msgs+' message'+(p.msgs===1?'':'s')].forEach(function(x){if(x)meta.appendChild(el('span',{class:'mt',text:x}))});c.appendChild(meta);
 var sk=el('div',{class:'meta2'});(p.skills||[]).forEach(function(s){sk.appendChild(el('span',{class:'tchip',text:s}))});c.appendChild(sk);
 if(p.education)c.appendChild(el('p',{class:'abt',text:'Education: '+p.education}));if(p.about)c.appendChild(el('p',{class:'abt',text:p.about}));
 [['LinkedIn',p.linkedin],['Portfolio',p.site]].forEach(function(x){if(/^https:\/\//i.test(x[1]||''))c.appendChild(el('p',{class:'abt'},[x[0]+': ',el('a',{href:x[1],target:'_blank',rel:'noopener noreferrer',text:x[1]})]))});
 c.appendChild(el('div',{class:'hint2',text:'Submitted '+new Date(p.created*1000).toLocaleString()}));
 var a=el('div',{class:'acts'});
 function act(label,cls,action,confirm){var b=el('button',{class:'btn sm '+cls,type:'button',text:label}),arm=null;b.addEventListener('click',function(){
   if(confirm&&!arm){b.textContent='Click again to confirm';arm=setTimeout(function(){b.textContent=label;arm=null},4000);return}
   clearTimeout(arm);b.disabled=true;api('?action='+action,{id:p.id}).then(function(){msg(label+' done.');load()}).catch(function(e){msg(e.message,1);b.disabled=false;b.textContent=label})});a.appendChild(b)}
 if(p.status!=='approved')act('Approve','pri','approve');
 if(p.status!=='rejected')act('Reject','soft','reject');
 act('Delete','danger','delete',true);c.appendChild(a);return c}
function load(){var list=$('#alist');
 return api('?action=list&status='+status).then(function(r){
  r.counts.all=r.counts.pending+r.counts.approved+r.counts.rejected;
  ['all','pending','approved','rejected'].forEach(function(k){$('#t-'+k).textContent=k[0].toUpperCase()+k.slice(1)+' ('+r.counts[k]+')'});
  list.textContent='';if(!r.profiles.length)list.appendChild(el('div',{class:'empty',text:status==='all'?'No profiles yet. New student profiles appear here.':'No '+status+' profiles. Open "All" to see every profile.'}));
  r.profiles.forEach(function(p){list.appendChild(row(p))})})
 .catch(function(e){if(e.auth){token='';try{sessionStorage.removeItem(TK)}catch(x){}show(false);$('#lerr').textContent=e.message}else msg(e.message,1)})}
['all','pending','approved','rejected'].forEach(function(k){$('#t-'+k).addEventListener('click',function(){status=k;['all','pending','approved','rejected'].forEach(function(j){$('#t-'+j).setAttribute('aria-pressed',j===k)});load()})});
$('#lf').addEventListener('submit',function(e){e.preventDefault();token=$('#tok').value.trim();$('#lerr').textContent='';if(!token)return;
 api('?action=list&status=pending').then(function(){try{sessionStorage.setItem(TK,token)}catch(x){}$('#tok').value='';curMain='prof';show(true);return load()}).catch(function(x){token='';$('#lerr').textContent=x.message})});
$('#exp').addEventListener('click',function(){api('?action=export').then(function(r){var u=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='talent-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},2000);msg('Backup downloaded.')}).catch(function(e){msg(e.message,1)})});
$('#out').addEventListener('click',function(){token='';try{sessionStorage.removeItem(TK)}catch(e){}show(false)});

/* ---------------- Lectures ---------------- */
var lecs=[],maxMb=0,editing='';
function lmsg(t,bad){var m=$('#lmsg');m.textContent=t||'';m.className=bad?'err':'ok'}
function mbs(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
function lapi(path,data){return api(path,data,LAPI)}
function upload(action,fd,onp){return new Promise(function(res,rej){var x=new XMLHttpRequest();x.open('POST',LAPI+'?action='+action);x.setRequestHeader('X-Admin-Token',token);
 x.upload.onprogress=function(e){if(e.lengthComputable&&onp)onp(Math.round(100*e.loaded/e.total))};
 x.onload=function(){var r;try{r=JSON.parse(x.responseText)}catch(e){r={error:'Unexpected reply. The file may be larger than the server allows ('+maxMb+' MB).'}}if(x.status>=200&&x.status<300&&!r.error)res(r);else rej(new Error(r.error||'Upload failed.'))};
 x.onerror=function(){rej(new Error('Network problem during upload.'))};x.send(fd)})}
function loadLec(){return lapi('?action=list').then(function(r){lecs=r.lectures;maxMb=r.max_upload_mb;$('#l-limit').textContent='Server upload limit: '+maxMb+' MB per file.';drawLec()}).catch(function(e){if(e.auth){token='';show(false);$('#lerr').textContent=e.message}else lmsg(e.message,1)})}
function openForm(l){editing=l?l.id:'';var f=$('#lf2');f.hidden=false;$('#l-ft').textContent=l?'Edit lecture':'New lecture';
 $('#l-title').value=l?l.title:'';$('#l-event').value=l?l.event:'';$('#l-venue').value=l?l.venue:'';$('#l-date').value=l?l.date:'';$('#l-tags').value=l?(l.tags||[]).join(', '):'';$('#l-sum').value=l?l.summary:'';$('#l-pub').checked=l?l.published:true;$('#l-err').textContent='';$('#l-title').focus();f.scrollIntoView({behavior:'smooth',block:'center'})}
$('#l-new').addEventListener('click',function(){openForm(null)});
$('#l-cancel').addEventListener('click',function(){$('#lf2').hidden=true});
$('#lf2').addEventListener('submit',function(e){e.preventDefault();var er=$('#l-err');er.textContent='';
 var d={id:editing,title:$('#l-title').value.trim(),event:$('#l-event').value.trim(),venue:$('#l-venue').value.trim(),date:$('#l-date').value,tags:$('#l-tags').value.split(',').map(function(x){return x.trim()}).filter(Boolean),summary:$('#l-sum').value.trim(),published:$('#l-pub').checked};
 if(d.title.length<3){er.textContent='Add a title (3+ characters).';return}
 var b=$('#l-save');b.disabled=true;lapi('?action=save',d).then(function(r){$('#lf2').hidden=true;lmsg(editing?'Saved.':'Lecture created. Now add the slides below.');return loadLec()}).catch(function(x){er.textContent=x.message}).then(function(){b.disabled=false})});
function resItem(l,r){var row=el('div',{class:'ares'},[el('span',{class:'rx',text:r.kind==='file'?r.ext.toUpperCase():'LINK'}),el('span',{class:'n',text:r.label+(r.kind==='file'?' ('+mbs(r.size)+')':' → '+r.url)})]);
 var d=el('button',{class:'btn sm danger',type:'button',text:'Remove'}),arm=null;d.addEventListener('click',function(){if(!arm){d.textContent='Click again';arm=setTimeout(function(){d.textContent='Remove';arm=null},4000);return}clearTimeout(arm);d.disabled=true;lapi('?action=resource_delete',{id:r.id}).then(loadLec).catch(function(e){lmsg(e.message,1);d.disabled=false})});row.appendChild(d);return row}
function addBox(l){
 var box=el('div',{class:'addbox'}),kind=el('select',{'aria-label':'Resource type'},[el('option',{value:'file',text:'Upload slides (PDF, PPTX, PPT, ODP, KEY)'}),el('option',{value:'link',text:'Add a link (Google Slides, Drive, YouTube...)'})]);
 var label=el('input',{placeholder:'Label, e.g. Slides or Recording',maxlength:'120','aria-label':'Label'}),file=el('input',{type:'file',accept:'.pdf,.pptx,.ppt,.ppsx,.pps,.odp,.key','aria-label':'Slides file'}),url=el('input',{placeholder:'https://...','aria-label':'Link',maxlength:'300'});url.hidden=true;
 var go=el('button',{class:'btn pri sm',type:'button',text:'Add'}),pr=el('div',{class:'prog2',hidden:'hidden'},[el('i')]),er=el('div',{class:'err',role:'alert'});
 kind.addEventListener('change',function(){file.hidden=kind.value!=='file';url.hidden=kind.value!=='link'});
 go.addEventListener('click',function(){er.textContent='';
  if(kind.value==='link'){go.disabled=true;lapi('?action=resource_link',{lecture_id:l.id,label:label.value.trim(),url:url.value.trim()}).then(loadLec).catch(function(e){er.textContent=e.message;go.disabled=false});return}
  if(!file.files.length){er.textContent='Choose a file first.';return}
  var fd=new FormData();fd.append('lecture_id',l.id);fd.append('label',label.value.trim());fd.append('file',file.files[0]);go.disabled=true;pr.hidden=false;
  upload('resource_upload',fd,function(p){pr.firstChild.style.width=p+'%';go.textContent=p<100?p+'%':'Saving…'}).then(loadLec).catch(function(e){er.textContent=e.message;go.disabled=false;go.textContent='Add';pr.hidden=true})});
 box.appendChild(el('span',{class:'cap',text:'ADD SLIDES OR LINK'}));box.appendChild(kind);box.appendChild(el('div',{class:'rowb'},[label,file,url,go]));box.appendChild(pr);box.appendChild(er);return box}
function coverBox(l){var f=el('input',{type:'file',accept:'.jpg,.jpeg,.png,.webp','aria-label':'Cover image'}),b=el('button',{class:'btn soft sm',type:'button',text:l.cover?'Replace cover':'Set cover'}),er=el('div',{class:'err',role:'alert'});
 b.addEventListener('click',function(){er.textContent='';if(!f.files.length){er.textContent='Choose an image (JPG, PNG or WebP, up to 4 MB).';return}var fd=new FormData();fd.append('lecture_id',l.id);fd.append('file',f.files[0]);b.disabled=true;upload('cover_upload',fd).then(loadLec).catch(function(e){er.textContent=e.message;b.disabled=false})});
 var kids=[];if(l.cover)kids.push(el('img',{class:'cvth',src:l.cover,alt:'Cover'}));return el('div',{class:'addbox'},[el('span',{class:'cap',text:'COVER IMAGE (OPTIONAL)'})].concat(kids,[el('div',{class:'rowb'},[f,b]),er]))}
function drawLec(){var list=$('#l-list');list.textContent='';if(!lecs.length)list.appendChild(el('div',{class:'empty',text:'No lectures yet. Click "New lecture".'}));
 lecs.forEach(function(l){var c=el('article',{class:'pc2'});c.appendChild(el('span',{class:'stat '+(l.published?'live':''),text:l.published?'PUBLISHED':'DRAFT (hidden)'}));
  c.appendChild(el('div',null,[el('h4',{text:l.title}),el('div',{class:'hl',text:[l.event,l.venue,l.date].filter(Boolean).join(' · ')})]));
  if(l.summary)c.appendChild(el('p',{class:'abt',text:l.summary}));
  var tg=el('div',{class:'meta2'});(l.tags||[]).forEach(function(t){tg.appendChild(el('span',{class:'mt',text:t}))});c.appendChild(tg);
  l.resources.forEach(function(r){c.appendChild(resItem(l,r))});if(!l.resources.length)c.appendChild(el('div',{class:'hint2',text:'No slides yet.'}));
  c.appendChild(addBox(l));c.appendChild(coverBox(l));
  var a=el('div',{class:'acts'}),ed=el('button',{class:'btn soft sm',type:'button',text:'Edit details'}),pb=el('button',{class:'btn '+(l.published?'soft':'pri')+' sm',type:'button',text:l.published?'Unpublish':'Publish'}),dl=el('button',{class:'btn sm danger',type:'button',text:'Delete lecture'}),arm=null;
  ed.addEventListener('click',function(){openForm(l)});
  pb.addEventListener('click',function(){pb.disabled=true;lapi('?action=save',{id:l.id,title:l.title,event:l.event,venue:l.venue,date:l.date,summary:l.summary,tags:l.tags,published:!l.published}).then(function(){lmsg(l.published?'Unpublished.':'Published. It is now on the website.');return loadLec()}).catch(function(e){lmsg(e.message,1);pb.disabled=false})});
  dl.addEventListener('click',function(){if(!arm){dl.textContent='Click again to delete everything';arm=setTimeout(function(){dl.textContent='Delete lecture';arm=null},4000);return}clearTimeout(arm);dl.disabled=true;lapi('?action=delete',{id:l.id}).then(function(){lmsg('Lecture deleted.');return loadLec()}).catch(function(e){lmsg(e.message,1);dl.disabled=false})});
  a.appendChild(ed);a.appendChild(pb);a.appendChild(dl);c.appendChild(a);list.appendChild(c)})}
/* ---------------- Connect form messages ---------------- */
function im(t,bad){var m=$('#imsg');m.textContent=t||'';m.className=bad?'err':'ok'}
function has(x){return x&&x!=='—'}
function inqRow(q){var c=el('article',{class:'pc2'}),when=new Date(q.created_at);
 c.appendChild(el('span',{class:'stat '+(q.audience==='Student'?'live':''),text:(q.audience||'Message').toUpperCase()}));
 c.appendChild(el('div',null,[el('h4',{text:q.full_name||''}),el('div',{class:'hl',text:[q.organization,q.phone].filter(has).join(' · ')})]));
 c.appendChild(el('p',{class:'abt',style:'white-space:pre-wrap',text:q.message||''}));
 var slot=[q.preferred_date,q.preferred_time,q.mode].filter(has).join(' ');if(slot)c.appendChild(el('p',{class:'abt',text:'Preferred time: '+slot}));
 c.appendChild(el('p',{class:'hint2',text:[isNaN(when)?'':when.toLocaleString(),q.email,q.id].filter(Boolean).join(' · ')}));
 c.appendChild(el('div',{class:'acts'},[el('a',{class:'btn pri sm',target:'_blank',rel:'noopener noreferrer',text:'Reply in Gmail',href:'https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(q.email||'')+'&su='+encodeURIComponent('Your message to Dr. Wasim Ahmad Khan ('+(q.id||'')+')')+'&body='+encodeURIComponent('Hi '+(q.full_name||'')+',\n\n')})]));return c}
function loadInq(){im('');return api('?action=inquiries').then(function(r){var l=$('#i-list');l.textContent='';im(r.problem||r.total+' message'+(r.total===1?'':'s')+' from the "Connect with me" form.',!!r.problem);if(!r.inquiries.length)l.appendChild(el('div',{class:'empty',text:'No messages yet.'}));r.inquiries.forEach(function(q){l.appendChild(inqRow(q))})}).catch(function(e){authOut(e,im)})}
$('#m-inq').addEventListener('click',function(){setMain('inq')});

/* ---------------- Recruiter messages ---------------- */
function gm(t,bad){var m=$('#gmsg');m.textContent=t||'';m.className=bad?'err':'ok'}
function authOut(e,say){if(e.auth){token='';show(false);$('#lerr').textContent=e.message}else say(e.message,1)}
var ST={1:['EMAILED','live'],2:['SENT, NOT CONFIRMED',''],0:['EMAIL FAILED','no']};
function msgRow(m){var s=ST[m.emailed]||['NOT TRACKED',''],c=el('article',{class:'pc2'});
 c.appendChild(el('span',{class:'stat '+s[1],text:s[0]}));
 c.appendChild(el('div',null,[el('h4',{text:'To '+m.to_name}),el('div',{class:'hl',text:'From '+m.from_name+', '+m.company+(m.role?' · '+m.role:'')})]));
 c.appendChild(el('p',{class:'abt',style:'white-space:pre-wrap',text:m.body}));
 c.appendChild(el('p',{class:'hint2',text:new Date(m.created*1000).toLocaleString()+' · candidate: '+m.to_email+' · recruiter: '+m.from_email}));
 if(m.emailed===0&&m.mail_error)c.appendChild(el('p',{class:'err',text:m.mail_error}));
 var b=el('button',{class:'btn pri sm',type:'button',text:m.emailed===1?'Send again':'Send email now'});
 b.addEventListener('click',function(){b.disabled=true;b.textContent='Sending…';api('?action=resend',{id:m.id}).then(function(r){return loadMsgs().then(function(){gm(r.state===1?'Email sent to '+m.to_name+'.':'Handed to the hosting server, but delivery is not confirmed. Connect your Gmail in Email settings.')})}).catch(function(e){return loadMsgs().then(function(){gm(e.message,1)})})});
 var body='Hello '+m.to_name+',\n\n'+m.from_name+' from '+m.company+' wrote to you'+(m.role?' about: '+m.role:'')+'.\n\n'+m.body+'\n\nReply to: '+m.from_email+'\n';
 var g=el('a',{class:'btn soft sm',target:'_blank',rel:'noopener noreferrer',text:'Write in Gmail',href:'https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(m.to_email)+'&su='+encodeURIComponent('A recruiter wrote to you: '+m.company)+'&body='+encodeURIComponent(body)});
 c.appendChild(el('div',{class:'acts'},[b,g]));return c}
function loadMsgs(){gm('');return api('?action=messages').then(function(r){var l=$('#g-list');l.textContent='';if(!r.messages.length)l.appendChild(el('div',{class:'empty',text:'No recruiter messages yet.'}));r.messages.forEach(function(m){l.appendChild(msgRow(m))})}).catch(function(e){authOut(e,gm)})}

/* ---------------- Email settings ---------------- */
function loadMail(){return api('?action=mail').then(function(r){$('#e-state').textContent=r.connected?'Connected: emails are sent from '+r.user+'.':'Not connected. Emails go through the hosting server and may not arrive.';$('#e-off').hidden=!r.connected;if(r.connected){$('#e-user').value=r.user;$('#e-host').value=r.host==='smtp.gmail.com'?'':r.host;$('#e-port').value=String(r.port||465)}}).catch(function(e){authOut(e,function(t){$('#e-err').textContent=t})})}
$('#ef').addEventListener('submit',function(e){e.preventDefault();var er=$('#e-err'),b=$('#e-save');er.textContent='';if(!$('#e-user').value.trim()||!$('#e-pass').value.trim()){er.textContent='Enter the address and the app password.';return}
 b.disabled=true;b.textContent='Testing…';api('?action=mail_save',{user:$('#e-user').value.trim(),pass:$('#e-pass').value,host:$('#e-host').value.trim(),port:+$('#e-port').value}).then(function(){$('#e-pass').value='';return loadMail().then(function(){$('#e-state').textContent+=' A test email is on its way to your inbox.'})}).catch(function(x){er.textContent=x.message}).then(function(){b.disabled=false;b.textContent='Save and send a test'})});
$('#e-off').addEventListener('click',function(){api('?action=mail_off',{}).then(loadMail).catch(function(x){$('#e-err').textContent=x.message})});
$('#m-msg').addEventListener('click',function(){setMain('msg')});$('#m-mail').addEventListener('click',function(){setMain('mail')});
$('#m-prof').addEventListener('click',function(){setMain('prof')});$('#m-lec').addEventListener('click',function(){setMain('lec')});

if(token){show(true);load()}else show(false);
})();
