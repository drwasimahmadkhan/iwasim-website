/* Radial orbit timeline. Behaviour copied from the 21st.dev "Radial Orbital Timeline":
   slow auto-rotation, depth-based opacity, node eases to the top when selected, detail card travels with the node. */
(function(){
var root=document.getElementById('orbit');if(!root)return;
var stage=root.querySelector('.ot-stage'),btns=[].slice.call(root.querySelectorAll('.ot-node')),panel=document.getElementById('otpanel');
var N=btns.length,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,coarse=window.matchMedia&&matchMedia('(hover: none)').matches;
var REL=[[1,5],[0,2],[1,3],[2,4],[3,5],[4,0]];
var rot=0,sel=-1,vis=false,timer=0,ht=0,lock=0,px=-1,py=-1;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var wraps=btns.map(function(b){var w=document.createElement('div');w.className='ot-nd';b.parentNode.insertBefore(w,b);w.appendChild(b);return w});
function place(){
 var r=stage.clientWidth*.36;
 wraps.forEach(function(w,i){
  var a=(((i/N)*360+rot)%360)*Math.PI/180,x=Math.cos(a)*r,y=Math.sin(a)*r;
  w.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
  w.style.zIndex=i===sel?200:Math.round(100+50*Math.cos(a));
  w.style.opacity=i===sel?1:Math.max(.8,Math.min(1,.8+.2*((1+Math.sin(a))/2))).toFixed(2)})}
function render(i){
 var el=btns[i],g=(el.getAttribute('data-g')||'').split('|').filter(Boolean);
 panel.innerHTML='<div class="ot-img"><img src="'+esc(el.getAttribute('data-i'))+'" alt="" width="1000" height="560" loading="lazy"><span class="ot-nm">'+esc(el.getAttribute('data-n'))+'</span></div><div class="ot-bd"><h3>'+esc(el.getAttribute('data-t'))+'</h3><p>'+esc(el.getAttribute('data-d'))+'</p>'
  +'<div class="ot-tags">'+g.map(function(t){return '<b>'+esc(t)+'</b>'}).join('')+'</div>'
  +'<div class="ot-also"><span>Connected</span>'+REL[i].map(function(j){return '<button type="button" class="ot-rel" data-go="'+j+'">'+esc(btns[j].getAttribute('data-l'))+'</button>'}).join('')+'</div>'
  +'<a class="ot-cta" href="#contact">Talk about this</a></div>'}
function mark(){btns.forEach(function(n,i){var on=i===sel;n.classList.toggle('on',on);n.classList.toggle('rl',sel>-1&&REL[sel].indexOf(i)>-1);n.setAttribute('aria-pressed',on?'true':'false')})}
function show(i){clearTimeout(ht);if(sel===i)return;sel=i;lock=Date.now()+700;wraps[i].appendChild(panel);render(i);mark();
 rot=270-(i/N)*360;root.classList.add('open');place();tick()}
function hide(){clearTimeout(ht);if(sel<0)return;sel=-1;root.classList.remove('open');mark();place();tick()}
function later(){clearTimeout(ht);ht=setTimeout(hide,260)}
function tick(){
 var run=vis&&sel<0&&!reduce&&!document.hidden;
 if(run&&!timer)timer=setInterval(function(){rot=(rot+.3)%360;place()},50);
 else if(!run&&timer){clearInterval(timer);timer=0}}
btns.forEach(function(n,i){
 n.addEventListener('mousemove',function(e){if(coarse)return;var mv=e.clientX!==px||e.clientY!==py;px=e.clientX;py=e.clientY;clearTimeout(ht);if(mv&&Date.now()>lock)show(i)});
 n.addEventListener('focus',function(){show(i)});
 n.addEventListener('click',function(e){e.stopPropagation();if(sel===i&&coarse){hide();return}show(i)})});
stage.addEventListener('mousemove',function(e){px=e.clientX;py=e.clientY});
root.addEventListener('mouseenter',function(){clearTimeout(ht)});
root.addEventListener('mouseleave',function(){if(!coarse)later()});
panel.addEventListener('click',function(e){var b=e.target.closest('.ot-rel');if(b){e.stopPropagation();lock=0;show(+b.getAttribute('data-go'))}});
document.addEventListener('click',function(e){if(sel>-1&&!root.contains(e.target))hide()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')hide()});
document.addEventListener('visibilitychange',tick);
if(window.ResizeObserver)new ResizeObserver(place).observe(stage);else addEventListener('resize',place);
place();
if(window.IntersectionObserver)new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis)root.classList.add('in');tick()},{threshold:.15}).observe(root);
else{vis=true;root.classList.add('in');tick()}
if(reduce)root.classList.add('in');
})();
