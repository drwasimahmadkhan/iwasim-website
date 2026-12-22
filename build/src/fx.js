/* Site-wide parallax (CSS `translate`, so it never fights reveal/hover transforms) + contact progress. */
(function(){
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---- hover-only photos: fetched on first interest, or once the page is idle ---- */
(function(){var imgs=[].slice.call(document.querySelectorAll('img[data-src]'));if(!imgs.length)return;
 function load(i){var s=i.getAttribute('data-src');if(s){i.src=s;i.removeAttribute('data-src')}}
 imgs.forEach(function(i){var c=i.closest('.mo')||i;['pointerenter','focusin','touchstart'].forEach(function(ev){c.addEventListener(ev,function(){load(i)},{once:true,passive:true})})});
 function idle(){imgs.forEach(load)}
 addEventListener('load',function(){(window.requestIdleCallback||function(f){setTimeout(f,2500)})(idle,{timeout:4000})})})();
/* ---- contact progress: fills the steps card and the form's top bar ---- */
var f=document.getElementById('f'),wt=document.getElementById('wt');
if(f&&wt){var lis=[].slice.call(wt.querySelectorAll('.wt-steps li'));
 function v(n){var e=f.elements[n];return e&&String(e.value||'').trim()}
 function upd(){var s1=!!(v('full_name')&&v('email')&&v('phone')),s2=!!(v('preferred_date')&&v('mode')),s3=(v('message')||'').length>=10,d=[s1,s2,s3],n=0;
  lis.forEach(function(li,i){li.classList.toggle('done',d[i])});d.forEach(function(x){if(x)n++});
  var p=(n/3).toFixed(2);f.style.setProperty('--p',p);wt.style.setProperty('--p',p)}
 f.addEventListener('input',upd);f.addEventListener('change',upd);setInterval(upd,700);upd()}
if(true){var fab0=document.getElementById('fab');if(fab0&&'IntersectionObserver' in window){var sn={};var u0=function(){fab0.classList.toggle('off',!!(sn.top||sn.contact))};['top','contact'].forEach(function(id){var t=document.getElementById(id);if(!t)return;new IntersectionObserver(function(e){sn[id]=e[0].isIntersecting;u0()}).observe(t)})}return}
/* ---- parallax ---- */
var k=innerWidth<700?.5:1,items=[];
function add(el,sp){if(!el||el.__px)return;el.__px=1;items.push({el:el,sp:sp*k,cur:0})}
document.querySelectorAll('section.blk').forEach(function(s,i){
 if(s.classList.contains('cs'))return;
 var a=document.createElement('i');a.className='px-orb '+(i%2?'l':'r');a.setAttribute('aria-hidden','true');s.insertBefore(a,s.firstChild);add(a,i%2?-.22:.26);
 var b=document.createElement('i');b.className='px-orb sm '+(i%2?'r':'l');b.setAttribute('aria-hidden','true');s.insertBefore(b,s.firstChild);add(b,i%2?.14:-.12)});
document.querySelectorAll('.sec-h').forEach(function(e){add(e,.07)});
if(innerWidth>700){document.querySelectorAll('.mo').forEach(function(e,i){add(e,[.05,-.035,.08][i%3])});document.querySelectorAll('.wc').forEach(function(e){add(e,parseFloat(e.getAttribute('data-px'))||0)})}
document.querySelectorAll('[data-px]:not(.wc)').forEach(function(e){add(e,parseFloat(e.getAttribute('data-px'))||0)});
var raf=0;
function run(){raf=0;var h=innerHeight;
 for(var i=0;i<items.length;i++){var it=items[i],r=it.el.getBoundingClientRect();
  if(r.bottom<-400||r.top>h+400)continue;
  var c=r.top+r.height/2-it.cur,y=(c-h/2)*-it.sp;it.cur=y;it.el.style.translate='0 '+y.toFixed(1)+'px'}}
function req(){if(!raf)raf=requestAnimationFrame(run)}
addEventListener('scroll',req,{passive:true});addEventListener('resize',function(){k=innerWidth<700?.5:1;req()});run();

/* mobile Book button: hidden while the hero or the contact form is on screen */
var fab=document.getElementById('fab');
if(fab&&'IntersectionObserver' in window){var seen={};var upd=function(){fab.classList.toggle('off',!!(seen.top||seen.contact))};
 ['top','contact'].forEach(function(id){var t=document.getElementById(id);if(!t)return;new IntersectionObserver(function(e){seen[id]=e[0].isIntersecting;upd()}).observe(t)})}
})();