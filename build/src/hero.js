/* Orbit hero: a ring of curved glass panels turning around Dr. Wasim. Vanilla port of the "orbit cards" component. */
(function(){
var root=document.getElementById('top');if(!root||!root.classList.contains('oh'))return;
var spin=root.querySelector('.spin'),orb=root.querySelector('.orb');if(!spin)return;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/* size: desktop scales the 1440px stage to the width; small screens show a cropped 760px window around the ring */
function fit(){var w=root.clientWidth||innerWidth;root.style.setProperty('--oh-s',(w/1440).toFixed(4));root.style.setProperty('--oh-m',Math.min(w/760,.9).toFixed(4))}
fit();if(window.ResizeObserver)new ResizeObserver(fit).observe(root);else addEventListener('resize',fit);
var IMG={m:'/assets/images/ai-lectures.webp',n:'/assets/images/ai-workshop.webp',h:'/assets/images/ai-puzzle.webp',r:'/assets/images/ai-brain.webp',s:'/assets/images/ai-stage.webp',t:'/assets/images/ai-talent.webp',b:'/assets/images/ai-robot.webp'};
var CHAT='<svg viewBox="0 0 12 12"><path d="M6 1.3C3.2 1.3 1.2 3.1 1.2 5.4c0 1.2.6 2.3 1.6 3l-.4 2 2.1-1.1c.5.1 1 .2 1.5.2 2.8 0 4.8-1.8 4.8-4.1S8.8 1.3 6 1.3z" fill="#fff"/></svg>';
/* [angle, arc, y, height, kind, extra] */
var P=[[-18.1,33.5,-34.3,84.2,'card',['ic-g','Consulting','1:1 sessions','h']],
 [-4.9,29.2,102,74.5,'card',['ic-p','Keynotes','On stage']],
 [47.3,38.9,43.6,74.1,'card',['ic-o','Workshops','Hands-on']],
 [-41.5,29.6,86.4,89.7,'tile','b'],[44.3,29,157.6,75.6,'tile','n'],
 [-103.8,24,-30,92,'card',['ic-b','Mentorship','Guided growth']],[112.6,20.8,-22,90,'drk'],[-105.2,21,90.9,73,'tile','s'],
 [-127.3,16,72.5,78,'glass'],[115.5,25,120,70,'card',['ic-k','Strategy','Clear AI plan']],[150,22,-30,92,'card',['ic-t','Research','AGI and robotics']],
 [178,26,70,84,'tile','r'],[-150,22,-25,100,'glass'],[-175,18,150,50,'glass']];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function inner(k,x,W,H){
 if(k==='card'){var hz=x[3]?'background:linear-gradient(90deg,var(--oh-fade) 38%,var(--oh-fade2)),url('+IMG.h+') center/cover;':'';
  return '<div class="pn glass" style="width:'+W+'px;height:'+H+'px;'+hz+'"><div class="ct"><i class="'+x[0]+'">'+CHAT+'</i><b style="top:'+(H/2-21)+'px">'+esc(x[1])+'</b><small style="top:'+(H/2+4)+'px">'+esc(x[2])+'</small></div></div>'}
 if(k==='tile')return '<div class="pn tile" style="width:'+W+'px;height:'+H+'px;background-image:url('+IMG[x]+');background-position:'+(x==='n'?'50% 50%':'50% 30%')+'"></div>';
 return '<div class="pn '+k+'" style="width:'+W+'px;height:'+H+'px"></div>'}
var R=339,MAXSTEP=(window.innerWidth<700?8:3.4),SPEED=360/46,rad=Math.PI/180;
var path=document.createElement('div');path.className='path';
path.style.cssText='width:'+2*(R+3)+'px;height:'+2*(R+3)+'px;left:'+-(R+3)+'px;top:'+-(R+3)+'px;transform:translateY(-52px) rotateX(90deg)';
spin.parentNode.insertBefore(path,spin);
var panels=P.map(function(p){
 var phi=p[0],arc=p[1],y=p[2],H=p[3],k=p[4],n=Math.ceil(arc/MAXSTEP),d=arc/n,W=R*arc*rad,slice=W/n,chord=2*R*Math.sin(d*rad/2)+1.2,el=document.createElement('div'),html='';
 el.className='pnl';
 for(var i=0;i<n;i++){var a=phi-arc/2+d*(i+.5);
  html+='<div class="st" style="width:'+chord.toFixed(2)+'px;height:'+H+'px;left:'+(-chord/2).toFixed(2)+'px;top:'+(y-H/2)+'px;transform:rotateY('+a.toFixed(3)+'deg) translateZ('+(R*Math.cos(d*rad/2)).toFixed(2)+'px)"><div style="position:absolute;top:0;left:'+(-(i*slice)-(chord-slice)/2).toFixed(2)+'px">'+inner(k,p[5],W.toFixed(1),H)+'</div></div>'}
 el.innerHTML=html;spin.appendChild(el);return {el:el,phi:phi,back:null}});
function place(a){spin.style.transform='rotateY('+a.toFixed(2)+'deg)';
 panels.forEach(function(p){var b=Math.cos((p.phi+a)*rad)<0.02;if(b!==p.back){p.back=b;p.el.classList.toggle('bk',b)}})}
place(0);
if(reduce){root.classList.add('still');return}
var raf=0,t0=0,off=0,vis=true,hid=false;
var lastF=0;function f(now){raf=requestAnimationFrame(f);if(now-lastF<33)return;lastF=now;if(!t0)t0=now-off;off=now-t0;place(off/1000*SPEED)}
function run(){if(!raf&&vis&&!hid){t0=0;raf=requestAnimationFrame(f)}}
function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;vis?run():stop()}).observe(root);
document.addEventListener('visibilitychange',function(){hid=document.hidden;hid?stop():run()});
run();
})();
