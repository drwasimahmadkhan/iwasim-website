/* Dr. Wasim Ahmad Khan: shared behaviour (theme, menu, effects, modal, human check). Vanilla JS, no dependencies. */
(function(){
'use strict';
var rm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(pointer:fine)').matches;
var $=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
var root=document.documentElement,tg=document.getElementById('tog');
function el(t,a,kids){var e=document.createElement(t);if(a)for(var x in a){if(x==='class')e.className=a[x];else if(x==='text')e.textContent=a[x];else e.setAttribute(x,a[x])}(kids||[]).forEach(function(c){if(c==null)return;e.appendChild(typeof c==='string'?document.createTextNode(c):c)});return e}

/* theme */
function setTh(d){if(d)root.setAttribute('data-theme','dark');else root.removeAttribute('data-theme');if(tg)tg.textContent=d?'☀':'☾'}
try{setTh(localStorage.getItem('wk-theme')==='dark')}catch(e){}
if(tg)tg.addEventListener('click',function(){var d=root.getAttribute('data-theme')!=='dark';setTh(d);try{localStorage.setItem('wk-theme',d?'dark':'light')}catch(e){}});

/* menu */
var bg=document.getElementById('burger'),nv=document.getElementById('nav');
function menu(o){if(!nv||!bg)return;nv.classList.toggle('open',o);bg.setAttribute('aria-expanded',o);bg.textContent=o?'✕':'☰';bg.setAttribute('aria-label',o?'Close menu':'Open menu')}
if(bg&&nv){bg.addEventListener('click',function(){menu(!nv.classList.contains('open'))});$('a',nv).forEach(function(a){a.addEventListener('click',function(){menu(false)})})}
addEventListener('keydown',function(e){if(e.key==='Escape')menu(false)});
addEventListener('resize',function(){if(innerWidth>1040)menu(false)});

/* progress + back to top */
var prog=document.getElementById('prog'),tb=document.getElementById('top-btn'),t=false;
if(tb)tb.addEventListener('click',function(){scrollTo({top:0,behavior:rm?'auto':'smooth'})});
function onS(){var h=document.documentElement.scrollHeight-innerHeight;if(prog)prog.style.transform='scaleX('+(h>0?scrollY/h:0)+')';if(tb)tb.classList.toggle('on',scrollY>700);t=false}
addEventListener('scroll',function(){if(!t){t=true;requestAnimationFrame(onS)}},{passive:true});onS();

/* reveal */
if('IntersectionObserver' in window&&!rm){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1});
 $('.rv').forEach(function(x,i){x.style.transitionDelay=(i%3)*80+'ms';io.observe(x)})}else $('.rv').forEach(function(x){x.classList.add('in')});

/* touch/click toggle for hover-image cards */
$('.mo,.sc,.bt').forEach(function(x){x.addEventListener('click',function(){x.classList.toggle('alt')})});

/* hero parallax, tilt, magnetic, floating hover image */
var hero=document.getElementById('top');
if(fine&&!rm){
 var layers=[],tx=0,ty=0,cx=0,cy=0;
 if(hero&&layers.length){hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();tx=(e.clientX-r.left)/r.width-.5;ty=(e.clientY-r.top)/r.height-.5});
  hero.addEventListener('pointerleave',function(){tx=ty=0});
  (function loop(){cx+=(tx-cx)*.07;cy+=(ty-cy)*.07;var zs=innerWidth<700?.3:1;
   layers.forEach(function(l){var d=+l.dataset.d;l.style.transform='translate3d('+(cx*d*-1.1)+'px,'+(cy*d*-.9)+'px,'+(d*zs)+'px) rotateY('+(cx*8)+'deg) rotateX('+(-cy*6)+'deg)'});
   requestAnimationFrame(loop)})()}
 $('.x-tilt').forEach(function(c){c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform='rotateY('+(x*10)+'deg) rotateX('+(-y*10)+'deg) translateY(-4px)'});c.addEventListener('pointerleave',function(){c.style.transform=''})});
 $('.x-mag').forEach(function(b){b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.2)+'px,'+((e.clientY-r.top-r.height/2)*.3)+'px)'});b.addEventListener('pointerleave',function(){b.style.transform=''})});
 var fl=document.getElementById('float');
 if(fl){var fi=fl.querySelector('img'),fx=0,fy=0,mx=0,my=0;
  addEventListener('pointermove',function(e){mx=e.clientX;my=e.clientY},{passive:true});
  (function lp(){fx+=(mx-fx)*.14;fy+=(my-fy)*.14;fl.style.left=(fx+30)+'px';fl.style.top=(fy-95)+'px';requestAnimationFrame(lp)})();
  $('.row').forEach(function(r){r.addEventListener('pointerenter',function(){fi.src=r.dataset.img;fi.style.objectPosition=r.dataset.pos;fl.classList.add('on')});r.addEventListener('pointerleave',function(){fl.classList.remove('on')})})}
}

