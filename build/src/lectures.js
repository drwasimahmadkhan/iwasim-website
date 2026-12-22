/* Public lectures list. Home page shows the latest few; /lectures.html shows all with search and tags. */
(function(){
'use strict';
var W=window.WK,el=W.el,grid=document.getElementById('lec-grid')||document.getElementById('lec-home');if(!grid)return;
var limit=+grid.getAttribute('data-limit')||0,all=[],tag='';
var POOL=['ai-lectures','ai-lectures2','ai-workshop','ai-stage','ai-talent','ai-puzzle','hall','ai-brain','ai-robot'];
function pic(n,k){var h=0;for(var i=0;i<(n||'').length;i++)h=(h*31+n.charCodeAt(i))>>>0;return '/assets/images/'+POOL[(h+(k||0))%POOL.length]+'.webp'}
function when(d){if(!d)return '';var p=d.split('-');var x=new Date(+p[0],+p[1]-1,+p[2]);return isNaN(x)?'':x.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}
function mb(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
function fileUrl(r,dl){return '/api/file.php?r='+encodeURIComponent(r.id)+(dl?'&dl=1':'')}
function viewer(l,r){var box=document.getElementById('mbox');box.classList.add('wide');
 var fr=el('iframe',{class:'pdfv',src:fileUrl(r),title:l.title+': '+r.label}),b=el('div',{class:'rowb',style:'margin-top:14px'},[el('a',{class:'btn pri sm',href:fileUrl(r,true),text:'Download'}),el('a',{class:'btn soft sm',href:fileUrl(r),target:'_blank',rel:'noopener',text:'Open in new tab'})]);
 W.openModal([el('h3',{id:'m-title',text:r.label,style:'padding-right:50px;font-size:22px;margin-bottom:12px'}),fr,b],function(){box.classList.remove('wide')})}
function resRow(l,r){
 var ext=r.kind==='file'?r.ext.toUpperCase():(/^\//.test(r.url)?'PAGE':'LINK');
 var row=el('div',{class:'rl'},[el('span',{class:'rx',text:ext}),el('span',{class:'rn'},[el('b',{text:r.label}),r.kind==='file'?el('small',{text:mb(r.size)}):null])]),act=el('span',{class:'ra'});
 if(r.kind==='file'&&r.ext==='pdf'){var v=el('button',{class:'btn pri sm',type:'button',text:'View'});v.addEventListener('click',function(){viewer(l,r)});act.appendChild(v);act.appendChild(el('a',{class:'btn soft sm',href:fileUrl(r,true),text:'Download','aria-label':'Download '+r.label}))}
 else if(r.kind==='file')act.appendChild(el('a',{class:'btn pri sm',href:fileUrl(r,true),text:'Download','aria-label':'Download '+r.label}));
 else{var ext2=/^https:/.test(r.url);act.appendChild(el('a',Object.assign({class:'btn pri sm',href:r.url,text:'Open','aria-label':'Open '+r.label},ext2?{target:'_blank',rel:'noopener noreferrer'}:{})))}
 row.appendChild(act);return row}
function card(l,i){
 var c=el('article',{class:'lc'}),cv=el('div',{class:'lcv'});
 cv.appendChild(el('img',{src:l.cover||pic(l.title,i),alt:'',loading:'lazy',decoding:'async',width:'1000',height:'562'}));
 if(when(l.date))cv.appendChild(el('span',{class:'lcd',text:when(l.date)}));
 cv.appendChild(el('span',{class:'lcn',text:String((i||0)+1).padStart(2,'0')}));
 var body=el('div',{class:'lcb'}),tg=el('div',{class:'meta2'});(l.tags||[]).forEach(function(t){tg.appendChild(el('span',{class:'mt',text:t}))});
 var meta=[l.event,l.venue].filter(Boolean).join(' · ');
 body.appendChild(tg);body.appendChild(el('h3',{text:l.title}));if(meta)body.appendChild(el('div',{class:'lm',text:meta}));if(l.summary)body.appendChild(el('p',{text:l.summary}));
 var rs=el('div',{class:'rls'});(l.resources||[]).forEach(function(r){rs.appendChild(resRow(l,r))});if(!(l.resources||[]).length)rs.appendChild(el('div',{class:'hint2',text:'Slides coming soon.'}));body.appendChild(rs);
 c.appendChild(cv);c.appendChild(body);return c}
function render(){
 var q=(document.getElementById('lec-q')||{value:''}).value.trim().toLowerCase(),list=all.filter(function(l){
  if(tag&&(l.tags||[]).indexOf(tag)<0)return false;
  if(q&&[l.title,l.event,l.venue,l.summary].concat(l.tags||[]).join(' ').toLowerCase().indexOf(q)<0)return false;return true});
 var shown=limit?list.slice(0,limit):list;grid.textContent='';
 var cnt=document.getElementById('lec-count');if(cnt)cnt.textContent=list.length+' lecture'+(list.length===1?'':'s');
 if(!shown.length){grid.appendChild(el('div',{class:'empty',text:all.length?'No lectures match your search.':'New slides are added after every talk. Check back soon.'}));return}
 shown.forEach(function(l,i){grid.appendChild(card(l,i))});var hn=document.getElementById('lh-n');if(hn)hn.textContent=all.length+' lecture'+(all.length===1?'':'s')}
function tags(){var box=document.getElementById('lec-tags');if(!box)return;var c={};all.forEach(function(l){(l.tags||[]).forEach(function(t){c[t]=(c[t]||0)+1})});box.textContent='';
 Object.keys(c).sort(function(a,b){return c[b]-c[a]||a.localeCompare(b)}).slice(0,16).forEach(function(t){var b=el('button',{type:'button','aria-pressed':tag===t?'true':'false',text:t});b.addEventListener('click',function(){tag=tag===t?'':t;tags();render()});box.appendChild(b)})}
fetch('/api/lectures.php',{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){all=j.lectures||[];tags();render()})
 .catch(function(){var hn=document.getElementById('lh-n');if(hn)hn.textContent='Slides';grid.textContent='';grid.appendChild(el('div',{class:'empty',text:'Could not load lectures. Please refresh the page.'}))});
var q=document.getElementById('lec-q');if(q)q.addEventListener('input',render);
})();