/* scroll-stack deck */
var sc=$('.sc'),sk=false;
function stackFx(){sk=false;if(rm)return;sc.forEach(function(c,i){var n=sc[i+1],p=0;if(n){var top=parseFloat(getComputedStyle(c).top)||0,d=n.getBoundingClientRect().top-top;p=Math.min(1,Math.max(0,1-d/c.offsetHeight))}c.style.setProperty('--p',p.toFixed(3));c.style.transform=p?'scale('+(1-p*.055).toFixed(4)+')':''})}
if(sc.length){addEventListener('scroll',function(){if(!sk){sk=true;requestAnimationFrame(stackFx)}},{passive:true});addEventListener('resize',stackFx);stackFx()}

/* modal */
var mdl=document.getElementById('mdl'),mbox=document.getElementById('mbox'),mbody=document.getElementById('mbody'),mx=document.getElementById('mx'),lastFocus=null,onClose=null;
function openModal(nodes,closeCb){if(!mdl)return;lastFocus=document.activeElement;onClose=closeCb||null;mbody.textContent='';nodes.forEach(function(n){mbody.appendChild(n)});mdl.hidden=false;document.body.style.overflow='hidden';var f=mbox.querySelector('input:not([type=hidden]),textarea,button:not(.mx)')||mx;setTimeout(function(){f&&f.focus()},30)}
function closeModal(){if(!mdl||mdl.hidden)return;mdl.hidden=true;document.body.style.overflow='';if(onClose){var c=onClose;onClose=null;c()}if(lastFocus&&lastFocus.focus)lastFocus.focus()}
if(mdl){mx.addEventListener('click',closeModal);mdl.addEventListener('click',function(e){if(e.target===mdl)closeModal()});
 addEventListener('keydown',function(e){if(mdl.hidden)return;if(e.key==='Escape')closeModal();if(e.key==='Tab'){var f=$('button,input:not([type=hidden]),textarea,select,a[href]',mbox).filter(function(x){return !x.disabled});if(!f.length)return;var a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}})}

/* human check: the question is shown in the form itself; token is signed by the server */
function humanField(url,labelSpan,input){var token=null,at=0,busy=false;
 function load(){if(busy)return;busy=true;labelSpan.textContent='QUICK CHECK';input.value='';
  return fetch(url,{cache:'no-store',credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(c){token=c.token;at=Date.now();labelSpan.textContent='QUICK CHECK: '+(/=|\?/.test(c.q)?c.q:c.q+' = ?')}).catch(function(){token=null;labelSpan.textContent='QUICK CHECK (could not load, tap to retry)'}).then(function(){busy=false})}
 labelSpan.addEventListener('click',function(){if(!token)load()});
 labelSpan.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&!token){e.preventDefault();load()}});
 return {load:load,reload:load,stale:function(){return !token||Date.now()-at>10*60*1000},
  get:function(){var v=(input.value||'').trim();if(!token||!/^\d+$/.test(v))return null;return {hc_token:token,hc_answer:v}}}}

window.WK={el:el,$:$,openModal:openModal,closeModal:closeModal,humanField:humanField};
})();
